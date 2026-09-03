import { apiClient } from './client';
import type { RequirementResponse, RequirementVersionResponse, AcceptanceCriteriaFormat } from '@/types/requirements';
import type { LibraryResponse } from '@/types/libraries';

export interface BuilderContextResponse {
  requirement: RequirementResponse;
  currentSnapshot: RequirementVersionResponse | null;
  accessibleLibraries: LibraryResponse[];
}

export interface BuildRequirementVersionPayload {
  selections: { libraryItemId: string }[];
  customContent?: Record<string, unknown>;
  templateItemId: string;
  generationRuleItemId: string;
  acceptanceCriteriaFormat?: AcceptanceCriteriaFormat;
  selectedAcceptanceCriteriaIds?: Record<string, string[]>;
}

export interface PreviewResponse {
  renderedOutput: {
    userStoryTitle: string;
    userStoryDescription: string;
    acceptanceCriteria: Array<{ given: string; when: string; then: string }>;
  };
}

export const requirementBuilderApi = {
  getContext: (projectId: string, requirementId: string) =>
    apiClient.get<BuilderContextResponse>(
      `/projects/${projectId}/requirements/${requirementId}/builder`,
    ),

  preview: (projectId: string, requirementId: string, payload: BuildRequirementVersionPayload) =>
    apiClient.post<PreviewResponse>(
      `/projects/${projectId}/requirements/${requirementId}/builder/preview`,
      payload,
    ),

  saveSelections: (projectId: string, requirementId: string, payload: BuildRequirementVersionPayload) =>
    apiClient.post<RequirementVersionResponse>(
      `/projects/${projectId}/requirements/${requirementId}/builder/selections`,
      payload,
    ),
};
