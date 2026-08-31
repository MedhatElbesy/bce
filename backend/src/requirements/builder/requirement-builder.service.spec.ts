import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { RequirementBuilderService } from './requirement-builder.service';
import {
  LibraryItemStatus,
  LibraryItemType,
} from '../../library-items/schemas/library-item.schema';
import { LibraryScope } from '../../libraries/schemas/library.schema';
import { LibrariesService } from '../../libraries/libraries.service';
import { RenderingService } from '../../rendering/rendering.service';
import { RequirementsService } from '../requirements.service';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

describe('RequirementBuilderService', () => {
  let service: RequirementBuilderService;
  const itemModel = { findById: jest.fn() };
  const libraryModel = { findById: jest.fn() };
  const librariesService = {
    assertAccessible: jest.fn().mockResolvedValue(undefined),
    listAccessible: jest.fn(),
  } as unknown as LibrariesService;
  const requirementsService = {
    findOne: jest.fn(),
    listVersions: jest.fn(),
    createVersion: jest.fn(),
  } as unknown as RequirementsService;
  const renderingService = { render: jest.fn() } as unknown as RenderingService;

  const projectId = new Types.ObjectId().toString();
  const requirementId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();
  const templateItemId = new Types.ObjectId().toString();
  const generationRuleItemId = new Types.ObjectId().toString();

  const renderResult = {
    renderedOutput: {
      userStoryTitle: 'X',
      userStoryDescription: 'd',
      acceptanceCriteria: [],
    },
    templateSnapshot: { templateItemId, version: 1 },
    generationSnapshot: { generationRuleItemId, version: 1 },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (librariesService.assertAccessible as jest.Mock).mockResolvedValue(
      undefined,
    );
    (requirementsService.findOne as jest.Mock).mockResolvedValue({
      id: requirementId,
      title: 'X',
    });
    (renderingService.render as jest.Mock).mockResolvedValue(renderResult);
    service = new RequirementBuilderService(
      itemModel as never,
      libraryModel as never,
      librariesService,
      requirementsService,
      renderingService,
    );
  });

  describe('getContext', () => {
    it('composes Requirement + latest version + accessible libraries via Module 43/44, without any new authorization logic', async () => {
      const v1 = { versionNumber: 1 };
      const v2 = { versionNumber: 2 };
      (requirementsService.listVersions as jest.Mock).mockResolvedValue([
        v1,
        v2,
      ]);
      (librariesService.listAccessible as jest.Mock).mockResolvedValue([
        { scope: LibraryScope.SYSTEM },
      ]);

      const result = await service.getContext(projectId, requirementId, userId);

      expect(requirementsService.findOne).toHaveBeenCalledWith(
        projectId,
        requirementId,
      );
      expect(requirementsService.listVersions).toHaveBeenCalledWith(
        projectId,
        requirementId,
      );
      // Current state = the most recently created version, not an arbitrary pick.
      expect(result.currentSnapshot).toBe(v2);
      expect(result.accessibleLibraries).toHaveLength(1);
    });

    it('returns null currentSnapshot when the Requirement has no versions yet', async () => {
      (requirementsService.listVersions as jest.Mock).mockResolvedValue([]);
      (librariesService.listAccessible as jest.Mock).mockResolvedValue([]);

      const result = await service.getContext(projectId, requirementId, userId);
      expect(result.currentSnapshot).toBeNull();
    });

    it('propagates IDOR rejection from RequirementsService.findOne (does not re-implement the check)', async () => {
      (requirementsService.findOne as jest.Mock).mockRejectedValue(
        new NotFoundException('Requirement not found.'),
      );
      await expect(
        service.getContext(projectId, requirementId, userId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('saveSelections', () => {
    function buildDto(selections: { libraryItemId: string }[]) {
      return { selections, templateItemId, generationRuleItemId } as never;
    }

    it('rejects a nonexistent LibraryItem', async () => {
      itemModel.findById.mockReturnValue(queryStub(null));
      await expect(
        service.saveSelections(
          projectId,
          requirementId,
          userId,
          buildDto([{ libraryItemId: 'x' }]),
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a Template/GenerationRule selection — only Feature/Flow are selectable', async () => {
      itemModel.findById.mockReturnValue(
        queryStub({
          _id: 'x',
          type: LibraryItemType.TEMPLATE,
          libraryId: new Types.ObjectId(),
          name: 'T',
          version: 1,
        }),
      );
      await expect(
        service.saveSelections(
          projectId,
          requirementId,
          userId,
          buildDto([{ libraryItemId: 'x' }]),
        ),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rejects a LibraryItem whose Library the user cannot access', async () => {
      itemModel.findById.mockReturnValue(
        queryStub({
          _id: 'x',
          type: LibraryItemType.FEATURE,
          libraryId: new Types.ObjectId(),
          name: 'F',
          version: 1,
        }),
      );
      libraryModel.findById.mockReturnValue(
        queryStub({
          scope: LibraryScope.PERSONAL,
          ownerUserId: new Types.ObjectId(),
        }),
      );
      (librariesService.assertAccessible as jest.Mock).mockRejectedValue(
        new Error('forbidden'),
      );

      await expect(
        service.saveSelections(
          projectId,
          requirementId,
          userId,
          buildDto([{ libraryItemId: 'x' }]),
        ),
      ).rejects.toThrow('forbidden');
    });

    it('rejects duplicate selections in the same submission', async () => {
      await expect(
        service.saveSelections(
          projectId,
          requirementId,
          userId,
          buildDto([{ libraryItemId: 'x' }, { libraryItemId: 'x' }]),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(itemModel.findById).not.toHaveBeenCalled();
    });

    it('allows an empty selection, still renders and persists', async () => {
      (requirementsService.createVersion as jest.Mock).mockResolvedValue({
        versionNumber: 1,
      });
      await service.saveSelections(
        projectId,
        requirementId,
        userId,
        buildDto([]),
      );

      expect(renderingService.render).toHaveBeenCalledWith(
        expect.objectContaining({
          selectionsSnapshot: [],
          templateItemId,
          generationRuleItemId,
        }),
      );
      expect(requirementsService.createVersion).toHaveBeenCalledWith(
        projectId,
        requirementId,
        userId,
        expect.objectContaining({
          selectionsSnapshot: [],
          renderedOutput: renderResult.renderedOutput,
        }),
      );
    });

    it('resolves a valid Feature selection into the real SelectedItemSnapshot shape, renders it, and delegates persistence to Module 43', async () => {
      const libraryItemId = new Types.ObjectId();
      const libraryId = new Types.ObjectId();
      itemModel.findById.mockReturnValue(
        queryStub({
          _id: libraryItemId,
          type: LibraryItemType.FEATURE,
          libraryId,
          name: 'Login',
          version: 3,
          content: { businessRules: ['x'] },
          status: LibraryItemStatus.PUBLISHED,
        }),
      );
      libraryModel.findById.mockReturnValue(
        queryStub({ _id: libraryId, scope: LibraryScope.SYSTEM }),
      );
      (requirementsService.createVersion as jest.Mock).mockResolvedValue({
        versionNumber: 1,
      });

      await service.saveSelections(
        projectId,
        requirementId,
        userId,
        buildDto([{ libraryItemId: libraryItemId.toString() }]),
      );

      expect(librariesService.assertAccessible).toHaveBeenCalledWith(
        expect.objectContaining({ _id: libraryId }),
        userId,
      );

      const expectedSnapshot = [
        {
          libraryItemId: libraryItemId.toString(),
          type: LibraryItemType.FEATURE,
          version: 3,
          name: 'Login',
          content: { businessRules: ['x'] },
        },
      ];
      // The Rendering Engine receives the resolved snapshot, the Requirement's
      // own title, and the bare template/rule ids — never a client-claimed renderedOutput.
      expect(renderingService.render).toHaveBeenCalledWith(
        expect.objectContaining({
          requirementTitle: 'X',
          selectionsSnapshot: expectedSnapshot,
          templateItemId,
          generationRuleItemId,
        }),
      );

      const [, , , persistedDto] = (
        requirementsService.createVersion as jest.Mock
      ).mock.calls[0];
      expect(persistedDto.selectionsSnapshot).toEqual(expectedSnapshot);
      expect(persistedDto.renderedOutput).toBe(renderResult.renderedOutput);
      expect(persistedDto.templateSnapshot).toBe(renderResult.templateSnapshot);
      expect(persistedDto.generationSnapshot).toBe(
        renderResult.generationSnapshot,
      );
    });

    it("Module 52: resolves a Feature selection owned by the caller's own Personal Library through the same assertAccessible mechanism — no separate Builder Personal-Library path exists", async () => {
      const libraryItemId = new Types.ObjectId();
      const libraryId = new Types.ObjectId();
      itemModel.findById.mockReturnValue(
        queryStub({
          _id: libraryItemId,
          type: LibraryItemType.FEATURE,
          libraryId,
          name: 'Personal Feature',
          version: 1,
          content: {},
          status: LibraryItemStatus.DRAFT,
        }),
      );
      libraryModel.findById.mockReturnValue(
        queryStub({
          _id: libraryId,
          scope: LibraryScope.PERSONAL,
          ownerUserId: new Types.ObjectId(userId),
        }),
      );
      (requirementsService.createVersion as jest.Mock).mockResolvedValue({
        versionNumber: 1,
      });

      await service.saveSelections(
        projectId,
        requirementId,
        userId,
        buildDto([{ libraryItemId: libraryItemId.toString() }]),
      );

      expect(librariesService.assertAccessible).toHaveBeenCalledWith(
        expect.objectContaining({ scope: LibraryScope.PERSONAL }),
        userId,
      );
      expect(requirementsService.createVersion).toHaveBeenCalled();
    });
  });
});
