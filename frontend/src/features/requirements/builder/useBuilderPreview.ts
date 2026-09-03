import { useMemo } from 'react';
import type { LibraryItemResponse } from '@/types/library-items';
import type { RenderedOutput, AcceptanceCriteriaFormat } from '@/types/requirements';
import { BuilderRenderer } from './rendering/builder-renderer';
import type { RenderSelectionInput } from './rendering/types';

interface UseBuilderPreviewReturn {
  preview: RenderedOutput | null;
  isLoading: boolean;
  error: string | null;
}

export function useBuilderPreview(
  selectedItems: LibraryItemResponse[],
  selectedTemplate: LibraryItemResponse | null,
  selectedGenerationRule: LibraryItemResponse | null,
  requirementTitle: string,
  acceptanceCriteriaFormat: AcceptanceCriteriaFormat = 'GHERKIN',
  enabled: boolean = true,
  selectedAcceptanceCriteriaIds: Record<string, Set<string>> = {},
): UseBuilderPreviewReturn {
  const preview = useMemo(() => {
    if (!enabled || !selectedTemplate || !selectedGenerationRule || selectedItems.length === 0) {
      return null;
    }

    try {
      const selectionsSnapshot: RenderSelectionInput[] = selectedItems.map((item) => ({
        libraryItemId: item.id,
        type: item.type,
        version: item.version || 1,
        name: item.name,
        content: (item as any).content,
      }));

      const result = BuilderRenderer.render({
        requirementTitle,
        selectionsSnapshot,
        templateItem: selectedTemplate as any,
        generationRuleItem: selectedGenerationRule as any,
        acceptanceCriteriaFormat,
        selectedAcceptanceCriteriaIds,
      });

      return result.renderedOutput;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown rendering error';
      console.error('[BuilderPreview] Rendering failed:', errorMsg);
      return null;
    }
  }, [selectedItems, selectedTemplate, selectedGenerationRule, requirementTitle, acceptanceCriteriaFormat, enabled, selectedAcceptanceCriteriaIds]);

  const error = preview === null && enabled && selectedTemplate && selectedGenerationRule && selectedItems.length > 0 ? 'Rendering error' : null;

  return {
    preview,
    isLoading: false,
    error,
  };
}
