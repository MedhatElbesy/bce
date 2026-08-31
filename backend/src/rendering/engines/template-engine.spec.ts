import {
  TemplateEngine,
  UnresolvedTemplateVariableError,
} from './template-engine';

describe('TemplateEngine', () => {
  let engine: TemplateEngine;

  beforeEach(() => {
    engine = new TemplateEngine();
  });

  it('renders a basic User Story with a single variable', () => {
    expect(engine.render('I want to {{action}}.', { action: 'log in' })).toBe(
      'I want to log in.',
    );
  });

  it('substitutes multiple distinct variables', () => {
    const result = engine.render(
      'As a {{actor}}, I want to {{action}}, so that {{goal}}.',
      {
        actor: 'customer',
        action: 'log in',
        goal: 'access my account',
      },
    );
    expect(result).toBe(
      'As a customer, I want to log in, so that access my account.',
    );
  });

  it('throws UnresolvedTemplateVariableError for a missing variable, never emitting "undefined"', () => {
    expect(() => engine.render('I want to {{action}}.', {})).toThrow(
      UnresolvedTemplateVariableError,
    );
  });

  it('treats null the same as missing — never emits the literal string "null"', () => {
    expect(() => engine.render('{{action}}', { action: null })).toThrow(
      UnresolvedTemplateVariableError,
    );
  });

  it('is deterministic — identical template and context always produce identical output', () => {
    const template = 'As a {{actor}}, I want to {{action}}, so that {{goal}}.';
    const context = {
      actor: 'BA',
      action: 'select a Feature',
      goal: 'build a Requirement',
    };
    expect(engine.render(template, context)).toBe(
      engine.render(template, context),
    );
  });

  it('leaves text with no placeholders untouched', () => {
    expect(engine.render('No variables here.', {})).toBe('No variables here.');
  });

  it('substitutes the same variable used more than once', () => {
    expect(engine.render('{{x}} and {{x}}', { x: 'A' })).toBe('A and A');
  });
});
