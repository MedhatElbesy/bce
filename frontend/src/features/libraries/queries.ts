import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { librariesApi } from '@/api/libraries';
import { libraryItemsApi } from '@/api/library-items';
import type { CreateLibraryItemPayload, UpdateLibraryItemPayload, MoveLibraryItemPayload } from '@/api/library-items';

export const libraryKeys = {
  accessible: () => ['libraries', 'accessible'] as const,
  system: () => ['libraries', 'system'] as const,
  personal: () => ['libraries', 'personal'] as const,
  companyLibrary: (companyId: string) => ['libraries', 'company', companyId] as const,
  one: (libraryId: string) => ['libraries', libraryId] as const,
  items: (libraryId: string) => ['libraries', libraryId, 'items'] as const,
  roots: (libraryId: string) => ['libraries', libraryId, 'items', 'roots'] as const,
  children: (libraryId: string, itemId: string) => ['libraries', libraryId, 'items', itemId, 'children'] as const,
  item: (libraryId: string, itemId: string) => ['libraries', libraryId, 'items', itemId] as const,
};

export function useAccessibleLibraries() {
  return useQuery({
    queryKey: libraryKeys.accessible(),
    queryFn: () => librariesApi.listAccessible(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useSystemLibrary() {
  return useQuery({
    queryKey: libraryKeys.system(),
    queryFn: () => librariesApi.getSystemLibrary(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function usePersonalLibrary() {
  return useQuery({
    queryKey: libraryKeys.personal(),
    queryFn: () => librariesApi.getPersonalLibrary(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useCompanyLibrary(companyId: string) {
  return useQuery({
    queryKey: libraryKeys.companyLibrary(companyId),
    queryFn: () => librariesApi.getCompanyLibrary(companyId),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useLibrary(libraryId: string) {
  return useQuery({
    queryKey: libraryKeys.one(libraryId),
    queryFn: () => librariesApi.getOne(libraryId),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useLibraryRootItems(libraryId: string) {
  return useQuery({
    queryKey: libraryKeys.roots(libraryId),
    queryFn: () => libraryItemsApi.listRoots(libraryId),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useLibraryItemChildren(libraryId: string, itemId: string) {
  return useQuery({
    queryKey: libraryKeys.children(libraryId, itemId),
    queryFn: () => libraryItemsApi.listChildren(libraryId, itemId),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useLibraryItem(libraryId: string, itemId: string) {
  return useQuery({
    queryKey: libraryKeys.item(libraryId, itemId),
    queryFn: () => libraryItemsApi.getOne(libraryId, itemId),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useCreateLibraryItemMutation(libraryId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateLibraryItemPayload) =>
      libraryItemsApi.create(libraryId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: libraryKeys.roots(libraryId) });
      queryClient.invalidateQueries({ queryKey: libraryKeys.items(libraryId) });
    },
  });
}

export function useUpdateLibraryItemMutation(libraryId: string, itemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateLibraryItemPayload) =>
      libraryItemsApi.update(libraryId, itemId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: libraryKeys.item(libraryId, itemId) });
      queryClient.invalidateQueries({ queryKey: libraryKeys.roots(libraryId) });
    },
  });
}

export function useMoveLibraryItemMutation(libraryId: string, itemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: MoveLibraryItemPayload) =>
      libraryItemsApi.move(libraryId, itemId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: libraryKeys.item(libraryId, itemId) });
      queryClient.invalidateQueries({ queryKey: libraryKeys.roots(libraryId) });
      queryClient.invalidateQueries({ queryKey: libraryKeys.items(libraryId) });
    },
  });
}

export function useArchiveLibraryItemMutation(libraryId: string, itemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      libraryItemsApi.archive(libraryId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: libraryKeys.item(libraryId, itemId) });
      queryClient.invalidateQueries({ queryKey: libraryKeys.roots(libraryId) });
    },
  });
}

export function usePublishLibraryItemMutation(libraryId: string, itemId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      libraryItemsApi.publish(libraryId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: libraryKeys.item(libraryId, itemId) });
      queryClient.invalidateQueries({ queryKey: libraryKeys.roots(libraryId) });
    },
  });
}
