import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { OwnerType } from '../../common/enums/owner-type.enum';
import { ArtifactType } from '../schemas/project.schema';

export class CreateProjectDto {
  @IsEnum(OwnerType)
  ownerType: OwnerType;

  // Required only for a Company Project. companyId is never accepted from
  // the client at all — it is always derived server-side from this
  // Business's own companyId, never trusted as a separate client claim.
  @ValidateIf((dto: CreateProjectDto) => dto.ownerType === OwnerType.COMPANY)
  @IsMongoId()
  businessId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsEnum(ArtifactType)
  artifactType?: ArtifactType;

  @IsOptional() @IsString() businessProblem?: string;
  @IsOptional() @IsString() objective?: string;
  @IsOptional() @IsString() targetUsers?: string;
  @IsOptional() @IsString() businessContext?: string;
  @IsOptional() @IsString() highLevelScope?: string;
  @IsOptional() @IsString() outOfScope?: string;
  @IsOptional() @IsString() domain?: string;
  @IsOptional() @IsString() additionalNotes?: string;
}
