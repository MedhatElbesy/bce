import { IsNotEmpty, IsString } from 'class-validator';

export class AcceptanceCriterionDto {
  @IsString()
  @IsNotEmpty()
  given: string;

  @IsString()
  @IsNotEmpty()
  when: string;

  @IsString()
  @IsNotEmpty()
  then: string;
}
