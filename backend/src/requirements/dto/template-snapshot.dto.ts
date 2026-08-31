import { IsInt, IsMongoId, IsObject, IsOptional, Min } from 'class-validator';

export class TemplateSnapshotDto {
  @IsMongoId()
  templateItemId: string;

  @IsInt()
  @Min(1)
  version: number;

  @IsOptional()
  @IsObject()
  components?: Record<string, unknown>;
}
