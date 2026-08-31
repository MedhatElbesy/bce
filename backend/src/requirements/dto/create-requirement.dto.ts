import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * `title` is the only client-settable field. `projectId` comes from the
 * route, `companyId`/`businessId` are derived server-side from the parent
 * Project, `status` defaults per the schema, `createdBy` comes from the
 * JWT — none of these are ever accepted here.
 */
export class CreateRequirementDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;
}
