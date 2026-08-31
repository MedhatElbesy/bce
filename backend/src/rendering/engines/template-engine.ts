import { BadRequestException, Injectable } from '@nestjs/common';

/**
 * Canonical placeholder syntax: `{{variable}}` (double curly). Two
 * incompatible syntaxes exist across the corpus — `{{variable}}`
 * (`Module_10_Rendering_Engine_&_User_Story_Generation.md` §10.20,
 * `module_25_library_template_engine.md` §25.13) vs. `{variable}`
 * (`module_24_requirement_engine_user_story_generation.md`,
 * `module_34_user_story_acceptance_criteria_template_engine.md`) — a
 * genuine, reported conflict, not silently picked. `{{}}` was chosen
 * because `Module_10` is the corpus document most directly on-topic for
 * this exact question (titled "Rendering Engine & User Story Generation")
 * and uses it consistently for both User Story and Acceptance Criteria
 * templates; `module_25` (the other detailed rendering-mechanics source)
 * agrees. See the Module 46 doc, "Placeholder Syntax".
 */
const PLACEHOLDER_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

/**
 * Missing-variable behavior: validation failure, not silent blank/undefined
 * output (task's own explicit instruction — "fully auditable" rules out an
 * immutable RequirementVersion ever silently containing "undefined" text).
 * Nothing in the corpus specifies this either way; this is a Module 46
 * judgment call.
 */
export class UnresolvedTemplateVariableError extends BadRequestException {
  constructor(variableName: string) {
    super(
      `Template variable "${variableName}" could not be resolved from the rendering context.`,
    );
  }
}

/**
 * Pure, deterministic placeholder substitution — no I/O, no randomness, no
 * clock. Given the same `template` and `context`, always produces the same
 * string.
 */
@Injectable()
export class TemplateEngine {
  render(template: string, context: Record<string, unknown>): string {
    return template.replace(
      PLACEHOLDER_PATTERN,
      (_match, variableName: string) => {
        const value = context[variableName];
        if (value === undefined || value === null) {
          throw new UnresolvedTemplateVariableError(variableName);
        }
        return String(value);
      },
    );
  }
}
