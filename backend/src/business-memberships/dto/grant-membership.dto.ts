import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { BusinessRole } from '../schemas/business-membership.schema';

export class GrantMembershipDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(BusinessRole)
  role?: BusinessRole;
}
