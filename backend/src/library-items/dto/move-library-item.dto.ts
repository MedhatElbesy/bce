import { IsMongoId, IsOptional } from 'class-validator';

/**
 * Omitting `parentId` (or sending it as `null`) moves the item to the
 * root of its Library. When present, it is verified server-side to
 * belong to the same Library — never trusted as-is.
 */
export class MoveLibraryItemDto {
  @IsOptional()
  @IsMongoId()
  parentId?: string | null;
}
