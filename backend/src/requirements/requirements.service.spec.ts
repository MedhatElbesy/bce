import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { RequirementsService } from './requirements.service';
import { RequirementStatus } from './schemas/requirement.schema';
import { OwnerType } from '../common/enums/owner-type.enum';
import { RequirementVersionsService } from '../requirement-versions/requirement-versions.service';

function queryStub(result: unknown) {
  return {
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('RequirementsService', () => {
  let service: RequirementsService;
  const requirementModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
  };
  const projectModel = { findById: jest.fn() };
  const requirementVersionsService = {
    create: jest.fn(),
    listForRequirement: jest.fn(),
    findByVersionNumber: jest.fn(),
  } as unknown as RequirementVersionsService;

  const projectId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RequirementsService(
      requirementModel as never,
      projectModel as never,
      requirementVersionsService,
    );
  });

  describe('create', () => {
    it('throws NotFoundException when the parent Project does not exist', async () => {
      projectModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(
        service.create(projectId, userId, { title: 'X' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('gives a Personal-Project Requirement null companyId/businessId', async () => {
      projectModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(projectId),
          ownerType: OwnerType.INDIVIDUAL,
          companyId: null,
          businessId: null,
        }),
      });
      requirementModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        projectId: new Types.ObjectId(projectId),
        companyId: null,
        businessId: null,
        title: 'X',
        status: RequirementStatus.DRAFT,
        createdBy: new Types.ObjectId(userId),
      });

      await service.create(projectId, userId, { title: 'X' });

      const createArgs = requirementModel.create.mock.calls[0][0];
      expect(createArgs.companyId).toBeNull();
      expect(createArgs.businessId).toBeNull();
    });

    it('inherits companyId/businessId from a Company Project — never client-controlled', async () => {
      const companyId = new Types.ObjectId();
      const businessId = new Types.ObjectId();
      projectModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(projectId),
          ownerType: OwnerType.COMPANY,
          companyId,
          businessId,
        }),
      });
      requirementModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        projectId: new Types.ObjectId(projectId),
        companyId,
        businessId,
        title: 'X',
        status: RequirementStatus.DRAFT,
        createdBy: new Types.ObjectId(userId),
      });

      // Note: CreateRequirementDto has no companyId/businessId field at all,
      // so there is nothing for a client to override here even in principle.
      await service.create(projectId, userId, { title: 'X' });

      const createArgs = requirementModel.create.mock.calls[0][0];
      expect(createArgs.companyId).toBe(companyId);
      expect(createArgs.businessId).toBe(businessId);
    });
  });

  describe('IDOR protection (findRequirementInProject)', () => {
    it('rejects a Requirement that does not exist', async () => {
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(
        service.findOne(projectId, 'unknown'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a Requirement that exists but belongs to a different Project — same error as not-found', async () => {
      const otherProjectId = new Types.ObjectId().toString();
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(),
          projectId: new Types.ObjectId(otherProjectId),
        }),
      });

      await expect(
        service.findOne(projectId, 'some-requirement'),
      ).rejects.toThrow('Requirement not found.');
    });

    it('allows a Requirement that genuinely belongs to the route Project', async () => {
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(),
          projectId: new Types.ObjectId(projectId),
          title: 'X',
          status: RequirementStatus.DRAFT,
          createdBy: new Types.ObjectId(),
        }),
      });
      await expect(service.findOne(projectId, 'req-1')).resolves.toBeDefined();
    });
  });

  describe('update / archive', () => {
    it('update applies only the title provided', async () => {
      const requirement = {
        _id: new Types.ObjectId(),
        projectId: new Types.ObjectId(projectId),
        title: 'Old',
        status: RequirementStatus.DRAFT,
        createdBy: new Types.ObjectId(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(requirement),
      });

      await service.update(projectId, 'req-1', { title: 'New' });

      expect(requirement.title).toBe('New');
      expect(requirement.save).toHaveBeenCalled();
    });

    it('archive sets status to archived', async () => {
      const requirement = {
        _id: new Types.ObjectId(),
        projectId: new Types.ObjectId(projectId),
        title: 'X',
        status: RequirementStatus.DRAFT,
        createdBy: new Types.ObjectId(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(requirement),
      });

      await service.archive(projectId, 'req-1');

      expect(requirement.status).toBe(RequirementStatus.ARCHIVED);
    });
  });

  describe('versions', () => {
    const requirement = {
      _id: new Types.ObjectId(),
      projectId: new Types.ObjectId(projectId),
      title: 'X',
      status: RequirementStatus.DRAFT,
      createdBy: new Types.ObjectId(),
      currentVersionId: undefined as Types.ObjectId | undefined,
      save: jest.fn().mockResolvedValue(undefined),
    };

    beforeEach(() => {
      requirement.currentVersionId = undefined;
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(requirement),
      });
    });

    it('createVersion delegates to RequirementVersionsService and updates currentVersionId', async () => {
      const newVersionId = new Types.ObjectId();
      const selectionsSnapshot = [
        {
          libraryItemId: new Types.ObjectId(),
          type: 'Feature',
          version: 1,
          name: 'N',
        },
      ];
      (requirementVersionsService.create as jest.Mock).mockResolvedValue({
        _id: newVersionId,
        requirementId: requirement._id,
        versionNumber: 1,
        selectionsSnapshot,
        renderedOutput: {
          userStoryTitle: 't',
          userStoryDescription: 'd',
          acceptanceCriteria: [],
        },
        templateSnapshot: {},
        generationSnapshot: {},
        acceptanceCriteriaFormat: 'GHERKIN',
        createdBy: new Types.ObjectId(),
        createdAt: new Date(),
      });

      const dto = {
        selectionsSnapshot,
        renderedOutput: {
          userStoryTitle: 't',
          userStoryDescription: 'd',
          acceptanceCriteria: [],
        },
        templateSnapshot: { templateItemId: new Types.ObjectId(), version: 1 },
        generationSnapshot: {
          generationRuleItemId: new Types.ObjectId(),
          version: 1,
        },
      };

      const result = await service.createVersion(
        projectId,
        'req-1',
        'creator-id',
        dto as never,
      );

      expect(requirementVersionsService.create).toHaveBeenCalledWith(
        expect.objectContaining({ requirementId: requirement._id }),
      );
      expect(requirement.currentVersionId).toBe(newVersionId);
      expect(requirement.save).toHaveBeenCalled();
      // Snapshot passed through verbatim — never re-fetched from a live source.
      expect(result.selectionsSnapshot).toBe(selectionsSnapshot);
      // acceptanceCriteriaFormat mapped to response.
      expect(result.acceptanceCriteriaFormat).toBe('GHERKIN');
    });

    it('findVersion throws NotFoundException when the version number does not exist', async () => {
      (
        requirementVersionsService.findByVersionNumber as jest.Mock
      ).mockResolvedValue(null);
      await expect(
        service.findVersion(projectId, 'req-1', 99),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('findVersion under the wrong Project is blocked before ever reaching RequirementVersionsService', async () => {
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: requirement._id,
          projectId: new Types.ObjectId(), // a different Project
        }),
      });

      await expect(
        service.findVersion(projectId, 'req-1', 1),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(
        requirementVersionsService.findByVersionNumber,
      ).not.toHaveBeenCalled();
    });
  });

  describe('restoreVersion (ADR-009)', () => {
    const requirement = {
      _id: new Types.ObjectId(),
      projectId: new Types.ObjectId(projectId),
      title: 'X',
      status: RequirementStatus.DRAFT,
      createdBy: new Types.ObjectId(),
      currentVersionId: undefined as Types.ObjectId | undefined,
      save: jest.fn().mockResolvedValue(undefined),
    };
    const userId = new Types.ObjectId().toString();

    const historicalVersion = {
      _id: new Types.ObjectId(),
      requirementId: requirement._id,
      versionNumber: 1,
      selectionsSnapshot: [
        {
          libraryItemId: new Types.ObjectId(),
          type: 'Feature',
          version: 1,
          name: 'Old',
        },
      ],
      customContent: { note: 'from v1' },
      renderedOutput: {
        userStoryTitle: 'old title',
        userStoryDescription: 'd',
        acceptanceCriteria: [],
      },
      templateSnapshot: { templateItemId: new Types.ObjectId(), version: 1 },
      generationSnapshot: {
        generationRuleItemId: new Types.ObjectId(),
        version: 1,
      },
      createdBy: new Types.ObjectId(),
      createdAt: new Date('2020-01-01'),
    };

    beforeEach(() => {
      requirement.currentVersionId = undefined;
      requirement.save.mockClear();
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(requirement),
      });
    });

    it('creates a new version copying the historical version content verbatim', async () => {
      (
        requirementVersionsService.findByVersionNumber as jest.Mock
      ).mockResolvedValue(historicalVersion);
      const restoredId = new Types.ObjectId();
      (requirementVersionsService.create as jest.Mock).mockResolvedValue({
        _id: restoredId,
        requirementId: requirement._id,
        versionNumber: 2,
        selectionsSnapshot: historicalVersion.selectionsSnapshot,
        customContent: historicalVersion.customContent,
        renderedOutput: historicalVersion.renderedOutput,
        templateSnapshot: historicalVersion.templateSnapshot,
        generationSnapshot: historicalVersion.generationSnapshot,
        createdBy: new Types.ObjectId(userId),
        createdAt: new Date(),
      });

      const result = await service.restoreVersion(
        projectId,
        'req-1',
        userId,
        1,
      );

      // Restore goes through the same create() helper createVersion uses —
      // no second version-numbering mechanism.
      expect(requirementVersionsService.create).toHaveBeenCalledWith({
        requirementId: requirement._id,
        createdBy: new Types.ObjectId(userId),
        selectionsSnapshot: historicalVersion.selectionsSnapshot,
        customContent: historicalVersion.customContent,
        renderedOutput: historicalVersion.renderedOutput,
        templateSnapshot: historicalVersion.templateSnapshot,
        generationSnapshot: historicalVersion.generationSnapshot,
      });
      // Restored version gets whatever versionNumber RequirementVersionsService's
      // own next-sequential-number logic assigned (2, not 1) — never re-derived here.
      expect(result.versionNumber).toBe(2);
      expect(requirement.currentVersionId).toBe(restoredId);
      expect(requirement.save).toHaveBeenCalled();
      // No update/save call is ever made against the historical version document.
      expect(
        (historicalVersion as unknown as { save?: unknown }).save,
      ).toBeUndefined();
    });

    it('throws NotFoundException when the requested historical version does not exist for this Requirement', async () => {
      (
        requirementVersionsService.findByVersionNumber as jest.Mock
      ).mockResolvedValue(null);
      await expect(
        service.restoreVersion(projectId, 'req-1', userId, 99),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(requirementVersionsService.create).not.toHaveBeenCalled();
    });

    it('rejects (same not-found behavior) when the version belongs to a different Requirement', async () => {
      // findByVersionNumber is always scoped to requirement._id, so a version
      // number that exists only under another Requirement resolves to null here.
      (
        requirementVersionsService.findByVersionNumber as jest.Mock
      ).mockResolvedValue(null);
      await expect(
        service.restoreVersion(projectId, 'req-1', userId, 1),
      ).rejects.toThrow('RequirementVersion not found.');
    });

    it('rejects (same not-found behavior) when the Requirement belongs to a different Project', async () => {
      requirementModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: requirement._id,
          projectId: new Types.ObjectId(), // a different Project than :projectId
        }),
      });

      await expect(
        service.restoreVersion(projectId, 'req-1', userId, 1),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(
        requirementVersionsService.findByVersionNumber,
      ).not.toHaveBeenCalled();
    });

    it('propagates the ConflictException RequirementVersionsService.create throws after exhausting version-number retries', async () => {
      (
        requirementVersionsService.findByVersionNumber as jest.Mock
      ).mockResolvedValue(historicalVersion);
      const conflict = new Error(
        'Could not allocate a RequirementVersion number after concurrent writes — please retry.',
      );
      (requirementVersionsService.create as jest.Mock).mockRejectedValue(
        conflict,
      );

      await expect(
        service.restoreVersion(projectId, 'req-1', userId, 1),
      ).rejects.toThrow(conflict);
      expect(requirement.save).not.toHaveBeenCalled();
    });
  });
});
