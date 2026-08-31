import { IsInt, IsMongoId, IsObject, IsOptional, Min } from 'class-validator';

export class GenerationSnapshotDto {
  @IsMongoId()
  generationRuleItemId: string;

  @IsInt()
  @Min(1)
  version: number;

  @IsOptional()
  @IsObject()
  condition?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  action?: Record<string, unknown>;
}
