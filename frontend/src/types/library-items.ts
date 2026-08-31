export const LibraryItemType = {
  FEATURE: 'Feature' as const,
  FLOW: 'Flow' as const,
  TEMPLATE: 'Template' as const,
  GENERATION_RULE: 'GenerationRule' as const,
} as const;

export type LibraryItemTypeValue = typeof LibraryItemType[keyof typeof LibraryItemType];

export interface LibraryItemResponse {
  id: string;
  libraryId: string;
  parentId?: string;
  type: LibraryItemTypeValue;
  name: string;
  description?: string;
  displayOrder: number;
  status: string;
  version: number;
  content?: Record<string, unknown>;
  components?: Record<string, unknown>;
  variables?: Record<string, unknown>;
  condition?: Record<string, unknown>;
  action?: Record<string, unknown>;
  createdBy: string;
  updatedBy: string;
  children?: LibraryItemResponse[];
}
