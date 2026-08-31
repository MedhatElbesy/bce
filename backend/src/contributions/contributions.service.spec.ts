import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ContributionsService } from './contributions.service';
import {
  Contribution,
  ContributionStatus,
  ContributionType,
} from './schemas/contribution.schema';
import { LibraryItemsService } from '../library-items/library-items.service';
import { LibrariesService } from '../libraries/libraries.service';
import { UsersService } from '../users/users.service';
import {
  LibraryItemType,
  LibraryItemStatus,
} from '../library-items/schemas/library-item.schema';
import { LibraryScope } from '../libraries/schemas/library.schema';
import { Types } from 'mongoose';

describe('ContributionsService', () => {
  let service: ContributionsService;
  let mockContributionModel: any;
  let mockItemModel: any;
  let mockLibraryModel: any;
  let mockLibraryItemsService: any;
  let mockLibrariesService: any;
  let mockUsersService: any;

  const userId = new Types.ObjectId().toString();
  const adminId = new Types.ObjectId().toString();
  const libraryId = new Types.ObjectId().toString();
  const itemId = new Types.ObjectId().toString();
  const systemLibraryId = new Types.ObjectId().toString();
  const contributionId = new Types.ObjectId().toString();

  const createMockContribution = (overrides: any = {}): any => ({
    _id: new Types.ObjectId(contributionId),
    contributorId: new Types.ObjectId(userId),
    sourceItemId: new Types.ObjectId(itemId),
    sourceLibraryId: new Types.ObjectId(libraryId),
    type: ContributionType.FEATURE,
    itemName: 'Test Feature',
    itemSnapshot: {
      content: {},
      components: {},
      variables: {},
      condition: null,
      action: null,
      priority: 0,
      status: 'draft',
      version: 1,
    },
    status: ContributionStatus.PENDING,
    pointsAwarded: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    mockContributionModel = {
      create: jest.fn(),
      find: jest.fn(),
      findById: jest.fn((id) => ({ exec: jest.fn() })),
      findOne: jest.fn((query) => ({ exec: jest.fn() })),
      findOneAndUpdate: jest.fn(),
    };

    mockItemModel = {
      findById: jest.fn((id) => ({ exec: jest.fn() })),
      create: jest.fn(),
    };

    mockLibraryModel = {
      findById: jest.fn((id) => ({ exec: jest.fn() })),
      findOne: jest.fn((query) => ({ exec: jest.fn() })),
    };

    mockLibraryItemsService = {
      create: jest.fn(),
    };

    mockLibrariesService = {
      assertAccessible: jest.fn(),
    };

    mockUsersService = {
      findById: jest.fn(),
      incrementPoints: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContributionsService,
        {
          provide: getModelToken(Contribution.name),
          useValue: mockContributionModel,
        },
        {
          provide: 'LibraryItemModel',
          useValue: mockItemModel,
        },
        {
          provide: 'LibraryModel',
          useValue: mockLibraryModel,
        },
        {
          provide: LibraryItemsService,
          useValue: mockLibraryItemsService,
        },
        {
          provide: LibrariesService,
          useValue: mockLibrariesService,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    })
      .overrideProvider(getModelToken('LibraryItem'))
      .useValue(mockItemModel)
      .overrideProvider(getModelToken('Library'))
      .useValue(mockLibraryModel)
      .compile();

    service = module.get<ContributionsService>(ContributionsService);
  });

  describe('submit', () => {
    it('should create a pending contribution for a valid Feature', async () => {
      const sourceLibrary = {
        _id: new Types.ObjectId(libraryId),
        scope: LibraryScope.PERSONAL,
        ownerUserId: userId,
      };
      const sourceItem = {
        _id: new Types.ObjectId(itemId),
        libraryId: new Types.ObjectId(libraryId),
        type: LibraryItemType.FEATURE,
        name: 'Test Feature',
        status: LibraryItemStatus.DRAFT,
        version: 1,
        content: { scenarios: [] },
        components: {},
        variables: {},
        condition: null,
        action: null,
        priority: 0,
      };

      mockLibraryModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(sourceLibrary),
      });
      mockItemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(sourceItem),
      });
      mockLibrariesService.assertAccessible.mockResolvedValue(undefined);

      const createdContribution = createMockContribution({
        itemSnapshot: {
          itemId: itemId,
          type: LibraryItemType.FEATURE,
          name: 'Test Feature',
          description: undefined,
          content: { scenarios: [] },
          components: {},
          variables: {},
          condition: null,
          action: null,
          priority: 0,
          status: LibraryItemStatus.DRAFT,
          version: 1,
        },
      });

      mockContributionModel.create.mockResolvedValue(createdContribution);

      const result = await service.submit(userId, {
        sourceLibraryId: libraryId,
        sourceItemId: itemId,
      });

      expect(result.status).toBe(ContributionStatus.PENDING);
      expect(result.type).toBe(ContributionType.FEATURE);
      expect(result.pointsAwarded).toBe(false);
    });

    it('should reject Template submissions', async () => {
      const sourceLibrary = {
        _id: new Types.ObjectId(libraryId),
        scope: LibraryScope.PERSONAL,
      };
      const sourceItem = {
        _id: new Types.ObjectId(itemId),
        libraryId: new Types.ObjectId(libraryId),
        type: LibraryItemType.TEMPLATE,
        name: 'Test Template',
      };

      mockLibraryModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(sourceLibrary),
      });
      mockItemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(sourceItem),
      });
      mockLibrariesService.assertAccessible.mockResolvedValue(undefined);

      await expect(
        service.submit(userId, {
          sourceLibraryId: libraryId,
          sourceItemId: itemId,
        }),
      ).rejects.toThrow(/Only Feature and Flow/);
    });

    it('should reject inaccessible source items', async () => {
      const sourceLibrary = {
        _id: new Types.ObjectId(libraryId),
        scope: LibraryScope.PERSONAL,
      };

      mockLibraryModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(sourceLibrary),
      });
      mockLibrariesService.assertAccessible.mockRejectedValue(
        new ForbiddenException(),
      );

      await expect(
        service.submit(userId, {
          sourceLibraryId: libraryId,
          sourceItemId: itemId,
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('approve', () => {
    it('should approve a pending contribution and award points', async () => {
      const systemLibrary = {
        _id: new Types.ObjectId(systemLibraryId),
        scope: LibraryScope.SYSTEM,
      };
      const contribution = createMockContribution({
        status: ContributionStatus.PENDING,
        pointsAwarded: false,
      });

      const newSystemItem = {
        _id: new Types.ObjectId(),
      };

      const approvedContribution = createMockContribution({
        status: ContributionStatus.APPROVED,
        reviewedBy: new Types.ObjectId(adminId),
        reviewedAt: new Date(),
        systemLibraryItemId: newSystemItem._id,
      });

      mockContributionModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(contribution),
      });
      mockLibraryModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(systemLibrary),
      });
      mockItemModel.create.mockResolvedValue(newSystemItem);
      mockUsersService.findById.mockResolvedValue({ name: 'Test User' });
      mockUsersService.incrementPoints.mockResolvedValue(undefined);
      mockContributionModel.findOneAndUpdate
        .mockResolvedValueOnce(approvedContribution)
        .mockResolvedValueOnce(approvedContribution);

      const result = await service.approve(contributionId, adminId);

      expect(result.status).toBe(ContributionStatus.APPROVED);
      expect(mockUsersService.incrementPoints).toHaveBeenCalledWith(userId, 1);
      expect(mockContributionModel.findOneAndUpdate).toHaveBeenCalledTimes(2);
    });

    it('should prevent approving non-pending contributions', async () => {
      const contribution = createMockContribution({
        status: ContributionStatus.APPROVED,
      });

      mockContributionModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(contribution),
      });

      await expect(service.approve(contributionId, adminId)).rejects.toThrow(
        ConflictException,
      );
      expect(mockContributionModel.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('should be idempotent: repeated approval does not award points again', async () => {
      const systemLibrary = {
        _id: new Types.ObjectId(systemLibraryId),
        scope: LibraryScope.SYSTEM,
      };
      const contribution = createMockContribution({
        status: ContributionStatus.PENDING,
        pointsAwarded: true,
      });

      const newSystemItem = {
        _id: new Types.ObjectId(),
      };

      const approvedContribution = createMockContribution({
        status: ContributionStatus.APPROVED,
        pointsAwarded: true,
        reviewedBy: new Types.ObjectId(adminId),
        reviewedAt: new Date(),
        systemLibraryItemId: newSystemItem._id,
      });

      mockContributionModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(contribution),
      });
      mockLibraryModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(systemLibrary),
      });
      mockItemModel.create.mockResolvedValue(newSystemItem);
      mockUsersService.findById.mockResolvedValue({ name: 'Test User' });
      mockContributionModel.findOneAndUpdate
        .mockResolvedValueOnce(approvedContribution)
        .mockResolvedValueOnce(null);

      await service.approve(contributionId, adminId);

      expect(mockUsersService.incrementPoints).not.toHaveBeenCalled();
    });
  });

  describe('reject', () => {
    it('should reject a pending contribution without awarding points', async () => {
      const contribution = createMockContribution({
        status: ContributionStatus.PENDING,
      });

      const rejectedContribution = createMockContribution({
        status: ContributionStatus.REJECTED,
        reviewedBy: new Types.ObjectId(adminId),
        reviewedAt: new Date(),
      });

      mockContributionModel.findOneAndUpdate.mockResolvedValue(
        rejectedContribution,
      );

      const result = await service.reject(contributionId, adminId);

      expect(result.status).toBe(ContributionStatus.REJECTED);
      expect(mockUsersService.incrementPoints).not.toHaveBeenCalled();
      expect(mockContributionModel.findOneAndUpdate).toHaveBeenCalled();
    });

    it('should prevent rejecting non-pending contributions', async () => {
      const contribution = createMockContribution({
        status: ContributionStatus.REJECTED,
      });

      mockContributionModel.findOneAndUpdate.mockResolvedValue(null);
      mockContributionModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(contribution),
      });

      await expect(service.reject(contributionId, adminId)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('listByContributor', () => {
    it('should list contributions by a specific contributor', async () => {
      const contributions = [createMockContribution()];

      mockContributionModel.find = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(contributions),
        }),
      });

      const result = await service.listByContributor(userId);

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe(ContributionStatus.PENDING);
    });
  });
});
