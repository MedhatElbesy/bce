import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useBuilderPreview } from './useBuilderPreview';
import type { LibraryItemResponse } from '@/types/library-items';
import * as requirementBuilderApi from '@/api/requirement-builder';

vi.mock('@/api/requirement-builder');

describe('useBuilderPreview', () => {
  const mockSelectedItem: LibraryItemResponse = {
    id: 'item-1',
    libraryId: 'lib-1',
    type: 'Feature',
    name: 'Test Feature',
    version: 1,
    status: 'active',
    displayOrder: 0,
    createdBy: 'user-1',
    updatedBy: 'user-1',
    content: {
      actor: 'User',
      goal: 'test',
      benefit: 'verify',
    },
  };

  const mockTemplate: LibraryItemResponse = {
    id: 'template-1',
    libraryId: 'lib-1',
    type: 'Template',
    name: 'Default Template',
    version: 1,
    status: 'active',
    displayOrder: 0,
    createdBy: 'user-1',
    updatedBy: 'user-1',
    components: {
      userStory: 'As a {{actor}}, I want to {{goal}}, so that I can {{benefit}}',
      acceptanceCriteria: [
        {
          given: 'precondition',
          when: 'action',
          then: 'result',
        },
      ],
    },
  };

  const mockGenerationRule: LibraryItemResponse = {
    id: 'rule-1',
    libraryId: 'lib-1',
    type: 'GenerationRule',
    name: 'Default Rule',
    version: 1,
    status: 'active',
    displayOrder: 0,
    createdBy: 'user-1',
    updatedBy: 'user-1',
    condition: { type: 'item_selected', itemId: 'item-1' },
    action: { type: 'set_variables', variables: {} },
  };

  it('returns null preview when disabled', () => {
    const { result } = renderHook(() =>
      useBuilderPreview(
        [mockSelectedItem],
        mockTemplate,
        mockGenerationRule,
        'Test Requirement',
        'GHERKIN',
        false,
      ),
    );

    expect(result.current.preview).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('renders preview without calling API', () => {
    const { result } = renderHook(() =>
      useBuilderPreview(
        [mockSelectedItem],
        mockTemplate,
        mockGenerationRule,
        'Test Requirement',
        'GHERKIN',
        true,
      ),
    );

    expect(result.current.preview).not.toBeNull();
    expect(result.current.preview?.userStoryTitle).toBe('Test Requirement');
    expect(result.current.preview?.userStoryDescription).toContain('User');

    // Verify no API calls were made
    expect(requirementBuilderApi.requirementBuilderApi.preview).not.toHaveBeenCalled();
  });

  it('applies BULLET_POINTS format without API calls', () => {
    const { result } = renderHook(() =>
      useBuilderPreview(
        [mockSelectedItem],
        mockTemplate,
        mockGenerationRule,
        'Test Requirement',
        'BULLET_POINTS',
        true,
      ),
    );

    expect(result.current.preview).not.toBeNull();
    const ac = result.current.preview?.acceptanceCriteria[0];
    expect(ac?.given).toContain('precondition');
    expect(ac?.when).toBe('');

    // No API calls made
    expect(requirementBuilderApi.requirementBuilderApi.preview).not.toHaveBeenCalled();
  });

  it('returns null when template is missing', () => {
    const { result } = renderHook(() =>
      useBuilderPreview(
        [mockSelectedItem],
        null,
        mockGenerationRule,
        'Test Requirement',
        'GHERKIN',
        true,
      ),
    );

    expect(result.current.preview).toBeNull();
  });

  it('returns null when generation rule is missing', () => {
    const { result } = renderHook(() =>
      useBuilderPreview(
        [mockSelectedItem],
        mockTemplate,
        null,
        'Test Requirement',
        'GHERKIN',
        true,
      ),
    );

    expect(result.current.preview).toBeNull();
  });

  it('returns null when no items are selected', () => {
    const { result } = renderHook(() =>
      useBuilderPreview(
        [],
        mockTemplate,
        mockGenerationRule,
        'Test Requirement',
        'GHERKIN',
        true,
      ),
    );

    expect(result.current.preview).toBeNull();
  });
});
