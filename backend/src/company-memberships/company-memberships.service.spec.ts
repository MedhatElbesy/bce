import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { CompanyMembershipsService } from './company-memberships.service';
import {
  CompanyMembershipStatus,
  CompanyRole,
} from './schemas/company-membership.schema';
import { UsersService } from '../users/users.service';

function queryStub(result: unknown) {
  return {
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('CompanyMembershipsService', () => {
  let service: CompanyMembershipsService;
  const membershipModel = {
    create: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    countDocuments: jest.fn(),
  };
  const usersService = { findByEmail: jest.fn() } as unknown as UsersService;

  const companyId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CompanyMembershipsService(
      membershipModel as never,
      usersService,
    );
  });

  describe('invite', () => {
    it('rejects when the target email has no registered account', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(null);
      await expect(
        service.invite(companyId, { email: 'nobody@example.com' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects when already an active or invited member', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: new Types.ObjectId(),
      });
      membershipModel.findOne.mockReturnValue(
        queryStub({ status: CompanyMembershipStatus.ACTIVE }),
      );
      await expect(
        service.invite(companyId, { email: 'a@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('reactivates a previously-removed membership instead of creating a duplicate row', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: new Types.ObjectId(),
      });
      const existing = {
        status: CompanyMembershipStatus.REMOVED,
        role: CompanyRole.BA_MEMBER,
        joinedAt: new Date(),
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(),
      };
      membershipModel.findOne.mockReturnValue(queryStub(existing));

      await service.invite(companyId, {
        email: 'a@example.com',
        role: CompanyRole.COMPANY_ADMIN,
      });

      expect(existing.status).toBe(CompanyMembershipStatus.INVITED);
      expect(existing.role).toBe(CompanyRole.COMPANY_ADMIN);
      expect(existing.joinedAt).toBeUndefined();
      expect(existing.save).toHaveBeenCalled();
      expect(membershipModel.create).not.toHaveBeenCalled();
    });

    it('creates a new invited membership defaulting to ba_member when no prior row exists', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        _id: new Types.ObjectId(),
      });
      membershipModel.findOne.mockReturnValue(queryStub(null));
      membershipModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(),
        role: CompanyRole.BA_MEMBER,
        status: CompanyMembershipStatus.INVITED,
      });

      await service.invite(companyId, { email: 'a@example.com' });

      const createArgs = membershipModel.create.mock.calls[0][0];
      expect(createArgs.role).toBe(CompanyRole.BA_MEMBER);
      expect(createArgs.status).toBe(CompanyMembershipStatus.INVITED);
    });
  });

  describe('accept', () => {
    it('rejects when there is no pending invitation', async () => {
      membershipModel.findOne.mockReturnValue(queryStub(null));
      await expect(service.accept(companyId, userId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('activates the membership and sets joinedAt', async () => {
      const membership = {
        status: CompanyMembershipStatus.INVITED,
        joinedAt: undefined as Date | undefined,
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(userId),
        role: CompanyRole.BA_MEMBER,
      };
      membershipModel.findOne.mockReturnValue(queryStub(membership));

      await service.accept(companyId, userId);

      expect(membership.status).toBe(CompanyMembershipStatus.ACTIVE);
      expect(membership.joinedAt).toBeInstanceOf(Date);
    });
  });

  describe('last-admin protection', () => {
    function activeAdminMembership() {
      return {
        status: CompanyMembershipStatus.ACTIVE,
        role: CompanyRole.COMPANY_ADMIN,
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(userId),
      };
    }

    it('updateRole rejects demoting the last active admin', async () => {
      membershipModel.findOne.mockReturnValue(
        queryStub(activeAdminMembership()),
      );
      membershipModel.countDocuments.mockReturnValue(queryStub(0));

      await expect(
        service.updateRole(companyId, userId, CompanyRole.BA_MEMBER),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('updateRole allows demotion when another active admin remains', async () => {
      membershipModel.findOne.mockReturnValue(
        queryStub(activeAdminMembership()),
      );
      membershipModel.countDocuments.mockReturnValue(queryStub(1));

      await expect(
        service.updateRole(companyId, userId, CompanyRole.BA_MEMBER),
      ).resolves.toBeDefined();
    });

    it('remove rejects removing the last active admin', async () => {
      membershipModel.findOne.mockReturnValue(
        queryStub(activeAdminMembership()),
      );
      membershipModel.countDocuments.mockReturnValue(queryStub(0));

      await expect(service.remove(companyId, userId)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('leave rejects the last active admin leaving', async () => {
      membershipModel.findOne.mockReturnValue(
        queryStub(activeAdminMembership()),
      );
      membershipModel.countDocuments.mockReturnValue(queryStub(0));

      await expect(service.leave(companyId, userId)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  it('remove and updateRole reject an unknown/inactive target membership', async () => {
    membershipModel.findOne.mockReturnValue(queryStub(null));
    await expect(service.remove(companyId, userId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.updateRole(companyId, userId, CompanyRole.COMPANY_ADMIN),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
