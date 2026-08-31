import { apiClient } from './client';
import type { LibraryItemResponse } from '@/types/library-items';

export interface CreateLibraryItemPayload {
  type: string;
  parentId?: string;
  appliesToItemId?: string;
  name: string;
  description?: string;
  displayOrder?: number;
  content?: Record<string, unknown>;
  components?: Record<string, unknown>;
  variables?: Record<string, unknown>;
  condition?: Record<string, unknown>;
  action?: Record<string, unknown>;
  priority?: number;
}

export interface UpdateLibraryItemPayload {
  name?: string;
  description?: string;
  displayOrder?: number;
  content?: Record<string, unknown>;
  components?: Record<string, unknown>;
  variables?: Record<string, unknown>;
  condition?: Record<string, unknown>;
  action?: Record<string, unknown>;
  priority?: number;
}

export interface MoveLibraryItemPayload {
  parentId?: string | null;
}

export const libraryItemsApi = {
  listRoots: (libraryId: string) =>
    apiClient.get<LibraryItemResponse[]>(`/libraries/${libraryId}/items`),

  getOne: (libraryId: string, itemId: string) =>
    apiClient.get<LibraryItemResponse>(`/libraries/${libraryId}/items/${itemId}`),

  listChildren: (libraryId: string, itemId: string) =>
    apiClient.get<LibraryItemResponse[]>(`/libraries/${libraryId}/items/${itemId}/children`),

  create: (libraryId: string, payload: CreateLibraryItemPayload) =>
    apiClient.post<LibraryItemResponse>(`/libraries/${libraryId}/items`, payload),

  update: (libraryId: string, itemId: string, payload: UpdateLibraryItemPayload) =>
    apiClient.patch<LibraryItemResponse>(`/libraries/${libraryId}/items/${itemId}`, payload),

  move: (libraryId: string, itemId: string, payload: MoveLibraryItemPayload) =>
    apiClient.post<LibraryItemResponse>(`/libraries/${libraryId}/items/${itemId}/move`, payload),

  archive: (libraryId: string, itemId: string) =>
    apiClient.post<LibraryItemResponse>(`/libraries/${libraryId}/items/${itemId}/archive`, {}),

  publish: (libraryId: string, itemId: string) =>
    apiClient.post<LibraryItemResponse>(`/libraries/${libraryId}/items/${itemId}/publish`, {}),
};
