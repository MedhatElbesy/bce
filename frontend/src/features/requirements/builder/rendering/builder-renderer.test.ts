import { describe, it, expect } from 'vitest';
import { BuilderRenderer } from './builder-renderer';
import type { RenderInput } from './types';

describe('BuilderRenderer', () => {
  it('returns empty preview when template or generation rule is missing', () => {
    const input: RenderInput = {
      requirementTitle: 'Test',
      selectionsSnapshot: [],
      templateItem: null,
      generationRuleItem: null,
    };

    const result = BuilderRenderer.render(input);

    expect(result.renderedOutput.userStoryTitle).toBe('Test');
    expect(result.renderedOutput.userStoryDescription).toBe('');
    expect(result.renderedOutput.acceptanceCriteria).toEqual([]);
  });

  it('renders with template substitution', () => {
    const input: RenderInput = {
      requirementTitle: 'Login Feature',
      selectionsSnapshot: [
        {
          libraryItemId: 'item-1',
          type: 'Feature',
          version: 1,
          name: 'User Login',
          content: {
            actor: 'User',
            goal: 'access account',
            benefit: 'use the system',
          },
        },
      ],
      templateItem: {
        id: 'template-1',
        components: {
          userStory: 'As a {{actor}}, I want to {{goal}}, so that I can {{benefit}}',
          acceptanceCriteria: [
            {
              given: 'User is on login page',
              when: 'enters credentials',
              then: 'sees dashboard',
            },
          ],
        },
      },
      generationRuleItem: {
        condition: { type: 'item_selected', itemId: 'item-1' },
        action: { type: 'set_variables', variables: {} },
      },
    };

    const result = BuilderRenderer.render(input);

    expect(result.renderedOutput.userStoryTitle).toBe('Login Feature');
    expect(result.renderedOutput.userStoryDescription).toContain('User');
    expect(result.renderedOutput.userStoryDescription).toContain('access account');
    expect(result.renderedOutput.acceptanceCriteria.length).toBeGreaterThan(0);
  });

  it('transforms acceptance criteria to bullet points format', () => {
    const input: RenderInput = {
      requirementTitle: 'Test',
      selectionsSnapshot: [],
      templateItem: {
        id: 'template-1',
        components: {
          userStory: 'Test story',
          acceptanceCriteria: [
            {
              given: 'precondition',
              when: 'action',
              then: 'result',
            },
          ],
        },
      },
      generationRuleItem: {},
      acceptanceCriteriaFormat: 'BULLET_POINTS',
    };

    const result = BuilderRenderer.render(input);

    const ac = result.renderedOutput.acceptanceCriteria[0];
    expect(ac.given).toContain('precondition');
    expect(ac.when).toBe('');
    expect(ac.then).toBe('');
  });
});
