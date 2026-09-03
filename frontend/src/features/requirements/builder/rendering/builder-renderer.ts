import { TemplateEngine } from './template-engine';
import { GenerationRuleEngine, type AcceptanceCriterionText, type GenerationCondition, type GenerationAction } from './generation-rule-engine';
import type { RenderInput, RenderResult, TemplateComponents } from './types';

export class BuilderRenderer {
  static render(input: RenderInput): RenderResult {
    if (!input.templateItem || !input.generationRuleItem) {
      return {
        renderedOutput: {
          userStoryTitle: input.requirementTitle,
          userStoryDescription: '',
          acceptanceCriteria: [],
        },
      };
    }

    const context: Record<string, unknown> = {};

    // Merge all selected item content into context
    for (const selection of input.selectionsSnapshot) {
      Object.assign(context, selection.content);
    }

    // Customization always wins over Library-provided defaults
    Object.assign(context, input.customContent);

    const selectedItemIds = new Set(
      input.selectionsSnapshot.map((s) => s.libraryItemId),
    );
    const extraCriteria: AcceptanceCriterionText[] = [];

    // Evaluate generation rule condition and apply action
    const ruleItem = input.generationRuleItem;
    if (ruleItem.condition !== undefined) {
      const passed = GenerationRuleEngine.evaluateCondition(
        ruleItem.condition as GenerationCondition,
        selectedItemIds,
        context,
      );
      if (passed && ruleItem.action !== undefined) {
        GenerationRuleEngine.applyAction(
          ruleItem.action as GenerationAction,
          context,
          extraCriteria,
        );
      }
    }

    const components = this.readTemplateComponents(input.templateItem);
    const userStoryDescription = TemplateEngine.render(
      components.userStory as string,
      context,
    );

    // Build set of all selected AC IDs from all items
    const allSelectedAcIds = new Set<string>();
    if (input.selectedAcceptanceCriteriaIds) {
      for (const acIdSet of Object.values(input.selectedAcceptanceCriteriaIds)) {
        if (acIdSet instanceof Set) {
          acIdSet.forEach(id => allSelectedAcIds.add(id));
        }
      }
    }

    let acceptanceCriteria: (AcceptanceCriterionText & { _acId?: string })[] = (
      components.acceptanceCriteria ?? []
    ).map((ac) => ({
      given: TemplateEngine.render(ac.given, context),
      when: TemplateEngine.render(ac.when, context),
      then: TemplateEngine.render(ac.then, context),
      _acId: ac.id, // Store AC ID for filtering
    }));

    // Filter AC by selected AC IDs if any are selected
    if (allSelectedAcIds.size > 0) {
      acceptanceCriteria = acceptanceCriteria.filter(
        (ac) => !ac._acId || allSelectedAcIds.has(ac._acId)
      );
    }

    acceptanceCriteria.push(...extraCriteria);

    // Format transformation: GHERKIN (default) or BULLET_POINTS
    const format = input.acceptanceCriteriaFormat ?? 'GHERKIN';
    if (format === 'BULLET_POINTS') {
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
    };
  }

  private static transformToBulletPoints(ac: AcceptanceCriterionText): AcceptanceCriterionText {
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

  private static readTemplateComponents(templateItem: any): TemplateComponents {
    const components = templateItem.components as TemplateComponents | undefined;
    if (!components || typeof components.userStory !== 'string') {
      throw new Error(
        `Template ${templateItem.id} is malformed — its "components.userStory" must be a template string.`,
      );
    }
    return components;
  }
}
