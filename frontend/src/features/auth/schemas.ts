import { z } from 'zod';

// Mirrors backend/src/auth/dto/{login,register}.dto.ts field-for-field —
// class-validator's @MinLength(8) on RegisterDto.password is the only
// server-side constraint beyond required/email shape, so that's the only
// one asserted here too (Frontend_Architecture.md §13: "traceable 1:1 to
// the actual backend DTO fields").
export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});
export type RegisterFormValues = z.infer<typeof registerSchema>;
