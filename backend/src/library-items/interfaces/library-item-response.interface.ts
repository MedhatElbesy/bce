import {
  LibraryItemStatus,
  LibraryItemType,
} from '../schemas/library-item.schema';

export interface LibraryItemResponse {
  id: string;
  libraryId: string;
  parentId?: string;
  type: LibraryItemType;
  appliesToItemId?: string;
  name: string;
  description?: string;
  displayOrder: number;
  status: LibraryItemStatus;
  version: number;
  content?: Record<string, unknown>;
  components?: Record<string, unknown>;
  variables?: Record<string, unknown>;
  condition?: Record<string, unknown>;
  action?: Record<string, unknown>;
  priority?: number;
  createdBy: string;
  updatedBy: string;
}
