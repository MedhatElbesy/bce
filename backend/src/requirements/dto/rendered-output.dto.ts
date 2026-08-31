import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import { AcceptanceCriterionDto } from './acceptance-criterion.dto';

export class RenderedOutputDto {
  @IsString()
  @IsNotEmpty()
  userStoryTitle: string;

  @IsString()
  @IsNotEmpty()
  userStoryDescription: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AcceptanceCriterionDto)
  acceptanceCriteria: AcceptanceCriterionDto[];
}
