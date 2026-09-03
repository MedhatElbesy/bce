export type GenerationCondition =
  | { type: 'item_selected'; itemId: string }
  | { type: 'item_not_selected'; itemId: string }
  | { type: 'value_equals'; key: string; value: unknown }
  | { type: 'value_not_equals'; key: string; value: unknown }
  | { type: 'and'; conditions: GenerationCondition[] }
  | { type: 'or'; conditions: GenerationCondition[] };

export interface AcceptanceCriterionText {
  given: string;
  when: string;
  then: string;
}

export type GenerationAction =
  | { type: 'set_variables'; variables: Record<string, unknown> }
  | { type: 'add_acceptance_criteria'; criteria: AcceptanceCriterionText[] };

export class GenerationRuleEngine {
  static evaluateCondition(
    condition: GenerationCondition,
    selectedItemIds: ReadonlySet<string>,
    context: Readonly<Record<string, unknown>>,
  ): boolean {
    switch (condition.type) {
      case 'item_selected':
        return selectedItemIds.has(condition.itemId);
      case 'item_not_selected':
        return !selectedItemIds.has(condition.itemId);
      case 'value_equals':
        return context[condition.key] === condition.value;
      case 'value_not_equals':
        return context[condition.key] !== condition.value;
      case 'and':
        return condition.conditions.every((sub) =>
          this.evaluateCondition(sub, selectedItemIds, context),
        );
      case 'or':
        return condition.conditions.some((sub) =>
          this.evaluateCondition(sub, selectedItemIds, context),
        );
      default:
        throw new Error(
          `Unsupported GenerationRule condition type "${(condition as { type?: string }).type}".`,
        );
    }
  }

  static applyAction(
    action: GenerationAction,
    context: Record<string, unknown>,
    extraCriteria: AcceptanceCriterionText[],
  ): void {
    switch (action.type) {
      case 'set_variables':
        Object.assign(context, action.variables);
        return;
      case 'add_acceptance_criteria':
        extraCriteria.push(...action.criteria);
        return;
      default:
        throw new Error(
          `Unsupported GenerationRule action type "${(action as { type?: string }).type}".`,
        );
    }
  }
}
