import { z } from 'zod';

// Mirrors backend/src/requirements/dto/create-requirement.dto.ts exactly:
// title is @IsString @IsNotEmpty @MaxLength(300). No other field exists on
// the DTO, so no other field is offered here.
export const createRequirementSchema = z.object({
  title: z.string().min(1, 'Title is required.').max(300, 'Title must be 300 characters or fewer.'),
});
export type CreateRequirementFormValues = z.infer<typeof createRequirementSchema>;

// Mirrors backend/src/requirements/dto/update-requirement.dto.ts exactly:
// title is @IsOptional @IsString @IsNotEmpty @MaxLength(300) — optional at
// the DTO level, but IsNotEmpty still rejects an empty string when present,
// so the form (which always submits title) uses the same non-empty rule as
// create.
export const updateRequirementSchema = z.object({
  title: z.string().min(1, 'Title is required.').max(300, 'Title must be 300 characters or fewer.'),
});
export type UpdateRequirementFormValues = z.infer<typeof updateRequirementSchema>;
