import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  requirementBuilderApi,
  type BuildRequirementVersionPayload,
} from '@/api/requirement-builder';
import type { RequirementVersionResponse } from '@/types/requirements';

const keys = {
  context: (projectId: string, requirementId: string) =>
    ['builder', 'context', projectId, requirementId] as const,
  versions: (projectId: string, requirementId: string) =>
    ['requirements', 'project', projectId, requirementId, 'versions'] as const,
};

export function useBuilderContextQuery(projectId: string, requirementId: string) {
  return useQuery({
    queryKey: keys.context(projectId, requirementId),
    queryFn: () => requirementBuilderApi.getContext(projectId, requirementId),
  });
}

export function useSaveBuilderSelectionsMutation(projectId: string, requirementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BuildRequirementVersionPayload) =>
      requirementBuilderApi.saveSelections(projectId, requirementId, payload),
    onSuccess: (_version: RequirementVersionResponse) => {
      void queryClient.invalidateQueries({ queryKey: keys.versions(projectId, requirementId) });
    },
  });
}
