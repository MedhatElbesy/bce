import {
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/**
 * Deliberately excludes `type`, `parentId`, `libraryId`, `appliesToItemId`,
 * and `status` — type/library are immutable-in-practice, moving is its own
 * dedicated operation (see MoveLibraryItemDto), and status changes go
 * through the dedicated publish/archive actions, not a generic PATCH.
 */
export class UpdateLibraryItemDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(300) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() displayOrder?: number;
  @IsOptional() @IsObject() content?: Record<string, unknown>;
  @IsOptional() @IsObject() components?: Record<string, unknown>;
  @IsOptional() @IsObject() variables?: Record<string, unknown>;
  @IsOptional() @IsObject() condition?: Record<string, unknown>;
  @IsOptional() @IsObject() action?: Record<string, unknown>;
  @IsOptional() @IsInt() priority?: number;
}
