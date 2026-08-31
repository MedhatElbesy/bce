import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CompaniesService } from './companies.service';
import { CompanyStatus } from './schemas/company.schema';
import { CompanyMembershipsService } from '../company-memberships/company-memberships.service';
import { BusinessesService } from '../businesses/businesses.service';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

describe('CompaniesService', () => {
  let service: CompaniesService;
  const companyModel = {
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
  };
  const membershipsService = {
    createInitialAdmin: jest.fn().mockResolvedValue(undefined),
    listActiveCompanyIdsForUser: jest.fn(),
  } as unknown as CompanyMembershipsService;
  const businessesService = {
    createDefault: jest.fn().mockResolvedValue(undefined),
  } as unknown as BusinessesService;
  const sessionMock = {
    withTransaction: jest.fn(async (fn: () => Promise<void>) => fn()),
    endSession: jest.fn().mockResolvedValue(undefined),
  };
  const connection = { startSession: jest.fn().mockResolvedValue(sessionMock) };

  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    connection.startSession.mockResolvedValue(sessionMock);
    service = new CompaniesService(
      companyModel as never,
      connection as never,
      membershipsService,
      businessesService,
    );
  });

  describe('create', () => {
    it('creates the Company, its creator as company_admin, and a Default Business, inside one transaction', async () => {
      const companyId = new Types.ObjectId();
      companyModel.create.mockResolvedValue([
        {
          _id: companyId,
          name: 'Acme',
          status: CompanyStatus.ACTIVE,
          createdBy: new Types.ObjectId(userId),
        },
      ]);

      const result = await service.create(userId, { name: 'Acme' });

      expect(sessionMock.withTransaction).toHaveBeenCalled();
      expect(membershipsService.createInitialAdmin).toHaveBeenCalledWith(
        companyId,
        new Types.ObjectId(userId),
        sessionMock,
      );
      expect(businessesService.createDefault).toHaveBeenCalledWith(
        companyId,
        new Types.ObjectId(userId),
        sessionMock,
      );
      expect(sessionMock.endSession).toHaveBeenCalled();
      expect(result.name).toBe('Acme');
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException for an unknown company', async () => {
      companyModel.findById.mockReturnValue(queryStub(null));
      await expect(service.findOne('unknown')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('applies only the fields provided', async () => {
      const company = {
        name: 'Old Name',
        description: 'Old Description',
        logo: undefined,
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        status: CompanyStatus.ACTIVE,
        createdBy: new Types.ObjectId(),
      };
      companyModel.findById.mockReturnValue(queryStub(company));

      await service.update('id', { name: 'New Name' });

      expect(company.name).toBe('New Name');
      expect(company.description).toBe('Old Description');
      expect(company.save).toHaveBeenCalled();
    });

    it('throws NotFoundException for an unknown company', async () => {
      companyModel.findById.mockReturnValue(queryStub(null));
      await expect(
        service.update('unknown', { name: 'X' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('archive', () => {
    it('sets status to archived', async () => {
      const company = {
        status: CompanyStatus.ACTIVE,
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        name: 'Acme',
        createdBy: new Types.ObjectId(),
      };
      companyModel.findById.mockReturnValue(queryStub(company));

      await service.archive('id');

      expect(company.status).toBe(CompanyStatus.ARCHIVED);
      expect(company.save).toHaveBeenCalled();
    });
  });

  describe('findMine', () => {
    it('lists only companies the user has an active membership in', async () => {
      const companyId = new Types.ObjectId();
      (
        membershipsService.listActiveCompanyIdsForUser as jest.Mock
      ).mockResolvedValue([companyId]);
      companyModel.find.mockReturnValue(
        queryStub([
          {
            _id: companyId,
            name: 'Acme',
            status: CompanyStatus.ACTIVE,
            createdBy: new Types.ObjectId(),
          },
        ]),
      );

      const result = await service.findMine(userId);

      expect(companyModel.find).toHaveBeenCalledWith({
        _id: { $in: [companyId] },
      });
      expect(result).toHaveLength(1);
    });
  });
});
