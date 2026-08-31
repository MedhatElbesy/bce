import { z } from 'zod';

// Mirrors backend/src/projects/dto/create-project.dto.ts: name is
// @IsString @IsNotEmpty @MaxLength(200); businessId is @IsMongoId,
// required only via @ValidateIf(ownerType === COMPANY) — split into two
// schemas here rather than one conditional schema, since the Create form
// itself only ever renders one variant at a time (the workspace scope
// decides which, not a field the user picks).
export const createPersonalProjectSchema = z.object({
  name: z.string().min(1, 'Name is required.').max(200, 'Name must be 200 characters or fewer.'),
});
export type CreatePersonalProjectFormValues = z.infer<typeof createPersonalProjectSchema>;

export const createCompanyProjectSchema = z.object({
  name: z.string().min(1, 'Name is required.').max(200, 'Name must be 200 characters or fewer.'),
  businessId: z.string().min(1, 'Choose a Business.'),
});
export type CreateCompanyProjectFormValues = z.infer<typeof createCompanyProjectSchema>;

// Mirrors backend/src/projects/dto/update-project.dto.ts field-for-field —
// name optional @MaxLength(200); every Brief field @IsOptional @IsString
// with no length constraint, so none is invented here.
export const updateProjectSchema = z.object({
  name: z.string().max(200, 'Name must be 200 characters or fewer.').optional(),
  businessProblem: z.string().optional(),
  objective: z.string().optional(),
  targetUsers: z.string().optional(),
  businessContext: z.string().optional(),
  highLevelScope: z.string().optional(),
  outOfScope: z.string().optional(),
  domain: z.string().optional(),
  additionalNotes: z.string().optional(),
});
export type UpdateProjectFormValues = z.infer<typeof updateProjectSchema>;
