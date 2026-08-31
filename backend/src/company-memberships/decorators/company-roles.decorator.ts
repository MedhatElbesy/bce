import { SetMetadata } from '@nestjs/common';
import { CompanyRole } from '../schemas/company-membership.schema';

export const COMPANY_ROLES_KEY = 'companyRoles';

/**
 * Restricts a `:companyId`-scoped route to specific Company-level roles.
 * Must be combined with CompanyMembershipGuard, which reads this metadata —
 * omitting it means "any active member", not "any role" bypassing the
 * membership check entirely (membership is still required either way).
 */
export const CompanyRoles = (...roles: CompanyRole[]) =>
  SetMetadata(COMPANY_ROLES_KEY, roles);
