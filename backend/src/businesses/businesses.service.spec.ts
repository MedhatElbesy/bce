import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BusinessesService } from './businesses.service';
import { BusinessStatus } from './schemas/business.schema';

function queryStub(result: unknown) {
  return {
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('BusinessesService', () => {
  let service: BusinessesService;
  const businessModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BusinessesService(businessModel as never);
  });

  describe('createDefault', () => {
    it('creates exactly one Business named "Default Business", scoped to the given company, in the given session', async () => {
      const companyId = new Types.ObjectId();
      const createdBy = new Types.ObjectId();
      const session = {} as never;
      businessModel.create.mockResolvedValue([
        { _id: new Types.ObjectId(), companyId, createdBy },
      ]);

      await service.createDefault(companyId, createdBy, session);

      expect(businessModel.create).toHaveBeenCalledTimes(1);
      const [docs, options] = businessModel.create.mock.calls[0];
      expect(docs).toEqual([
        { companyId, name: 'Default Business', createdBy },
      ]);
      expect(options).toEqual({ session });
    });
  });

  describe('listForCompany', () => {
    it('scopes strictly to the given company', async () => {
      const companyId = new Types.ObjectId().toString();
      businessModel.find.mockReturnValue(queryStub([]));

      await service.listForCompany(companyId);

      expect(businessModel.find).toHaveBeenCalledWith({
        companyId: new Types.ObjectId(companyId),
      });
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException for an unknown business', async () => {
      businessModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(service.findOne('unknown')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('applies only the fields provided', async () => {
      const business = {
        name: 'Old',
        description: 'Old Description',
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        companyId: new Types.ObjectId(),
        status: BusinessStatus.ACTIVE,
        createdBy: new Types.ObjectId(),
      };
      businessModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(business),
      });

      await service.update('id', { name: 'New' });

      expect(business.name).toBe('New');
      expect(business.description).toBe('Old Description');
      expect(business.save).toHaveBeenCalled();
    });
  });

  describe('archive', () => {
    it('sets status to archived', async () => {
      const business = {
        status: BusinessStatus.ACTIVE,
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        companyId: new Types.ObjectId(),
        name: 'Acme HQ',
        createdBy: new Types.ObjectId(),
      };
      businessModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(business),
      });

      await service.archive('id');

      expect(business.status).toBe(BusinessStatus.ARCHIVED);
    });
  });
});
