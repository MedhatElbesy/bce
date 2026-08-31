import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectsApi, type CreateProjectPayload, type UpdateProjectPayload } from '@/api/projects';

// One shared "mine" list (the backend has no other list endpoint — see
// api/projects.ts), plus a per-project detail key. Workspace isolation is
// enforced by features/projects/scope.ts's filter, not by this key
// structure — there is nothing to scope the list query by, since the
// backend itself does not scope it.
const keys = {
  mine: ['projects', 'mine'] as const,
  detail: (projectId: string) => ['projects', projectId] as const,
};

export function useMyProjectsQuery() {
  return useQuery({
    queryKey: keys.mine,
    queryFn: () => projectsApi.list(),
  });
}

export function useProjectQuery(projectId: string) {
  return useQuery({
    queryKey: keys.detail(projectId),
    queryFn: () => projectsApi.get(projectId),
  });
}

export function useCreateProjectMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProjectPayload) => projectsApi.create(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(keys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: keys.mine });
    },
  });
}

export function useUpdateProjectMutation(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateProjectPayload) => projectsApi.update(projectId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(keys.detail(projectId), updated);
      void queryClient.invalidateQueries({ queryKey: keys.mine });
    },
  });
}

export function useArchiveProjectMutation(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => projectsApi.archive(projectId),
    onSuccess: (updated) => {
      queryClient.setQueryData(keys.detail(projectId), updated);
      void queryClient.invalidateQueries({ queryKey: keys.mine });
    },
  });
}
