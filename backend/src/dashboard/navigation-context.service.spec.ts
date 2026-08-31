import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { NavigationContextService } from './navigation-context.service';
import { CompanyRole } from '../company-memberships/schemas/company-membership.schema';

function queryStub(result: unknown) {
  return {
    exec: jest.fn().mockResolvedValue(result),
    select: jest.fn().mockReturnThis(),
  };
}

describe('NavigationContextService', () => {
  let service: NavigationContextService;
  const userModel = { findById: jest.fn() };
  const companyModel = { find: jest.fn() };
  const businessModel = { find: jest.fn() };
  const companyMembershipModel = { find: jest.fn() };
  const businessMembershipModel = { find: jest.fn() };

  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NavigationContextService(
      userModel as never,
      companyModel as never,
      businessModel as never,
      companyMembershipModel as never,
      businessMembershipModel as never,
    );
    userModel.findById.mockReturnValue(
      queryStub({
        _id: new Types.ObjectId(userId),
        name: 'Ada',
        email: 'ada@example.com',
      }),
    );
  });

  it('throws NotFoundException when the user does not exist', async () => {
    userModel.findById.mockReturnValue(queryStub(null));
    await expect(service.getContext(userId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('always reports personalWorkspaceAvailable=true, never gated by membership', async () => {
    companyMembershipModel.find.mockReturnValue(queryStub([]));
    companyModel.find.mockReturnValue(queryStub([]));

    const result = await service.getContext(userId);
    expect(result.personalWorkspaceAvailable).toBe(true);
  });

  it('lists only Companies with an ACTIVE membership', async () => {
    companyMembershipModel.find.mockReturnValue(queryStub([]));
    companyModel.find.mockReturnValue(queryStub([]));

    await service.getContext(userId);

    const filter = companyMembershipModel.find.mock.calls[0][0];
    expect(filter.userId.toString()).toBe(userId);
    expect(filter.status).toBe('active');
  });

  it('a company_admin sees every Business in the Company, without a BusinessMembership lookup', async () => {
    const companyId = new Types.ObjectId();
    companyMembershipModel.find.mockReturnValue(
      queryStub([{ companyId, role: CompanyRole.COMPANY_ADMIN }]),
    );
    companyModel.find.mockReturnValue(
      queryStub([{ _id: companyId, name: 'Acme' }]),
    );
    businessModel.find.mockReturnValue(
      queryStub([{ _id: new Types.ObjectId(), name: 'HQ' }]),
    );

    const result = await service.getContext(userId);

    expect(result.companies[0].businesses).toHaveLength(1);
    expect(businessMembershipModel.find).not.toHaveBeenCalled();
  });

  it('a plain member sees only Businesses they hold active BusinessMembership on', async () => {
    const companyId = new Types.ObjectId();
    const memberBusinessId = new Types.ObjectId();
    companyMembershipModel.find.mockReturnValue(
      queryStub([{ companyId, role: CompanyRole.BA_MEMBER }]),
    );
    companyModel.find.mockReturnValue(
      queryStub([{ _id: companyId, name: 'Acme' }]),
    );
    businessMembershipModel.find.mockReturnValue(
      queryStub([{ businessId: memberBusinessId }]),
    );
    businessModel.find.mockReturnValue(
      queryStub([{ _id: memberBusinessId, name: 'Sales' }]),
    );

    await service.getContext(userId);

    const businessFilter = businessModel.find.mock.calls[0][0];
    expect(businessFilter._id.$in).toEqual([memberBusinessId]);
    expect(businessFilter.companyId).toBe(companyId);
  });
});
