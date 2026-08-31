import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { ProjectAccessGuard } from './project-access.guard';
import { OwnerType } from '../../common/enums/owner-type.enum';
import {
  CompanyMembershipStatus,
  CompanyRole,
} from '../../company-memberships/schemas/company-membership.schema';
import { BusinessMembershipStatus } from '../../business-memberships/schemas/business-membership.schema';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

function contextFor(projectId: string, userId: string) {
  const request = { params: { projectId }, user: { sub: userId } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('ProjectAccessGuard', () => {
  const projectModel = { findById: jest.fn() };
  const companyMembershipModel = { exists: jest.fn() };
  const businessMembershipModel = { exists: jest.fn() };
  let guard: ProjectAccessGuard;

  const projectId = new Types.ObjectId().toString();
  const ownerUserId = new Types.ObjectId();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new ProjectAccessGuard(
      projectModel as never,
      companyMembershipModel as never,
      businessMembershipModel as never,
    );
  });

  it('rejects a malformed project id', async () => {
    await expect(
      guard.canActivate(contextFor('bad-id', userId)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown project', async () => {
    projectModel.findById.mockReturnValue(queryStub(null));
    await expect(
      guard.canActivate(contextFor(projectId, userId)),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  describe('Personal Project', () => {
    it('allows the owner', async () => {
      projectModel.findById.mockReturnValue(
        queryStub({
          _id: projectId,
          ownerType: OwnerType.INDIVIDUAL,
          ownerUserId: new Types.ObjectId(userId),
        }),
      );
      const context = contextFor(projectId, userId);
      await expect(guard.canActivate(context)).resolves.toBe(true);
    });

    it('rejects a non-owner — no Company/Business path exists for a Personal Project', async () => {
      projectModel.findById.mockReturnValue(
        queryStub({
          _id: projectId,
          ownerType: OwnerType.INDIVIDUAL,
          ownerUserId,
        }),
      );
      await expect(
        guard.canActivate(contextFor(projectId, userId)),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(companyMembershipModel.exists).not.toHaveBeenCalled();
    });
  });

  describe('Company Project', () => {
    const companyId = new Types.ObjectId();
    const businessId = new Types.ObjectId();

    it('allows a company_admin', async () => {
      projectModel.findById.mockReturnValue(
        queryStub({
          _id: projectId,
          ownerType: OwnerType.COMPANY,
          companyId,
          businessId,
        }),
      );
      companyMembershipModel.exists.mockReturnValue(
        queryStub({ _id: new Types.ObjectId() }),
      );

      await expect(
        guard.canActivate(contextFor(projectId, userId)),
      ).resolves.toBe(true);
      expect(businessMembershipModel.exists).not.toHaveBeenCalled();
    });

    it('allows an active BusinessMembership holder who is not company_admin', async () => {
      projectModel.findById.mockReturnValue(
        queryStub({
          _id: projectId,
          ownerType: OwnerType.COMPANY,
          companyId,
          businessId,
        }),
      );
      companyMembershipModel.exists.mockReturnValue(queryStub(null));
      businessMembershipModel.exists.mockReturnValue(
        queryStub({ _id: new Types.ObjectId() }),
      );

      await expect(
        guard.canActivate(contextFor(projectId, userId)),
      ).resolves.toBe(true);
      expect(businessMembershipModel.exists).toHaveBeenCalledWith(
        expect.objectContaining({
          businessId,
          status: BusinessMembershipStatus.ACTIVE,
        }),
      );
    });

    it('rejects a Company member with neither company_admin nor Business access', async () => {
      projectModel.findById.mockReturnValue(
        queryStub({
          _id: projectId,
          ownerType: OwnerType.COMPANY,
          companyId,
          businessId,
        }),
      );
      companyMembershipModel.exists.mockReturnValue(queryStub(null));
      businessMembershipModel.exists.mockReturnValue(queryStub(null));

      await expect(
        guard.canActivate(contextFor(projectId, userId)),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('checks company_admin scoped to companyId, active status, and the admin role', async () => {
      projectModel.findById.mockReturnValue(
        queryStub({
          _id: projectId,
          ownerType: OwnerType.COMPANY,
          companyId,
          businessId,
        }),
      );
      companyMembershipModel.exists.mockReturnValue(queryStub(null));
      businessMembershipModel.exists.mockReturnValue(
        queryStub({ _id: new Types.ObjectId() }),
      );

      await guard.canActivate(contextFor(projectId, userId));

      expect(companyMembershipModel.exists).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId,
          role: CompanyRole.COMPANY_ADMIN,
          status: CompanyMembershipStatus.ACTIVE,
        }),
      );
    });
  });
});
