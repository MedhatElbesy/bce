import { apiClient } from './client';
import type { RequirementResponse, RequirementVersionResponse } from '@/types/requirements';

// Mirrors backend/src/requirements/dto/{create-requirement.dto.ts,
// update-requirement.dto.ts} field-for-field — `title` is the only
// client-settable field on either DTO; status/projectId/companyId/
// businessId/createdBy are all server-derived and never accepted here.
export interface CreateRequirementPayload {
  title: string;
}
export interface UpdateRequirementPayload {
  title?: string;
}

// backend/src/requirements/requirements.controller.ts — exact paths, nested
// under /projects/:projectId/requirements, no /api/v1 prefix (ADR-029 still
// deferred). POST .../versions (manual createVersion) is intentionally NOT
// wrapped here: its DTO requires a fully-formed renderedOutput/
// templateSnapshot/generationSnapshot the Rendering Engine produces — it is
// the Requirement Builder's endpoint (RequirementBuilderController), not a
// form a user fills in directly, and the Builder UI itself is out of scope
// for this module.
export const requirementsApi = {
  list: (projectId: string) => apiClient.get<RequirementResponse[]>(`/projects/${projectId}/requirements`),

  get: (projectId: string, requirementId: string) =>
    apiClient.get<RequirementResponse>(`/projects/${projectId}/requirements/${requirementId}`),

  create: (projectId: string, payload: CreateRequirementPayload) =>
    apiClient.post<RequirementResponse>(`/projects/${projectId}/requirements`, payload),

  update: (projectId: string, requirementId: string, payload: UpdateRequirementPayload) =>
    apiClient.patch<RequirementResponse>(`/projects/${projectId}/requirements/${requirementId}`, payload),

  archive: (projectId: string, requirementId: string) =>
    apiClient.post<RequirementResponse>(`/projects/${projectId}/requirements/${requirementId}/archive`),

  listVersions: (projectId: string, requirementId: string) =>
    apiClient.get<RequirementVersionResponse[]>(`/projects/${projectId}/requirements/${requirementId}/versions`),

  getVersion: (projectId: string, requirementId: string, versionNumber: number) =>
    apiClient.get<RequirementVersionResponse>(
      `/projects/${projectId}/requirements/${requirementId}/versions/${versionNumber}`,
    ),

  restoreVersion: (projectId: string, requirementId: string, versionNumber: number) =>
    apiClient.post<RequirementVersionResponse>(
      `/projects/${projectId}/requirements/${requirementId}/versions/${versionNumber}/restore`,
    ),
};
