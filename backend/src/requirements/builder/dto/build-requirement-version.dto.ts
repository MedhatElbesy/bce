import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsMongoId,
  IsObject,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { SelectionEntryDto } from './selection-entry.dto';
import { AcceptanceCriteriaFormat } from '../../../requirement-versions/schemas/requirement-version.schema';

/**
 * The Builder's own contract layered on top of Module 43's
 * `CreateRequirementVersionDto` — `selections` (bare LibraryItem ids)
 * replaces `selectionsSnapshot` (pre-built snapshot objects) as the input
 * shape; the Builder resolves the real snapshot server-side.
 *
 * **Changed by Module 46**: `renderedOutput` is no longer accepted from
 * the client at all — the Rendering Engine now computes it (closing the
 * exact gap Module 45's own doc flagged). `templateSnapshot`/
 * `generationSnapshot` are replaced by bare `templateItemId`/
 * `generationRuleItemId` — the same "id in, server-resolved +
 * access-checked snapshot out" pattern `selections` already used, now
 * applied to the Template/GenerationRule choice too, via
 * `RenderingService`.
 */
export class BuildRequirementVersionDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectionEntryDto)
  selections: SelectionEntryDto[];

  @IsOptional()
  @IsObject()
  customContent?: Record<string, unknown>;

  @IsMongoId()
  templateItemId: string;

  @IsMongoId()
  generationRuleItemId: string;

  @IsOptional()
  @IsEnum(AcceptanceCriteriaFormat)
  acceptanceCriteriaFormat?: AcceptanceCriteriaFormat;

  @IsOptional()
  @IsObject()
  selectedAcceptanceCriteriaIds?: Record<string, string[]>;
}
