import { apiClient } from './client';
import type { LibraryResponse } from '@/types/libraries';

export const librariesApi = {
  listAccessible: () =>
    apiClient.get<LibraryResponse[]>('/libraries'),

  getSystemLibrary: () =>
    apiClient.get<LibraryResponse>('/libraries/system'),

  getPersonalLibrary: () =>
    apiClient.get<LibraryResponse>('/libraries/personal'),

  getCompanyLibrary: (companyId: string) =>
    apiClient.get<LibraryResponse>(`/companies/${companyId}/library`),

  getOne: (libraryId: string) =>
    apiClient.get<LibraryResponse>(`/libraries/${libraryId}`),
};
