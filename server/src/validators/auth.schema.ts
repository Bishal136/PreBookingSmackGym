import { z } from 'zod';

const normalizedEmailSchema = z
  .string()
  .trim()
  .min(3, 'Work email is required')
  .max(320, 'Work email must not exceed 320 characters')
  .email('Please enter a valid work email')
  .transform((value) => value.toLowerCase());

export const loginSchema = z.object({
  email: normalizedEmailSchema,
  password: z.string().min(1, 'Password is required').max(200),
  keepMeSignedIn: z.boolean().default(false),
});

export const forgotPasswordSchema = z.object({
  email: normalizedEmailSchema,
});

export type LoginDto = z.infer<typeof loginSchema>;
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;
