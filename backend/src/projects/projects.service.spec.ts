import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ProjectsService } from './projects.service';
import { OwnerType } from '../common/enums/owner-type.enum';
import { ProjectStatus } from './schemas/project.schema';

function queryStub(result: unknown) {
  return {
    exec: jest.fn().mockResolvedValue(result),
    select: jest.fn().mockReturnThis(),
  };
}

describe('ProjectsService', () => {
  let service: ProjectsService;
  const projectModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
  };
  const businessModel = { findById: jest.fn() };
  const companyMembershipModel = { exists: jest.fn(), find: jest.fn() };
  const businessMembershipModel = { exists: jest.fn(), find: jest.fn() };

  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProjectsService(
      projectModel as never,
      businessModel as never,
      companyMembershipModel as never,
      businessMembershipModel as never,
    );
  });

  describe('create — Personal', () => {
    it('creates with ownerUserId forced to the authenticated user, no companyId/businessId lookup', async () => {
      projectModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        ownerType: OwnerType.INDIVIDUAL,
        ownerUserId: new Types.ObjectId(userId),
        name: 'My Project',
        status: ProjectStatus.DRAFT,
        createdBy: new Types.ObjectId(userId),
      });

      await service.create(userId, {
        ownerType: OwnerType.INDIVIDUAL,
        name: 'My Project',
      });

      const createArgs = projectModel.create.mock.calls[0][0];
      expect(createArgs.ownerUserId.toString()).toBe(userId);
      expect(createArgs.companyId).toBeUndefined();
      expect(businessModel.findById).not.toHaveBeenCalled();
    });
  });

  describe('create — Company', () => {
    const businessId = new Types.ObjectId().toString();
    const companyId = new Types.ObjectId();

    it('rejects an unknown Business', async () => {
      businessModel.findById.mockReturnValue(queryStub(null));
      await expect(
        service.create(userId, {
          ownerType: OwnerType.COMPANY,
          businessId,
          name: 'X',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a caller with neither company_admin nor Business access', async () => {
      businessModel.findById.mockReturnValue(
        queryStub({ _id: new Types.ObjectId(businessId), companyId }),
      );
      companyMembershipModel.exists.mockReturnValue(queryStub(null));
      businessMembershipModel.exists.mockReturnValue(queryStub(null));

      await expect(
        service.create(userId, {
          ownerType: OwnerType.COMPANY,
          businessId,
          name: 'X',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('derives companyId from the Business document, never from the client, and creates the Project', async () => {
      const businessObjectId = new Types.ObjectId(businessId);
      businessModel.findById.mockReturnValue(
        queryStub({ _id: businessObjectId, companyId }),
      );
      companyMembershipModel.exists.mockReturnValue(
        queryStub({ _id: new Types.ObjectId() }),
      );
      projectModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        ownerType: OwnerType.COMPANY,
        companyId,
        businessId: businessObjectId,
        name: 'X',
        status: ProjectStatus.DRAFT,
        createdBy: new Types.ObjectId(userId),
      });

      await service.create(userId, {
        ownerType: OwnerType.COMPANY,
        businessId,
        name: 'X',
      });

      const createArgs = projectModel.create.mock.calls[0][0];
      expect(createArgs.companyId).toBe(companyId);
      expect(createArgs.businessId).toBe(businessObjectId);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException for an unknown project', async () => {
      projectModel.findById.mockReturnValue(queryStub(null));
      await expect(service.findOne('unknown')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('applies only the fields provided', async () => {
      const project = {
        name: 'Old',
        objective: 'Old objective',
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        ownerType: OwnerType.INDIVIDUAL,
        status: ProjectStatus.DRAFT,
        createdBy: new Types.ObjectId(),
      };
      projectModel.findById.mockReturnValue(queryStub(project));

      await service.update('id', { name: 'New' });

      expect(project.name).toBe('New');
      expect(project.objective).toBe('Old objective');
    });
  });

  describe('archive', () => {
    it('sets status to archived', async () => {
      const project = {
        status: ProjectStatus.DRAFT,
        save: jest.fn().mockResolvedValue(undefined),
        _id: new Types.ObjectId(),
        ownerType: OwnerType.INDIVIDUAL,
        createdBy: new Types.ObjectId(),
      };
      projectModel.findById.mockReturnValue(queryStub(project));

      await service.archive('id');

      expect(project.status).toBe(ProjectStatus.ARCHIVED);
    });
  });

  describe('findMine', () => {
    it('queries Personal ownership plus admin-company and member-business scoping', async () => {
      companyMembershipModel.find.mockReturnValue(queryStub([]));
      businessMembershipModel.find.mockReturnValue(queryStub([]));
      projectModel.find.mockReturnValue(queryStub([]));

      await service.findMine(userId);

      const filter = projectModel.find.mock.calls[0][0];
      expect(filter.$or).toHaveLength(3);
      expect(filter.$or[0]).toEqual({
        ownerType: OwnerType.INDIVIDUAL,
        ownerUserId: new Types.ObjectId(userId),
      });
    });
  });
});
