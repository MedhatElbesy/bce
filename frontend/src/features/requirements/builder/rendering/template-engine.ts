const PLACEHOLDER_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export class UnresolvedTemplateVariableError extends Error {
  constructor(variableName: string) {
    super(`Template variable "${variableName}" could not be resolved.`);
    this.name = 'UnresolvedTemplateVariableError';
  }
}

export class TemplateEngine {
  static render(template: string, context: Record<string, unknown>): string {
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
