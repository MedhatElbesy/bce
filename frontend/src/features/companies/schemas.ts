import { z } from 'zod';

// Mirrors backend/src/companies/dto/create-company.dto.ts field-for-field:
// name is @IsString @IsNotEmpty @MaxLength(200); description/logo are
// @IsOptional @IsString with no length constraint — none is invented here
// (Frontend_Architecture.md §13 / this module's Phase 9: don't add a rule
// the DTO doesn't have).
export const createCompanySchema = z.object({
  name: z.string().min(1, 'Name is required.').max(200, 'Name must be 200 characters or fewer.'),
  description: z.string().optional(),
  logo: z.string().optional(),
});
export type CreateCompanyFormValues = z.infer<typeof createCompanySchema>;

// Mirrors backend/src/companies/dto/update-company.dto.ts — identical
// fields, all optional (PATCH semantics: an omitted field is left
// unchanged, not cleared).
export const updateCompanySchema = z.object({
  name: z.string().max(200, 'Name must be 200 characters or fewer.').optional(),
  description: z.string().optional(),
  logo: z.string().optional(),
});
export type UpdateCompanyFormValues = z.infer<typeof updateCompanySchema>;

// Mirrors backend/src/company-memberships/dto/invite-member.dto.ts —
// email is @IsEmail, role is @IsOptional @IsEnum(CompanyRole) (server
// defaults to ba_member when omitted; the form always sends an explicit
// value instead of relying on that default, since a bare <select> has no
// "unset" state worth modeling here).
export const inviteMemberSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  role: z.enum(['company_admin', 'ba_member']),
});
export type InviteMemberFormValues = z.infer<typeof inviteMemberSchema>;
