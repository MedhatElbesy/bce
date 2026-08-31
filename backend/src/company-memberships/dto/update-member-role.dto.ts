import { IsEnum } from 'class-validator';
import { CompanyRole } from '../schemas/company-membership.schema';

export class UpdateMemberRoleDto {
  @IsEnum(CompanyRole)
  role: CompanyRole;
}
