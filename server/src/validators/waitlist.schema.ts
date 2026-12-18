import { z } from 'zod';

const normalizedEmailSchema = z
  .string()
  .trim()
  .min(3, 'Email is required')
  .max(320, 'Email must not exceed 320 characters')
  .email('Please provide a valid email address')
  .transform((value) => value.toLowerCase());

export const subscribeSchema = z.object({
  email: normalizedEmailSchema,
  platform: z.enum(['android', 'web', 'both']).default('both'),
});

export const partnerPilotSchema = z.object({
  email: normalizedEmailSchema,
  organisationType: z.enum(['solo_coach', 'gym_club', 'uk_university']),
  rosterSize: z.enum(['1_25', '25_100', '100_plus']),
});

export type SubscribeDto = z.infer<typeof subscribeSchema>;
export type PartnerPilotDto = z.infer<typeof partnerPilotSchema>;
