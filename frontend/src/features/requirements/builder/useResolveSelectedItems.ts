import { useMemo } from 'react';
import type { LibraryItemResponse } from '@/types/library-items';

/**
 * Helper to find selected items by resolving IDs using a map of library -> items.
 * This searches through the provided library items (which must include all ancestors/children needed).
 */
export function useResolveSelectedItems(
  selectedItemIds: Set<string>,
  libraryItemsMap: Map<string, LibraryItemResponse>,
): LibraryItemResponse[] {
  return useMemo(() => {
    const resolved: LibraryItemResponse[] = [];
    for (const id of selectedItemIds) {
      const item = libraryItemsMap.get(id);
      if (item) {
        resolved.push(item);
      }
    }
    return resolved;
  }, [selectedItemIds, libraryItemsMap]);
}

/**
 * Builds a map of library item ID -> LibraryItemResponse from a tree structure.
 * Used to quickly resolve selectedItemIds.
 */
export function buildLibraryItemMap(
  roots: LibraryItemResponse[],
  childrenByParentId: Map<string, LibraryItemResponse[]>,
): Map<string, LibraryItemResponse> {
  const map = new Map<string, LibraryItemResponse>();

  const traverse = (items: LibraryItemResponse[]) => {
    for (const item of items) {
      map.set(item.id, item);
      const children = childrenByParentId.get(item.id);
      if (children) {
        traverse(children);
      }
    }
  };

  traverse(roots);
  return map;
}
