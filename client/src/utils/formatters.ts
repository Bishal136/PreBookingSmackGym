import type {
  AccessTarget,
  SubscriberStatus,
  SubscriberType,
} from '../types/admin';

export const SUBSCRIBER_TYPE_LABELS: Record<SubscriberType, string> = {
  waitlist: 'Waitlist',
  coach_pilot: 'Coach pilot',
  club_pilot: 'Club pilot',
  university_pilot: 'University pilot',
};

export const ACCESS_TARGET_LABELS: Record<AccessTarget, string> = {
  android: 'Android',
  web: 'Web',
  both: 'Android + Web',
  '1_25': '1–25 seats',
  '25_100': '25–100 seats',
  '100_plus': '100+ seats',
};

export const STATUS_LABELS: Record<SubscriberStatus, string> = {
  waiting: 'Waiting',
  invited: 'Invited',
};

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-GB').format(value);
}

/**
 * Formats queued social proof count (`1,420+` baseline until real signups surpass threshold).
 */
export function formatQueueCountBadge(liveCount?: number | null): string {
  const baseline = 1420;
  if (typeof liveCount !== 'number' || liveCount <= baseline) {
    return `${formatNumber(baseline)}+`;
  }
  return `${formatNumber(liveCount)}+`;
}

/**
 * Formats ISO timestamps in Penpot P04B table style: `17 Dec 2026, 14:22` (UTC).
 */
export function formatJoinedDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const day = date.toLocaleString('en-GB', { day: '2-digit', timeZone: 'UTC' });
  const month = date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' });
  const year = date.getUTCFullYear();
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}
