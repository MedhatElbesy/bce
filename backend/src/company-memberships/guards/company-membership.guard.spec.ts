import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Types } from 'mongoose';
import { CompanyMembershipGuard } from './company-membership.guard';
import {
  CompanyMembershipStatus,
  CompanyRole,
} from '../schemas/company-membership.schema';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

function contextFor(companyId: string, userId: string) {
  const request = { params: { companyId }, user: { sub: userId } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => jest.fn(),
  } as unknown as ExecutionContext;
}

describe('CompanyMembershipGuard', () => {
  const companyModel = { findById: jest.fn() };
  const membershipModel = { findOne: jest.fn() };
  const reflector = { get: jest.fn() } as unknown as Reflector;
  let guard: CompanyMembershipGuard;

  const companyId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new CompanyMembershipGuard(
      companyModel as never,
      membershipModel as never,
      reflector,
    );
  });

  it('rejects a malformed company id', async () => {
    await expect(
      guard.canActivate(contextFor('not-an-id', userId)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown company', async () => {
    companyModel.findById.mockReturnValue(queryStub(null));
    await expect(
      guard.canActivate(contextFor(companyId, userId)),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a user with no active membership in the company', async () => {
    companyModel.findById.mockReturnValue(queryStub({ _id: companyId }));
    membershipModel.findOne.mockReturnValue(queryStub(null));
    await expect(
      guard.canActivate(contextFor(companyId, userId)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects an active member whose role is not in the required @CompanyRoles list', async () => {
    companyModel.findById.mockReturnValue(queryStub({ _id: companyId }));
    membershipModel.findOne.mockReturnValue(
      queryStub({
        _id: new Types.ObjectId(),
        role: CompanyRole.BA_MEMBER,
        status: CompanyMembershipStatus.ACTIVE,
      }),
    );
    (reflector.get as jest.Mock).mockReturnValue([CompanyRole.COMPANY_ADMIN]);

    await expect(
      guard.canActivate(contextFor(companyId, userId)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows an active member and attaches request.companyMembership', async () => {
    companyModel.findById.mockReturnValue(queryStub({ _id: companyId }));
    const membershipId = new Types.ObjectId();
    membershipModel.findOne.mockReturnValue(
      queryStub({
        _id: membershipId,
        role: CompanyRole.BA_MEMBER,
        status: CompanyMembershipStatus.ACTIVE,
      }),
    );
    (reflector.get as jest.Mock).mockReturnValue(undefined);

    const context = contextFor(companyId, userId);
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    const request = context
      .switchToHttp()
      .getRequest<{ companyMembership: { id: string; role: string } }>();
    expect(request.companyMembership).toEqual({
      id: membershipId.toString(),
      role: CompanyRole.BA_MEMBER,
    });
  });
});
