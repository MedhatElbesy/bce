import { BadRequestException } from '@nestjs/common';
import { GenerationRuleEngine } from './generation-rule-engine';

describe('GenerationRuleEngine', () => {
  let engine: GenerationRuleEngine;

  beforeEach(() => {
    engine = new GenerationRuleEngine();
  });

  describe('evaluateCondition', () => {
    it('item_selected is true when the id is in selectedItemIds', () => {
      expect(
        engine.evaluateCondition(
          { type: 'item_selected', itemId: 'a' },
          new Set(['a']),
          {},
        ),
      ).toBe(true);
      expect(
        engine.evaluateCondition(
          { type: 'item_selected', itemId: 'b' },
          new Set(['a']),
          {},
        ),
      ).toBe(false);
    });

    it('item_not_selected is the negation', () => {
      expect(
        engine.evaluateCondition(
          { type: 'item_not_selected', itemId: 'a' },
          new Set(['a']),
          {},
        ),
      ).toBe(false);
      expect(
        engine.evaluateCondition(
          { type: 'item_not_selected', itemId: 'b' },
          new Set(['a']),
          {},
        ),
      ).toBe(true);
    });

    it('value_equals / value_not_equals compare against the rendering context', () => {
      const ctx = { paymentMethod: 'card' };
      expect(
        engine.evaluateCondition(
          { type: 'value_equals', key: 'paymentMethod', value: 'card' },
          new Set(),
          ctx,
        ),
      ).toBe(true);
      expect(
        engine.evaluateCondition(
          { type: 'value_not_equals', key: 'paymentMethod', value: 'card' },
          new Set(),
          ctx,
        ),
      ).toBe(false);
    });

    it('and requires every sub-condition to pass', () => {
      const condition = {
        type: 'and' as const,
        conditions: [
          { type: 'item_selected' as const, itemId: 'card' },
          { type: 'item_selected' as const, itemId: '3ds' },
        ],
      };
      expect(
        engine.evaluateCondition(condition, new Set(['card', '3ds']), {}),
      ).toBe(true);
      expect(engine.evaluateCondition(condition, new Set(['card']), {})).toBe(
        false,
      );
    });

    it('or requires at least one sub-condition to pass', () => {
      const condition = {
        type: 'or' as const,
        conditions: [
          { type: 'item_selected' as const, itemId: 'visa' },
          { type: 'item_selected' as const, itemId: 'mastercard' },
        ],
      };
      expect(
        engine.evaluateCondition(condition, new Set(['mastercard']), {}),
      ).toBe(true);
      expect(engine.evaluateCondition(condition, new Set(['amex']), {})).toBe(
        false,
      );
    });

    it('rejects an unsupported condition type deterministically rather than silently passing', () => {
      expect(() =>
        engine.evaluateCondition(
          { type: 'parent_selected' } as never,
          new Set(),
          {},
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('applyAction', () => {
    it('set_variables merges into the context', () => {
      const context: Record<string, unknown> = { existing: 1 };
      engine.applyAction(
        {
          type: 'set_variables',
          variables: { authenticationMethod: 'email and password' },
        },
        context,
        [],
      );
      expect(context).toEqual({
        existing: 1,
        authenticationMethod: 'email and password',
      });
    });

    it('add_acceptance_criteria appends to the criteria list without touching the context', () => {
      const context: Record<string, unknown> = {};
      const extra: { given: string; when: string; then: string }[] = [];
      engine.applyAction(
        {
          type: 'add_acceptance_criteria',
          criteria: [{ given: 'g', when: 'w', then: 't' }],
        },
        context,
        extra,
      );
      expect(extra).toEqual([{ given: 'g', when: 'w', then: 't' }]);
      expect(context).toEqual({});
    });

    it('rejects an unsupported action type', () => {
      expect(() =>
        engine.applyAction({ type: 'execute_code' } as never, {}, []),
      ).toThrow(BadRequestException);
    });
  });
});
