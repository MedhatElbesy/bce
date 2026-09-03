import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  LibraryItem,
  LibraryItemDocument,
  LibraryItemType,
} from '../library-items/schemas/library-item.schema';
import { Library, LibraryDocument } from '../libraries/schemas/library.schema';
import { LibrariesService } from '../libraries/libraries.service';
import { TemplateEngine } from './engines/template-engine';
import {
  GenerationRuleEngine,
  AcceptanceCriterionText,
  GenerationCondition,
  GenerationAction,
} from './engines/generation-rule-engine';
import { RenderInput } from './interfaces/render-input.interface';
import { RenderResult } from './interfaces/render-result.interface';
import { AcceptanceCriteriaFormat } from '../requirement-versions/schemas/requirement-version.schema';

interface TemplateComponents {
  userStory?: string;
  acceptanceCriteria?: { given: string; when: string; then: string }[];
}

/**
 * The Deterministic Rendering Engine (Module 46). Pure application logic —
 * no AI/LLM, no external calls, no randomness, no clock — closing the gap
 * Module 45 explicitly flagged: `renderedOutput` is computed here, never
 * accepted from a client. `templateItemId`/`generationRuleItemId` follow
 * the exact same "bare id in, server-resolved snapshot out, access-checked"
 * pattern Module 45 already established for `selectionsSnapshot` — not a
 * new authorization mechanism.
 *
 * Operates entirely on its `RenderInput` argument (built by the caller
 * from an immutable RequirementVersion's own snapshots when re-rendering,
 * or from a fresh Builder selection when creating one) — it never reaches
 * into mutable "current" Library state on its own beyond resolving the two
 * ids this call was given, and never mutates a LibraryItem or a previously
 * persisted RequirementVersion.
 */
@Injectable()
export class RenderingService {
  constructor(
    @InjectModel(LibraryItem.name)
    private readonly itemModel: Model<LibraryItemDocument>,
    @InjectModel(Library.name)
    private readonly libraryModel: Model<LibraryDocument>,
    private readonly librariesService: LibrariesService,
    private readonly templateEngine: TemplateEngine,
    private readonly generationRuleEngine: GenerationRuleEngine,
  ) {}

  async render(input: RenderInput): Promise<RenderResult> {
    const templateItem = await this.resolveLibraryItem(
      input.templateItemId,
      LibraryItemType.TEMPLATE,
      input.userId,
    );
    const ruleItem = await this.resolveLibraryItem(
      input.generationRuleItemId,
      LibraryItemType.GENERATION_RULE,
      input.userId,
    );

    const context: Record<string, unknown> = {};
    for (const selection of input.selectionsSnapshot) {
      Object.assign(context, selection.content);
    }
    // Customization always wins over Library-provided defaults — never the
    // reverse — and never touches the Library itself.
    Object.assign(context, input.customContent);

    const selectedItemIds = new Set(
      input.selectionsSnapshot.map((s) => s.libraryItemId),
    );
    const extraCriteria: AcceptanceCriterionText[] = [];

    if (ruleItem.condition !== undefined) {
      const passed = this.generationRuleEngine.evaluateCondition(
        ruleItem.condition as GenerationCondition,
        selectedItemIds,
        context,
      );
      if (passed && ruleItem.action !== undefined) {
        this.generationRuleEngine.applyAction(
          ruleItem.action as GenerationAction,
          context,
          extraCriteria,
        );
      }
    }

    const components = this.readTemplateComponents(templateItem);
    const userStoryDescription = this.templateEngine.render(
      components.userStory as string,
      context,
    );

    // Build set of all selected AC IDs from all items
    const allSelectedAcIds = new Set<string>();
    if (input.selectedAcceptanceCriteriaIds) {
      for (const acIds of Object.values(input.selectedAcceptanceCriteriaIds)) {
        if (Array.isArray(acIds)) {
          acIds.forEach(id => allSelectedAcIds.add(id));
        }
      }
    }

    let acceptanceCriteria: AcceptanceCriterionText[] = (
      components.acceptanceCriteria ?? []
    ).map((ac: any) => {
      const rendered = {
        given: this.templateEngine.render(ac.given, context),
        when: this.templateEngine.render(ac.when, context),
        then: this.templateEngine.render(ac.then, context),
      };
      // Store AC metadata if it exists (for filtering logic)
      (rendered as any)._acId = ac.id;
      return rendered;
    });

    // Filter AC by selected AC IDs if any are selected
    if (allSelectedAcIds.size > 0) {
      acceptanceCriteria = acceptanceCriteria.filter(
        (ac: any) => !ac._acId || allSelectedAcIds.has(ac._acId)
      );
    }

    acceptanceCriteria.push(...extraCriteria);

    // Format transformation: GHERKIN (default) or BULLET_POINTS
    const format = input.acceptanceCriteriaFormat ?? AcceptanceCriteriaFormat.GHERKIN;
    if (format === AcceptanceCriteriaFormat.BULLET_POINTS) {
      acceptanceCriteria = acceptanceCriteria.map((ac) =>
        this.transformToBulletPoints(ac),
      );
    }

    return {
      renderedOutput: {
        userStoryTitle: input.requirementTitle,
        userStoryDescription,
        acceptanceCriteria,
      },
      templateSnapshot: {
        templateItemId: templateItem._id.toString(),
        version: templateItem.version,
        components: templateItem.components,
      },
      generationSnapshot: {
        generationRuleItemId: ruleItem._id.toString(),
        version: ruleItem.version,
        condition: ruleItem.condition,
        action: ruleItem.action,
      },
    };
  }

  private transformToBulletPoints(ac: AcceptanceCriterionText): AcceptanceCriterionText {
    const bullets: string[] = [];
    if (ac.given) bullets.push(ac.given);
    if (ac.when) bullets.push(ac.when);
    if (ac.then) bullets.push(ac.then);
    const bulletText = bullets.join('\n');
    return {
      given: bulletText,
      when: '',
      then: '',
    };
  }

  private async resolveLibraryItem(
    itemId: string,
    expectedType: LibraryItemType,
    userId: string,
  ): Promise<LibraryItemDocument> {
    const item = await this.itemModel.findById(itemId).exec();
    if (!item) {
      throw new NotFoundException(`LibraryItem ${itemId} not found.`);
    }
    if (item.type !== expectedType) {
      throw new BadRequestException(
        `LibraryItem ${itemId} has type "${item.type}", expected "${expectedType}".`,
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

    return item;
  }

  private readTemplateComponents(
    templateItem: LibraryItemDocument,
  ): TemplateComponents {
    const components = templateItem.components as
      TemplateComponents | undefined;
    if (!components || typeof components.userStory !== 'string') {
      throw new BadRequestException(
        `Template ${templateItem._id.toString()} is malformed — its "components.userStory" must be a template string.`,
      );
    }
    return components;
  }
}
