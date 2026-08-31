import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateRequirementDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title?: string;
}
