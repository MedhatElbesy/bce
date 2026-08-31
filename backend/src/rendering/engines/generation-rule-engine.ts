import { BadRequestException, Injectable } from '@nestjs/common';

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

/**
 * Deterministic condition/action evaluation for a single GenerationRule
 * (Module 38 §requirementversions: `generationSnapshot` is one object, not
 * an array — see the Module 46 doc, "Reported Schema Mismatch", for why
 * this engine deliberately does not implement `module_25`'s multi-rule
 * priority-ordering/conflict-detection system: there is nowhere in the
 * frozen schema to persist more than one rule per version, so those
 * concepts have no meaningful target here).
 *
 * Condition types are `module_25` §25.21's set, minus `parent_selected`/
 * `child_selected` — `SelectedItemSnapshot` (Module 38) carries no
 * `parentId`, so tree-position conditions cannot be evaluated from the
 * stored snapshot at all. A reported schema-shape gap, not silently
 * faked. `and`/`or` (§25.23) are supported, genuinely recursively — no
 * depth cap is enforced, since `module_25`'s "Condition Depth = 3" is
 * itself explicitly marked "Proposed maximum", not a confirmed
 * architecture decision.
 *
 * Action types are a minimal subset of `module_25`'s named MVP action
 * categories ("Generate / Show / Hide / Require / Set Value") — only the
 * two that are actually representable given the single-rule,
 * two-component (`userStory`, `acceptanceCriteria`) shape `RenderedOutput`
 * (Module 38) actually has.
 */
@Injectable()
export class GenerationRuleEngine {
  evaluateCondition(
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
        throw new BadRequestException(
          `Unsupported GenerationRule condition type "${(condition as { type?: string }).type}".`,
        );
    }
  }

  /** Mutates `context` in place (set_variables) and appends to `extraCriteria` (add_acceptance_criteria) — both deterministic, no side effects beyond the caller's own local state. */
  applyAction(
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
        throw new BadRequestException(
          `Unsupported GenerationRule action type "${(action as { type?: string }).type}".`,
        );
    }
  }
}
