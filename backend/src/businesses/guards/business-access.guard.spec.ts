import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Types } from 'mongoose';
import { BusinessAccessGuard } from './business-access.guard';
import {
  CompanyMembershipStatus,
  CompanyRole,
} from '../../company-memberships/schemas/company-membership.schema';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

function contextFor(businessId: string, userId: string) {
  const request = { params: { businessId }, user: { sub: userId } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => jest.fn(),
  } as unknown as ExecutionContext;
}

describe('BusinessAccessGuard', () => {
  const businessModel = { findById: jest.fn() };
  const companyMembershipModel = { findOne: jest.fn() };
  const reflector = { get: jest.fn() } as unknown as Reflector;
  let guard: BusinessAccessGuard;

  const businessId = new Types.ObjectId().toString();
  const companyId = new Types.ObjectId();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new BusinessAccessGuard(
      businessModel as never,
      companyMembershipModel as never,
      reflector,
    );
  });

  it('rejects a malformed business id', async () => {
    await expect(
      guard.canActivate(contextFor('bad-id', userId)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown business', async () => {
    businessModel.findById.mockReturnValue(queryStub(null));
    await expect(
      guard.canActivate(contextFor(businessId, userId)),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('derives companyId from the Business document, not the request, and rejects a non-member', async () => {
    businessModel.findById.mockReturnValue(
      queryStub({ _id: businessId, companyId }),
    );
    companyMembershipModel.findOne.mockReturnValue(queryStub(null));

    await expect(
      guard.canActivate(contextFor(businessId, userId)),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(companyMembershipModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId,
        status: CompanyMembershipStatus.ACTIVE,
      }),
    );
  });

  it('rejects an active member whose role fails a @CompanyRoles check', async () => {
    businessModel.findById.mockReturnValue(
      queryStub({ _id: businessId, companyId }),
    );
    companyMembershipModel.findOne.mockReturnValue(
      queryStub({
        _id: new Types.ObjectId(),
        role: CompanyRole.BA_MEMBER,
        status: CompanyMembershipStatus.ACTIVE,
      }),
    );
    (reflector.get as jest.Mock).mockReturnValue([CompanyRole.COMPANY_ADMIN]);

    await expect(
      guard.canActivate(contextFor(businessId, userId)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows an active Company member and attaches request.business + request.companyMembership', async () => {
    businessModel.findById.mockReturnValue(
      queryStub({ _id: businessId, companyId }),
    );
    const membershipId = new Types.ObjectId();
    companyMembershipModel.findOne.mockReturnValue(
      queryStub({
        _id: membershipId,
        role: CompanyRole.BA_MEMBER,
        status: CompanyMembershipStatus.ACTIVE,
      }),
    );
    (reflector.get as jest.Mock).mockReturnValue(undefined);

    const context = contextFor(businessId, userId);
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    const request = context.switchToHttp().getRequest<{
      business: { id: string; companyId: string };
      companyMembership: unknown;
    }>();
    expect(request.business).toEqual({
      id: businessId,
      companyId: companyId.toString(),
    });
    expect(request.companyMembership).toEqual({
      id: membershipId.toString(),
      role: CompanyRole.BA_MEMBER,
    });
  });
});
