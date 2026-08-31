import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { CompanyRole } from '../schemas/company-membership.schema';

export class InviteMemberDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(CompanyRole)
  role?: CompanyRole;
}
