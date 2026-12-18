import mongoose from 'mongoose';
import { z } from 'zod';
import { ACCESS_TARGETS } from '../models/Subscriber.model.js';

export const SUBSCRIBER_TABS = ['all', 'waitlist', 'partners', 'invited'] as const;
export type SubscriberTab = (typeof SUBSCRIBER_TABS)[number];

export const PLATFORM_FILTERS = ['all', ...ACCESS_TARGETS] as const;
export type PlatformFilter = (typeof PLATFORM_FILTERS)[number];

const baseFilterSchema = z.object({
  tab: z.enum(SUBSCRIBER_TABS).default('all'),
  platform: z.enum(PLATFORM_FILTERS).default('all'),
  search: z.string().trim().max(120).optional().default(''),
});

export const listSubscribersQuerySchema = baseFilterSchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(7),
});

function parseIdList(raw: unknown): string[] {
  if (raw === undefined || raw === null || raw === '') {
    return [];
  }
  const tokens = Array.isArray(raw) ? raw : [raw];
  return tokens
    .flatMap((entry) => String(entry).split(','))
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
}

export const bulkSelectionQuerySchema = baseFilterSchema.extend({
  ids: z
    .unknown()
    .optional()
    .transform(parseIdList)
    .refine(
      (ids) => ids.every((id) => mongoose.isValidObjectId(id)),
      'All selected subscriber IDs must be valid identifiers',
    ),
});

export const subscriberIdParamSchema = z.object({
  id: z
    .string()
    .trim()
    .refine((id) => mongoose.isValidObjectId(id), 'Invalid subscriber identifier'),
});

export type ListSubscribersQuery = z.infer<typeof listSubscribersQuerySchema>;
export type BulkSelectionQuery = z.infer<typeof bulkSelectionQuerySchema>;
export type SubscriberIdParam = z.infer<typeof subscriberIdParamSchema>;
