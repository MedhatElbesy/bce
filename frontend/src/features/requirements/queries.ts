import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  requirementsApi,
  type CreateRequirementPayload,
  type UpdateRequirementPayload,
} from '@/api/requirements';

// Unlike /projects (a flat, unscoped list — see features/projects/queries.ts),
// GET /projects/:projectId/requirements is genuinely server-scoped to
// :projectId (requirements.service.ts listForProject/findRequirementInProject),
// so the query key itself provides workspace isolation here — no separate
// client-side filter is needed.
const keys = {
  list: (projectId: string) => ['requirements', 'project', projectId] as const,
  detail: (projectId: string, requirementId: string) =>
    ['requirements', 'project', projectId, requirementId] as const,
  versions: (projectId: string, requirementId: string) =>
    ['requirements', 'project', projectId, requirementId, 'versions'] as const,
};

export function useRequirementsQuery(projectId: string) {
  return useQuery({
    queryKey: keys.list(projectId),
    queryFn: () => requirementsApi.list(projectId),
  });
}

export function useRequirementQuery(projectId: string, requirementId: string) {
  return useQuery({
    queryKey: keys.detail(projectId, requirementId),
    queryFn: () => requirementsApi.get(projectId, requirementId),
  });
}

export function useCreateRequirementMutation(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRequirementPayload) => requirementsApi.create(projectId, payload),
    onSuccess: (created) => {
      queryClient.setQueryData(keys.detail(projectId, created.id), created);
      void queryClient.invalidateQueries({ queryKey: keys.list(projectId) });
    },
  });
}

export function useUpdateRequirementMutation(projectId: string, requirementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateRequirementPayload) => requirementsApi.update(projectId, requirementId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(keys.detail(projectId, requirementId), updated);
      void queryClient.invalidateQueries({ queryKey: keys.list(projectId) });
    },
  });
}

export function useArchiveRequirementMutation(projectId: string, requirementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requirementsApi.archive(projectId, requirementId),
    onSuccess: (updated) => {
      queryClient.setQueryData(keys.detail(projectId, requirementId), updated);
      void queryClient.invalidateQueries({ queryKey: keys.list(projectId) });
    },
  });
}

export function useRequirementVersionsQuery(projectId: string, requirementId: string) {
  return useQuery({
    queryKey: keys.versions(projectId, requirementId),
    queryFn: () => requirementsApi.listVersions(projectId, requirementId),
  });
}

export function useRestoreVersionMutation(projectId: string, requirementId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (versionNumber: number) => requirementsApi.restoreVersion(projectId, requirementId, versionNumber),
    onSuccess: () => {
      // restoreVersion() only ever advances Requirement.currentVersionId
      // server-side (requirements.service.ts:139-170) — it never touches
      // status — so both the Requirement detail (for currentVersionId) and
      // the version list (for the newly-created version) are invalidated,
      // and nothing else.
      void queryClient.invalidateQueries({ queryKey: keys.detail(projectId, requirementId) });
      void queryClient.invalidateQueries({ queryKey: keys.versions(projectId, requirementId) });
    },
  });
}
