import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsObject, IsOptional, ValidateNested } from 'class-validator';
import { SelectedItemSnapshotDto } from './selected-item-snapshot.dto';
import { RenderedOutputDto } from './rendered-output.dto';
import { TemplateSnapshotDto } from './template-snapshot.dto';
import { GenerationSnapshotDto } from './generation-snapshot.dto';
import { AcceptanceCriteriaFormat } from '../../requirement-versions/schemas/requirement-version.schema';

/**
 * Module 43 is the persistence/versioning layer, not the generation layer:
 * `renderedOutput`/`templateSnapshot`/`generationSnapshot` are required
 * inputs here, not computed by this module — the Requirement Builder /
 * Rendering Engine (a later module) is what will actually produce them and
 * call this endpoint with the result. `versionNumber`, `requirementId`, and
 * `createdBy` are never accepted from the client — all server-derived.
 */
export class CreateRequirementVersionDto {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedItemSnapshotDto)
  selectionsSnapshot?: SelectedItemSnapshotDto[];

  @IsOptional()
  @IsObject()
  customContent?: Record<string, unknown>;

  @ValidateNested()
  @Type(() => RenderedOutputDto)
  renderedOutput: RenderedOutputDto;

  @ValidateNested()
  @Type(() => TemplateSnapshotDto)
  templateSnapshot: TemplateSnapshotDto;

  @ValidateNested()
  @Type(() => GenerationSnapshotDto)
  generationSnapshot: GenerationSnapshotDto;

  @IsOptional()
  @IsEnum(AcceptanceCriteriaFormat)
  acceptanceCriteriaFormat?: AcceptanceCriteriaFormat;
}
