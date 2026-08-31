import {
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

/** Mirrors RequirementVersion's embedded SelectedItemSnapshot (Module 38) exactly — nothing added. */
export class SelectedItemSnapshotDto {
  @IsMongoId()
  libraryItemId: string;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsInt()
  @Min(1)
  version: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>;
}
