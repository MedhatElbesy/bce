import { ConflictException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BusinessMembershipsService } from './business-memberships.service';
import {
  BusinessMembershipStatus,
  BusinessRole,
} from './schemas/business-membership.schema';
import { UsersService } from '../users/users.service';

function queryStub(result: unknown) {
  return {
    populate: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('BusinessMembershipsService', () => {
  let service: BusinessMembershipsService;
  const membershipModel = {
    create: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };
  const businessModel = { findById: jest.fn() };
  const companyMembershipModel = { exists: jest.fn() };
  const usersService = { findByEmail: jest.fn() } as unknown as UsersService;

  const businessId = new Types.ObjectId().toString();
  const companyId = new Types.ObjectId();
  const actingUserId = new Types.ObjectId().toString();
  const targetUserId = new Types.ObjectId();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BusinessMembershipsService(
      membershipModel as never,
      businessModel as never,
      companyMembershipModel as never,
      usersService,
    );
    businessModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: businessId, companyId }),
    });
  });

  describe('grant', () => {
    it('rejects an unregistered email', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(null);
      await expect(
        service.grant(businessId, actingUserId, {
          email: 'nobody@example.com',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a target who is not an active member of the Business’s Company', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: targetUserId,
      });
      companyMembershipModel.exists.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.grant(businessId, actingUserId, { email: 'a@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rejects when the target already has active Business access', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: targetUserId,
      });
      companyMembershipModel.exists.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
      });
      membershipModel.findOne.mockReturnValue(
        queryStub({ status: BusinessMembershipStatus.ACTIVE }),
      );

      await expect(
        service.grant(businessId, actingUserId, { email: 'a@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('reactivates a previously-revoked membership, refreshing audit fields, instead of duplicating the row', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: targetUserId,
      });
      companyMembershipModel.exists.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
      });
      const existing = {
        status: BusinessMembershipStatus.REVOKED,
        role: BusinessRole.BA_MEMBER,
        grantedBy: new Types.ObjectId(),
        grantedAt: new Date(0),
        revokedBy: new Types.ObjectId(),
        revokedAt: new Date(),
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        businessId: new Types.ObjectId(businessId),
        userId: targetUserId,
      };
      membershipModel.findOne.mockReturnValue(queryStub(existing));

      await service.grant(businessId, actingUserId, {
        email: 'a@example.com',
        role: BusinessRole.BUSINESS_ADMIN,
      });

      expect(existing.status).toBe(BusinessMembershipStatus.ACTIVE);
      expect(existing.role).toBe(BusinessRole.BUSINESS_ADMIN);
      expect(existing.revokedBy).toBeUndefined();
      expect(existing.revokedAt).toBeUndefined();
      expect(existing.grantedBy.toString()).toBe(actingUserId);
      expect(existing.save).toHaveBeenCalled();
      expect(membershipModel.create).not.toHaveBeenCalled();
    });

    it('creates a new active membership with grantedBy/grantedAt set, defaulting to ba_member', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: targetUserId,
      });
      companyMembershipModel.exists.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
      });
      membershipModel.findOne.mockReturnValue(queryStub(null));
      membershipModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        businessId: new Types.ObjectId(businessId),
        userId: targetUserId,
        role: BusinessRole.BA_MEMBER,
        status: BusinessMembershipStatus.ACTIVE,
        grantedBy: new Types.ObjectId(actingUserId),
        grantedAt: new Date(),
      });

      await service.grant(businessId, actingUserId, { email: 'a@example.com' });

      const createArgs = membershipModel.create.mock.calls[0][0];
      expect(createArgs.role).toBe(BusinessRole.BA_MEMBER);
      expect(createArgs.status).toBe(BusinessMembershipStatus.ACTIVE);
      expect(createArgs.grantedBy.toString()).toBe(actingUserId);
      expect(createArgs.grantedAt).toBeInstanceOf(Date);
    });
  });

  describe('revoke', () => {
    it('sets status revoked and stamps revokedBy/revokedAt', async () => {
      const membership = {
        status: BusinessMembershipStatus.ACTIVE,
        revokedBy: undefined as Types.ObjectId | undefined,
        revokedAt: undefined as Date | undefined,
        save: jest.fn().mockResolvedValue(undefined),
      };
      membershipModel.findOne.mockReturnValue(queryStub(membership));

      await service.revoke(businessId, targetUserId.toString(), actingUserId);

      expect(membership.status).toBe(BusinessMembershipStatus.REVOKED);
      expect(membership.revokedBy?.toString()).toBe(actingUserId);
      expect(membership.revokedAt).toBeInstanceOf(Date);
    });

    it('throws NotFoundException when there is no active membership to revoke', async () => {
      membershipModel.findOne.mockReturnValue(queryStub(null));
      await expect(
        service.revoke(businessId, targetUserId.toString(), actingUserId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('leave', () => {
    it('revokes the caller’s own membership, recording themself as revokedBy', async () => {
      const membership = {
        status: BusinessMembershipStatus.ACTIVE,
        revokedBy: undefined as Types.ObjectId | undefined,
        revokedAt: undefined as Date | undefined,
        save: jest.fn().mockResolvedValue(undefined),
      };
      membershipModel.findOne.mockReturnValue(queryStub(membership));

      await service.leave(businessId, actingUserId);

      expect(membership.status).toBe(BusinessMembershipStatus.REVOKED);
      expect(membership.revokedBy?.toString()).toBe(actingUserId);
    });
  });
});
