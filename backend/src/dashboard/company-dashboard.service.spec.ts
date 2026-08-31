import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CompanyDashboardService } from './company-dashboard.service';
import { BusinessStatus } from '../businesses/schemas/business.schema';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

describe('CompanyDashboardService', () => {
  let service: CompanyDashboardService;
  const companyModel = { findById: jest.fn() };
  const businessModel = { findById: jest.fn(), countDocuments: jest.fn() };
  const companyMembershipModel = {
    countDocuments: jest.fn(),
    exists: jest.fn(),
  };
  const businessMembershipModel = {
    countDocuments: jest.fn(),
    exists: jest.fn(),
  };
  const projectModel = { countDocuments: jest.fn() };
  const requirementModel = { countDocuments: jest.fn() };

  const companyId = new Types.ObjectId().toString();
  const businessId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CompanyDashboardService(
      companyModel as never,
      businessModel as never,
      companyMembershipModel as never,
      businessMembershipModel as never,
      projectModel as never,
      requirementModel as never,
    );
    companyModel.findById.mockReturnValue(
      queryStub({
        _id: new Types.ObjectId(companyId),
        name: 'Acme',
        status: 'active',
      }),
    );
    companyMembershipModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
    businessModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
    projectModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
    requirementModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
  });

  describe('getDashboard', () => {
    it('throws NotFoundException for an unknown company', async () => {
      companyModel.findById.mockReturnValue(queryStub(null));
      await expect(service.getDashboard(companyId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('scopes Project/Requirement counts to the whole Company (ownerType=company, companyId)', async () => {
      await service.getDashboard(companyId);

      const projectFilters = projectModel.countDocuments.mock.calls.map(
        (c) => c[0],
      );
      for (const filter of projectFilters) {
        expect(filter.companyId.toString()).toBe(companyId);
        expect(filter.businessId).toBeUndefined();
      }
    });
  });

  describe('getBusinessDashboard', () => {
    it('rejects a Business that does not exist', async () => {
      businessModel.findById.mockReturnValue(queryStub(null));
      await expect(
        service.getBusinessDashboard(companyId, businessId, userId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a Business that belongs to a different Company — cross-company access', async () => {
      businessModel.findById.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(businessId),
          companyId: new Types.ObjectId(),
        }),
      );
      await expect(
        service.getBusinessDashboard(companyId, businessId, userId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a caller who is neither company_admin nor an active BusinessMembership holder', async () => {
      businessModel.findById.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(businessId),
          companyId: new Types.ObjectId(companyId),
        }),
      );
      companyMembershipModel.exists.mockReturnValue(queryStub(null));
      businessMembershipModel.exists.mockReturnValue(queryStub(null));

      await expect(
        service.getBusinessDashboard(companyId, businessId, userId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows a company_admin without requiring BusinessMembership', async () => {
      businessModel.findById.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(businessId),
          companyId: new Types.ObjectId(companyId),
          name: 'HQ',
          status: BusinessStatus.ACTIVE,
        }),
      );
      companyMembershipModel.exists.mockReturnValue(
        queryStub({ _id: new Types.ObjectId() }),
      );
      businessMembershipModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(0),
      });

      await expect(
        service.getBusinessDashboard(companyId, businessId, userId),
      ).resolves.toBeDefined();
      expect(businessMembershipModel.exists).not.toHaveBeenCalled();
    });

    it('scopes Project/Requirement counts to the Business, not the whole Company', async () => {
      businessModel.findById.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(businessId),
          companyId: new Types.ObjectId(companyId),
          name: 'HQ',
          status: BusinessStatus.ACTIVE,
        }),
      );
      companyMembershipModel.exists.mockReturnValue(
        queryStub({ _id: new Types.ObjectId() }),
      );
      businessMembershipModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(0),
      });

      await service.getBusinessDashboard(companyId, businessId, userId);

      const projectFilters = projectModel.countDocuments.mock.calls.map(
        (c) => c[0],
      );
      for (const filter of projectFilters) {
        expect(filter.businessId.toString()).toBe(businessId);
        expect(filter.companyId).toBeUndefined();
      }
    });
  });
});
