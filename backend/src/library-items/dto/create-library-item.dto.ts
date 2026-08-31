import {
  IsEnum,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { LibraryItemType } from '../schemas/library-item.schema';

/**
 * `libraryId` comes from the route, never the body. `status`/`version` are
 * server-defaulted (schema: `draft`/`1`) and not client-settable on create
 * — a client cannot create an item that is already `published`.
 */
export class CreateLibraryItemDto {
  @IsEnum(LibraryItemType)
  type: LibraryItemType;

  // Root item when omitted/null. Verified server-side to belong to the
  // same Library as this item — see LibraryItemsService.
  @IsOptional()
  @IsMongoId()
  parentId?: string;

  // GenerationRule-only in practice; verified against the same Library
  // when present, regardless of `type`.
  @IsOptional()
  @IsMongoId()
  appliesToItemId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  displayOrder?: number;

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  components?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  variables?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  condition?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  action?: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  priority?: number;
}
