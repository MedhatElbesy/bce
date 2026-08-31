import { z } from 'zod';

export const submitContributionSchema = z.object({
  sourceLibraryId: z.string().min(1, 'Library is required'),
  sourceItemId: z.string().min(1, 'Item is required'),
});

export type SubmitContributionFormData = z.infer<typeof submitContributionSchema>;
