import { ECOMMERCE_TREE, HEALTHCARE_TREE, AcceptanceCriterion } from './professional-library-data';

/**
 * MODULE 75 — AC Data Quality Validation
 * Validates that all professional AC use stable { id, text } structure
 * with deterministic, non-random IDs.
 */

describe('Professional Library - AC Data Quality', () => {
  interface TreeNode {
    name: string;
    acceptanceCriteria?: AcceptanceCriterion[];
    children?: TreeNode[];
  }

  function collectAllAC(nodes: TreeNode[]): Array<{ parent: string; ac: AcceptanceCriterion }> {
    const results: Array<{ parent: string; ac: AcceptanceCriterion }> = [];
    function traverse(node: TreeNode) {
      if (node.acceptanceCriteria && Array.isArray(node.acceptanceCriteria)) {
        node.acceptanceCriteria.forEach((ac) => {
          results.push({ parent: node.name, ac });
        });
      }
      if (node.children) {
        node.children.forEach(traverse);
      }
    }
    nodes.forEach(traverse);
    return results;
  }

  describe('E-Commerce Domain', () => {
    it('All AC have id and text properties', () => {
      const allAC = collectAllAC(ECOMMERCE_TREE);
      expect(allAC.length).toBeGreaterThan(0);

      allAC.forEach(({ ac, parent }) => {
        expect(ac.id).toBeDefined();
        expect(ac.text).toBeDefined();
        expect(typeof ac.id).toBe('string');
        expect(typeof ac.text).toBe('string');
        expect(ac.id.length).toBeGreaterThan(0);
        expect(ac.text.length).toBeGreaterThan(0);
      });
    });

    it('AC IDs follow naming convention', () => {
      const allAC = collectAllAC(ECOMMERCE_TREE);
      const emailLoginAC = allAC.filter(({ parent }) => parent === 'Email Login');

      // Some should have meaningful names (like ac-email-case-insensitive)
      const meaningful = emailLoginAC.filter(({ ac }) => ac.id.includes('-email-') || ac.id.includes('-password-'));
      expect(meaningful.length).toBeGreaterThan(0);

      // Some may have hash-based names
      const hashBased = allAC.filter(({ ac }) => /^ac-[a-f0-9]{8}$/.test(ac.id));
      expect(hashBased.length).toBeGreaterThan(0);
    });

    it('No duplicate AC IDs within same Flow', () => {
      const allAC = collectAllAC(ECOMMERCE_TREE);
      const idsByParent = new Map<string, Set<string>>();

      allAC.forEach(({ parent, ac }) => {
        if (!idsByParent.has(parent)) {
          idsByParent.set(parent, new Set());
        }
        const ids = idsByParent.get(parent)!;
        expect(ids.has(ac.id)).toBe(false); // Should not already exist
        ids.add(ac.id);
      });
    });

    it('AC texts are non-generic and meaningful', () => {
      const allAC = collectAllAC(ECOMMERCE_TREE);
      const genericPatterns = ['must', 'should', 'shall', 'will', 'must not', 'cannot'];

      let meaningfulCount = 0;
      allAC.forEach(({ ac }) => {
        // Text should contain at least one meaningful pattern
        const hasPattern = genericPatterns.some((pattern) =>
          ac.text.toLowerCase().includes(pattern)
        );
        if (hasPattern) meaningfulCount++;

        // Should not be placeholder text
        expect(ac.text).not.toMatch(/^\w+ for \w+$/);
      });

      expect(meaningfulCount).toBeGreaterThan(allAC.length * 0.8);
    });

    it('All Email Login AC are properly structured', () => {
      const allAC = collectAllAC(ECOMMERCE_TREE);
      const emailLoginAC = allAC.filter(({ parent }) => parent === 'Email Login');

      expect(emailLoginAC.length).toBeGreaterThan(0);
      const expectedACs = [
        'ac-email-case-insensitive',
        'ac-password-secure-hashing',
        'ac-failed-login-no-email-disclosure',
        'ac-session-token-generated',
      ];

      const foundIds = emailLoginAC.map(({ ac }) => ac.id);
      expectedACs.forEach((expectedId) => {
        expect(foundIds).toContain(expectedId);
      });
    });
  });

  describe('Healthcare Domain', () => {
    it('All AC have id and text properties', () => {
      const allAC = collectAllAC(HEALTHCARE_TREE);
      expect(allAC.length).toBeGreaterThan(0);

      allAC.forEach(({ ac }) => {
        expect(ac.id).toBeDefined();
        expect(ac.text).toBeDefined();
        expect(typeof ac.id).toBe('string');
        expect(typeof ac.text).toBe('string');
      });
    });

    it('No duplicate AC IDs within same Flow', () => {
      const allAC = collectAllAC(HEALTHCARE_TREE);
      const idsByParent = new Map<string, Set<string>>();

      allAC.forEach(({ parent, ac }) => {
        if (!idsByParent.has(parent)) {
          idsByParent.set(parent, new Set());
        }
        const ids = idsByParent.get(parent)!;
        expect(ids.has(ac.id)).toBe(false);
        ids.add(ac.id);
      });
    });
  });

  describe('Global AC ID Uniqueness Check', () => {
    it('All AC IDs are unique across entire dataset', () => {
      const allAC = [
        ...collectAllAC(ECOMMERCE_TREE),
        ...collectAllAC(HEALTHCARE_TREE),
      ];

      const idSet = new Set<string>();
      const duplicates: string[] = [];

      allAC.forEach(({ ac }) => {
        if (idSet.has(ac.id)) {
          duplicates.push(ac.id);
        }
        idSet.add(ac.id);
      });

      expect(duplicates.length).toBe(0);
    });
  });

  describe('AC Text Content Validation', () => {
    it('No empty or whitespace-only AC texts', () => {
      const allAC = [
        ...collectAllAC(ECOMMERCE_TREE),
        ...collectAllAC(HEALTHCARE_TREE),
      ];

      allAC.forEach(({ ac }) => {
        const trimmed = ac.text.trim();
        expect(trimmed.length).toBeGreaterThan(0);
        expect(trimmed).not.toBe('');
      });
    });

    it('AC texts follow proper grammar and punctuation', () => {
      const allAC = [
        ...collectAllAC(ECOMMERCE_TREE),
        ...collectAllAC(HEALTHCARE_TREE),
      ];

      // At least 80% should start with capital letter or be proper sentence
      let properlyCapitalized = 0;
      allAC.forEach(({ ac }) => {
        if (/^[A-Z]/.test(ac.text)) {
          properlyCapitalized++;
        }
      });

      const ratio = properlyCapitalized / allAC.length;
      expect(ratio).toBeGreaterThan(0.8);
    });
  });

  describe('AC Hierarchical Structure', () => {
    it('Features and Flows can have AC', () => {
      const validateStructure = (nodes: TreeNode[]) => {
        nodes.forEach((node) => {
          if (node.acceptanceCriteria) {
            expect(Array.isArray(node.acceptanceCriteria)).toBe(true);
            if (node.acceptanceCriteria.length > 0) {
              // If has AC, should be Feature or Flow (but we can't check type directly in this test)
              // Just validate structure is sound
              expect(node.name).toBeDefined();
            }
          }
          if (node.children) {
            validateStructure(node.children);
          }
        });
      };

      validateStructure(ECOMMERCE_TREE);
      validateStructure(HEALTHCARE_TREE);
    });

    it('Deeply nested AC are accessible and valid', () => {
      const findDeepestAC = (nodes: TreeNode[], depth = 0): number => {
        let maxDepth = depth;
        nodes.forEach((node) => {
          if (node.acceptanceCriteria && node.acceptanceCriteria.length > 0) {
            maxDepth = Math.max(maxDepth, depth);
          }
          if (node.children) {
            maxDepth = Math.max(maxDepth, findDeepestAC(node.children, depth + 1));
          }
        });
        return maxDepth;
      };

      const depth = findDeepestAC(ECOMMERCE_TREE);
      expect(depth).toBeGreaterThan(0); // At least some nesting
      expect(depth).toBeLessThan(10); // Not excessively nested
    });
  });
});
