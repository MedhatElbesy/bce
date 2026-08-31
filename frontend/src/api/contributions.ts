import { apiClient } from './client';
import type { ContributionResponse } from '@/types/contributions';

export interface SubmitContributionPayload {
  sourceLibraryId: string;
  sourceItemId: string;
}

export const contributionsApi = {
  submit: (payload: SubmitContributionPayload) =>
    apiClient.post<ContributionResponse>('/contributions', payload),

  getOne: (id: string) =>
    apiClient.get<ContributionResponse>(`/contributions/${id}`),

  listMyContributions: () =>
    apiClient.get<ContributionResponse[]>('/contributions/my/list'),

  listPending: () =>
    apiClient.get<ContributionResponse[]>('/contributions/pending'),

  approve: (id: string) =>
    apiClient.post<ContributionResponse>(`/contributions/${id}/approve`, {}),

  reject: (id: string) =>
    apiClient.post<ContributionResponse>(`/contributions/${id}/reject`, {}),
};
