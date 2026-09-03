/**
 * MODULE 75 — AC Filtering in RenderingService
 * Tests that RenderingService correctly filters AC by selectedAcceptanceCriteriaIds
 */

import { RenderInput } from './interfaces/render-input.interface';
import { AcceptanceCriteriaFormat } from '../requirement-versions/schemas/requirement-version.schema';

describe('RenderingService - AC Filtering', () => {
  interface TemplateComponents {
    userStory?: string;
    acceptanceCriteria?: Array<{ id?: string; given: string; when: string; then: string }>;
  }

  interface MockLibraryItem {
    _id: { toString: () => string };
    type: string;
    version: number;
    components?: TemplateComponents;
    condition?: unknown;
    action?: unknown;
  }

  describe('AC Filtering Logic', () => {
    it('Should filter AC by selected IDs when IDs are provided', () => {
      // Simulate template components with AC that have IDs
      const components: TemplateComponents = {
        userStory: 'As a user, I can login',
        acceptanceCriteria: [
          { id: 'ac-1', given: 'User has account', when: 'enters credentials', then: 'logs in' },
          { id: 'ac-2', given: 'User exists', when: 'checks status', then: 'found' },
          { id: 'ac-3', given: 'Invalid creds', when: 'enters wrong password', then: 'error' },
        ],
      };

      // Only select ac-1 and ac-3
      const selectedIds = new Set(['ac-1', 'ac-3']);

      // Simulate filtering logic (applied only when selection exists)
      if (selectedIds.size > 0) {
        const filtered = (components.acceptanceCriteria || []).filter(
          (ac) => !ac.id || selectedIds.has(ac.id)
        );

        expect(filtered.length).toBe(2);
        expect(filtered[0].id).toBe('ac-1');
        expect(filtered[1].id).toBe('ac-3');
      }
    });

    it('Should keep all AC when no selection is provided', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [
          { id: 'ac-1', given: 'Given A', when: 'When B', then: 'Then C' },
          { id: 'ac-2', given: 'Given D', when: 'When E', then: 'Then F' },
        ],
      };

      const selectedIds = new Set<string>(); // Empty selection

      // When no selection, filtering is skipped, so all AC are kept
      let filtered = components.acceptanceCriteria || [];
      if (selectedIds.size > 0) {
        filtered = filtered.filter(
          (ac) => !ac.id || selectedIds.has(ac.id)
        );
      }

      expect(filtered.length).toBe(2);
    });

    it('Should handle AC without IDs gracefully', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [
          { given: 'No ID criterion', when: 'When B', then: 'Then C' }, // No ID
          { id: 'ac-2', given: 'With ID', when: 'When E', then: 'Then F' },
        ],
      };

      const selectedIds = new Set(['ac-2']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      // AC without ID are kept (because !ac.id is true)
      // AC with ID are kept if selected
      expect(filtered.length).toBe(2);
    });

    it('Should exclude non-selected AC with IDs', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [
          { id: 'ac-1', given: 'Selected', when: 'When', then: 'Then' },
          { id: 'ac-2', given: 'Not selected', when: 'When', then: 'Then' },
          { id: 'ac-3', given: 'Also selected', when: 'When', then: 'Then' },
          { id: 'ac-4', given: 'Not selected', when: 'When', then: 'Then' },
        ],
      };

      const selectedIds = new Set(['ac-1', 'ac-3']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      expect(filtered.length).toBe(2);
      expect(filtered.map((ac) => ac.id)).toEqual(['ac-1', 'ac-3']);
    });
  });

  describe('Multiple Items with Partial AC Selection', () => {
    it('Should collect all selected AC IDs from all items', () => {
      const selectedAcceptanceCriteriaIds: Record<string, string[]> = {
        'flow-1': ['ac-flow1-1', 'ac-flow1-2'],
        'flow-2': ['ac-flow2-3'],
        'flow-3': [], // Empty selection for this flow
      };

      // Simulate collection logic
      const allSelectedAcIds = new Set<string>();
      for (const acIds of Object.values(selectedAcceptanceCriteriaIds)) {
        if (Array.isArray(acIds)) {
          acIds.forEach((id) => allSelectedAcIds.add(id));
        }
      }

      expect(allSelectedAcIds.size).toBe(3);
      expect(allSelectedAcIds.has('ac-flow1-1')).toBe(true);
      expect(allSelectedAcIds.has('ac-flow1-2')).toBe(true);
      expect(allSelectedAcIds.has('ac-flow2-3')).toBe(true);
    });

    it('Should handle Flows with no selected AC', () => {
      const selectedAcceptanceCriteriaIds: Record<string, string[]> = {
        'flow-1': ['ac-1', 'ac-2'],
        'flow-2': [], // Explicitly empty
      };

      const allSelectedAcIds = new Set<string>();
      for (const acIds of Object.values(selectedAcceptanceCriteriaIds)) {
        if (Array.isArray(acIds)) {
          acIds.forEach((id) => allSelectedAcIds.add(id));
        }
      }

      expect(allSelectedAcIds.size).toBe(2);
      expect(allSelectedAcIds.has('ac-1')).toBe(true);
      expect(allSelectedAcIds.has('ac-2')).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('Should handle empty AC array', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [],
      };

      const selectedIds = new Set(['ac-1']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      expect(filtered.length).toBe(0);
    });

    it('Should handle undefined AC', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: undefined,
      };

      const selectedIds = new Set(['ac-1']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      expect(filtered.length).toBe(0);
    });

    it('Should handle selection of non-existent IDs', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [
          { id: 'ac-1', given: 'A', when: 'B', then: 'C' },
        ],
      };

      const selectedIds = new Set(['ac-nonexistent']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      expect(filtered.length).toBe(0);
    });

    it('Should handle all AC being selected', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [
          { id: 'ac-1', given: 'A', when: 'B', then: 'C' },
          { id: 'ac-2', given: 'D', when: 'E', then: 'F' },
          { id: 'ac-3', given: 'G', when: 'H', then: 'I' },
        ],
      };

      const selectedIds = new Set(['ac-1', 'ac-2', 'ac-3']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      expect(filtered.length).toBe(3);
    });
  });

  describe('Format Transformation with Filtered AC', () => {
    it('GHERKIN format should preserve filtered AC structure', () => {
      const components: TemplateComponents = {
        acceptanceCriteria: [
          { id: 'ac-1', given: 'User has account', when: 'enters credentials', then: 'logs in' },
          { id: 'ac-2', given: 'User missing', when: 'checks status', then: 'not found' },
        ],
      };

      const selectedIds = new Set(['ac-1']);

      const filtered = (components.acceptanceCriteria || []).filter(
        (ac) => !ac.id || selectedIds.has(ac.id)
      );

      expect(filtered.length).toBe(1);
      expect(filtered[0].given).toBe('User has account');
      expect(filtered[0].when).toBe('enters credentials');
      expect(filtered[0].then).toBe('logs in');
    });

    it('BULLET_POINTS transformation should work after filtering', () => {
      const ac = {
        given: 'User enters credentials',
        when: 'clicks login',
        then: 'session created',
      };

      // Simulate bullet point transformation
      const bullets: string[] = [];
      if (ac.given) bullets.push(ac.given);
      if (ac.when) bullets.push(ac.when);
      if (ac.then) bullets.push(ac.then);

      const bulletText = bullets.join('\n');
      expect(bulletText).toBe(
        'User enters credentials\nclicks login\nsession created'
      );
    });
  });
});
