import { IsEnum } from 'class-validator';
import { BusinessRole } from '../schemas/business-membership.schema';

export class UpdateMembershipRoleDto {
  @IsEnum(BusinessRole)
  role: BusinessRole;
}
