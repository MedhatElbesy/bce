import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  LibraryItem,
  LibraryItemDocument,
  LibraryItemType,
} from '../../library-items/schemas/library-item.schema';
import {
  Library,
  LibraryDocument,
} from '../../libraries/schemas/library.schema';
import { LibrariesService } from '../../libraries/libraries.service';
import { RenderingService } from '../../rendering/rendering.service';
import { RequirementsService } from '../requirements.service';
import { BuildRequirementVersionDto } from './dto/build-requirement-version.dto';
import { RequirementVersionResponse } from '../interfaces/requirement-version-response.interface';
import { BuilderContextResponse } from './interfaces/builder-context-response.interface';

interface ResolvedSelection {
  libraryItemId: string;
  type: string;
  version: number;
  name: string;
  content?: Record<string, unknown>;
}

/**
 * The selection/builder layer (Module 45) — NOT the Rendering Engine.
 * Composed entirely of Module 43/44's existing public service methods
 * plus one new capability: resolving bare `{libraryItemId}` selections
 * into the schema's real `SelectedItemSnapshot` shape, server-side, so a
 * client can never claim arbitrary content for a real id.
 *
 * `renderedOutput` is computed by `RenderingService` (Module 46), never
 * accepted from the client — closing the gap this file originally flagged
 * as an explicit limitation. `templateItemId`/`generationRuleItemId`
 * follow the same resolve-and-access-check pattern as `selections`.
 */
@Injectable()
export class RequirementBuilderService {
  constructor(
    @InjectModel(LibraryItem.name)
    private readonly itemModel: Model<LibraryItemDocument>,
    @InjectModel(Library.name)
    private readonly libraryModel: Model<LibraryDocument>,
    private readonly librariesService: LibrariesService,
    private readonly requirementsService: RequirementsService,
    private readonly renderingService: RenderingService,
  ) {}

  /**
   * "Load Builder Context" and "Retrieve current builder state" are the
   * same read — the most recently saved RequirementVersion (if any) IS the
   * current state, since `RequirementsService.createVersion()` always
   * repoints `currentVersionId` to the version it just created.
   */
  async getContext(
    projectId: string,
    requirementId: string,
    userId: string,
  ): Promise<BuilderContextResponse> {
    const requirement = await this.requirementsService.findOne(
      projectId,
      requirementId,
    );
    const versions = await this.requirementsService.listVersions(
      projectId,
      requirementId,
    );
    const currentSnapshot =
      versions.length > 0 ? versions[versions.length - 1] : null;
    const accessibleLibraries =
      await this.librariesService.listAccessible(userId);

    return { requirement, currentSnapshot, accessibleLibraries };
  }

  /**
   * "Render Preview" — compute rendering without persistence. Read-only,
   * used for live preview during Builder interaction.
   */
  async renderPreview(
    projectId: string,
    requirementId: string,
    userId: string,
    dto: BuildRequirementVersionDto,
  ): Promise<{ renderedOutput: any }> {
    const requirement = await this.requirementsService.findOne(
      projectId,
      requirementId,
    );
    const selectionsSnapshot = await this.resolveSelections(
      dto.selections,
      userId,
    );

    const { renderedOutput } = await this.renderingService.render({
      requirementTitle: requirement.title,
      selectionsSnapshot,
      customContent: dto.customContent,
      templateItemId: dto.templateItemId,
      generationRuleItemId: dto.generationRuleItemId,
      acceptanceCriteriaFormat: dto.acceptanceCriteriaFormat,
      selectedAcceptanceCriteriaIds: dto.selectedAcceptanceCriteriaIds,
      userId,
    });

    return { renderedOutput };
  }

  /**
   * "Select/Update Selections" + "Save Builder State": every save creates a
   * new RequirementVersion (the only persistence mechanism `Requirement`
   * actually has for content — it carries no separate draft/current-state
   * field of its own; see the Module 45 doc, "Judgment Calls"). Delegates
   * the actual version creation — including its own IDOR check and
   * version-number allocation — to `RequirementsService.createVersion()`
   * unchanged; this method's own job stops at resolving `selections` into
   * a real `selectionsSnapshot`.
   */
  async saveSelections(
    projectId: string,
    requirementId: string,
    userId: string,
    dto: BuildRequirementVersionDto,
  ): Promise<RequirementVersionResponse> {
    // findOne re-verifies IDOR (Requirement belongs to routed Project) and
    // supplies the title RenderedOutput.userStoryTitle uses.
    const requirement = await this.requirementsService.findOne(
      projectId,
      requirementId,
    );
    const selectionsSnapshot = await this.resolveSelections(
      dto.selections,
      userId,
    );

    const { renderedOutput, templateSnapshot, generationSnapshot } =
      await this.renderingService.render({
        requirementTitle: requirement.title,
        selectionsSnapshot,
        customContent: dto.customContent,
        templateItemId: dto.templateItemId,
        generationRuleItemId: dto.generationRuleItemId,
        acceptanceCriteriaFormat: dto.acceptanceCriteriaFormat,
        selectedAcceptanceCriteriaIds: dto.selectedAcceptanceCriteriaIds,
        userId,
      });

    return this.requirementsService.createVersion(
      projectId,
      requirementId,
      userId,
      {
        selectionsSnapshot,
        customContent: dto.customContent,
        renderedOutput,
        templateSnapshot,
        generationSnapshot,
        acceptanceCriteriaFormat: dto.acceptanceCriteriaFormat,
      },
    );
  }

  private async resolveSelections(
    selections: { libraryItemId: string }[],
    userId: string,
  ): Promise<ResolvedSelection[]> {
    const seen = new Set<string>();
    for (const selection of selections) {
      if (seen.has(selection.libraryItemId)) {
        throw new BadRequestException(
          `LibraryItem ${selection.libraryItemId} was selected more than once — duplicate selections are rejected.`,
        );
      }
      seen.add(selection.libraryItemId);
    }

    const resolved: ResolvedSelection[] = [];
    for (const selection of selections) {
      resolved.push(
        await this.resolveSelection(selection.libraryItemId, userId),
      );
    }
    return resolved;
  }

  private async resolveSelection(
    libraryItemId: string,
    userId: string,
  ): Promise<ResolvedSelection> {
    const item = await this.itemModel.findById(libraryItemId).exec();
    if (!item) {
      throw new NotFoundException(`LibraryItem ${libraryItemId} not found.`);
    }

    // Only Feature/Flow items are selectable as Requirement content — Template
    // and GenerationRule are referenced through their own dedicated
    // `templateSnapshot`/`generationSnapshot` fields, not through
    // `selectionsSnapshot`. A Module 45 judgment call inferred from the
    // schema's own four-way field separation — see the Module 45 doc.
    if (
      item.type !== LibraryItemType.FEATURE &&
      item.type !== LibraryItemType.FLOW
    ) {
      throw new ConflictException(
        `LibraryItem ${libraryItemId} has type "${item.type}" — only Feature/Flow items may be selected into a Requirement.`,
      );
    }

    const library = await this.libraryModel.findById(item.libraryId).exec();
    if (!library) {
      throw new NotFoundException(
        'The Library owning this item could not be found.',
      );
    }
    // Reuses Module 44's exact access rule — not re-implemented here.
    await this.librariesService.assertAccessible(library, userId);

    return {
      libraryItemId: item._id.toString(),
      type: item.type,
      version: item.version,
      name: item.name,
      content: item.content,
    };
  }
}
