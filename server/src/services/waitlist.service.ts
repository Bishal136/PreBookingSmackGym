import {
  SubscriberModel,
  type AccessTarget,
  type RecordType,
  type SourceSection,
  type SubscriberType,
} from '../models/Subscriber.model.js';
import type { PartnerPilotDto, SubscribeDto } from '../validators/waitlist.schema.js';

export interface WaitlistStats {
  queuedCount: number;
}

export interface UpsertSubscriberResult {
  created: boolean;
}

const STATS_TTL_MS = 60_000;

const ORG_TO_SUBSCRIBER_TYPE: Record<PartnerPilotDto['organisationType'], SubscriberType> = {
  solo_coach: 'coach_pilot',
  gym_club: 'club_pilot',
  uk_university: 'university_pilot',
};

let cachedStats: { value: WaitlistStats; expiresAt: number } | null = null;

/**
 * Clears the cached public waitlist count (called on intake writes and tests).
 */
export function invalidateStatsCache(): void {
  cachedStats = null;
}

/**
 * Returns aggregate-only waitlist queue counts cached for 60 seconds.
 */
export async function getPublicWaitlistStats(): Promise<WaitlistStats> {
  const now = Date.now();
  if (cachedStats && now < cachedStats.expiresAt) {
    return cachedStats.value;
  }

  const queuedCount = await SubscriberModel.countDocuments();
  const value: WaitlistStats = { queuedCount };
  cachedStats = { value, expiresAt: now + STATS_TTL_MS };
  return value;
}

interface UpsertInput {
  email: string;
  recordType: RecordType;
  subscriberType: SubscriberType;
  accessTarget: AccessTarget;
  sourceSection: SourceSection;
  allowUpgradeFromWaitlist: boolean;
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 11000
  );
}

async function applyExistingUpdate(
  email: string,
  input: UpsertInput,
): Promise<UpsertSubscriberResult> {
  const existing = await SubscriberModel.findOne({ email });
  if (!existing) {
    throw new Error(`Expected existing subscriber for ${email}`);
  }

  if (existing.recordType === 'waitlist' || input.allowUpgradeFromWaitlist) {
    existing.recordType = input.recordType;
    existing.subscriberType = input.subscriberType;
    existing.accessTarget = input.accessTarget;
    existing.sourceSection = input.sourceSection;
    await existing.save();
  }

  return { created: false };
}

async function upsertSubscriber(input: UpsertInput): Promise<UpsertSubscriberResult> {
  const existing = await SubscriberModel.findOne({ email: input.email });
  if (existing) {
    return applyExistingUpdate(input.email, input);
  }

  try {
    await SubscriberModel.create({
      email: input.email,
      recordType: input.recordType,
      subscriberType: input.subscriberType,
      accessTarget: input.accessTarget,
      sourceSection: input.sourceSection,
    });
    invalidateStatsCache();
    return { created: true };
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return applyExistingUpdate(input.email, input);
    }
    throw err;
  }
}

/**
 * Registers or idempotently updates a public waitlist subscriber from HeroWaitlistFormCard.
 */
export async function subscribeWaitlist(
  dto: SubscribeDto,
): Promise<UpsertSubscriberResult> {
  return upsertSubscriber({
    email: dto.email,
    recordType: 'waitlist',
    subscriberType: 'waitlist',
    accessTarget: dto.platform,
    sourceSection: 'hero_waitlist',
    allowUpgradeFromWaitlist: false,
  });
}

/**
 * Registers a coach/club/university pilot request, upgrading existing waitlist rows cleanly.
 */
export async function submitPartnerPilot(
  dto: PartnerPilotDto,
): Promise<UpsertSubscriberResult> {
  return upsertSubscriber({
    email: dto.email,
    recordType: 'partner_pilot',
    subscriberType: ORG_TO_SUBSCRIBER_TYPE[dto.organisationType],
    accessTarget: dto.rosterSize,
    sourceSection: 'partner_pilot',
    allowUpgradeFromWaitlist: true,
  });
}
