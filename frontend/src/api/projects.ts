import { apiClient } from './client';
import type { OwnerType, ProjectResponse } from '@/types/projects';

export interface ProjectBrief {
  businessProblem?: string;
  objective?: string;
  targetUsers?: string;
  businessContext?: string;
  highLevelScope?: string;
  outOfScope?: string;
  domain?: string;
  additionalNotes?: string;
}

// Mirrors backend/src/projects/dto/create-project.dto.ts field-for-field.
// companyId is never sent — the backend always derives it server-side from
// businessId (projects.service.ts create()); a Personal Project omits
// businessId entirely.
export type CreateProjectPayload = ProjectBrief & {
  ownerType: OwnerType;
  businessId?: string;
  name: string;
};

// Mirrors backend/src/projects/dto/update-project.dto.ts — deliberately
// excludes ownerType/ownerUserId/companyId/businessId (immutable after
// creation; the DTO's own whitelist would reject them).
export type UpdateProjectPayload = ProjectBrief & { name?: string };

// backend/src/projects/projects.controller.ts — exact paths, no /api/v1 prefix.
// GET /projects (findMine) returns one flat list spanning every workspace
// the caller has access to (Personal + every Company they admin + every
// Business they're a member of) — there is no server-side companyId/
// businessId filter param. The frontend filters this single list per
// workspace itself (see features/projects/scope.ts); this module does not
// add a query-string filter the backend doesn't support.
export const projectsApi = {
  list: () => apiClient.get<ProjectResponse[]>('/projects'),

  create: (payload: CreateProjectPayload) => apiClient.post<ProjectResponse>('/projects', payload),

  get: (projectId: string) => apiClient.get<ProjectResponse>(`/projects/${projectId}`),

  update: (projectId: string, payload: UpdateProjectPayload) =>
    apiClient.patch<ProjectResponse>(`/projects/${projectId}`, payload),

  archive: (projectId: string) => apiClient.post<ProjectResponse>(`/projects/${projectId}/archive`),
};
