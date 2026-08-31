import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Deliberately excludes ownerType/ownerUserId/companyId/businessId — the
 * schema marks `ownerType` `immutable: true` and V4 states ownership mode
 * cannot be converted post-creation (no Personal ↔ Company conversion in
 * MVP). Omitting these fields here means the global ValidationPipe's
 * `forbidNonWhitelisted` rejects any attempt to send them, rather than the
 * service having to silently ignore them.
 */
export class UpdateProjectDto {
  @IsOptional() @IsString() @MaxLength(200) name?: string;
  @IsOptional() @IsString() businessProblem?: string;
  @IsOptional() @IsString() objective?: string;
  @IsOptional() @IsString() targetUsers?: string;
  @IsOptional() @IsString() businessContext?: string;
  @IsOptional() @IsString() highLevelScope?: string;
  @IsOptional() @IsString() outOfScope?: string;
  @IsOptional() @IsString() domain?: string;
  @IsOptional() @IsString() additionalNotes?: string;
}
