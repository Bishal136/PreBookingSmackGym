import mongoose from 'mongoose';
import {
  SubscriberModel,
  type AccessTarget,
  type RecordType,
  type SubscriberStatus,
  type SubscriberType,
} from '../models/Subscriber.model.js';
import { rowsToSafeCsv } from '../utils/csvSafe.js';
import type {
  BulkSelectionQuery,
  ListSubscribersQuery,
  PlatformFilter,
  SubscriberTab,
} from '../validators/adminSubscribers.schema.js';

export interface SubscriberRowDto {
  id: string;
  email: string;
  recordType: RecordType;
  subscriberType: SubscriberType;
  accessTarget: AccessTarget;
  status: SubscriberStatus;
  ukAcDomain: boolean;
  inviteCount: number;
  invitedAt: Date | null;
  lastInviteSentAt: Date | null;
  createdAt: Date;
}

export interface SubscriberMetricsDto {
  totalSignups: number;
  todaySignups: number;
  waitlistCount: number;
  partnerCount: number;
  invitedCount: number;
}

export interface SubscriberTabCountsDto {
  all: number;
  waitlist: number;
  partners: number;
  invited: number;
}

export interface SubscribersDashboardResponse {
  metrics: SubscriberMetricsDto;
  tabCounts: SubscriberTabCountsDto;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  rows: SubscriberRowDto[];
}

interface FilterOptions {
  tab?: SubscriberTab;
  platform?: PlatformFilter;
  search?: string;
  ids?: string[];
}

interface AggregateRowDoc {
  _id: mongoose.Types.ObjectId;
  email: string;
  recordType: RecordType;
  subscriberType: SubscriberType;
  accessTarget: AccessTarget;
  status: SubscriberStatus;
  ukAcDomain: boolean;
  inviteCount: number;
  invitedAt: Date | null;
  lastInviteSentAt: Date | null;
  createdAt: Date;
}

interface FacetResult {
  metrics: Array<{
    _id: null;
    totalSignups: number;
    todaySignups: number;
    waitlistCount: number;
    partnerCount: number;
    invitedCount: number;
  }>;
  tabCounts: Array<{
    _id: null;
    all: number;
    waitlist: number;
    partners: number;
    invited: number;
  }>;
  rows: AggregateRowDoc[];
  filteredTotal: Array<{ count: number }>;
}

/**
 * Escapes regex metacharacters so email substrings match literally.
 */
export function escapeRegexLiteral(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds the MongoDB filter shared across listing, bulk copy, and CSV export.
 */
export function buildSubscriberMatchFilter(
  options: FilterOptions,
): Record<string, unknown> {
  if (options.ids && options.ids.length > 0) {
    return {
      _id: {
        $in: options.ids.map((id) => new mongoose.Types.ObjectId(id)),
      },
    };
  }

  const filter: Record<string, unknown> = {};

  if (options.tab === 'waitlist') {
    filter.recordType = 'waitlist';
  } else if (options.tab === 'partners') {
    filter.recordType = 'partner_pilot';
  } else if (options.tab === 'invited') {
    filter.status = 'invited';
  }

  if (options.platform && options.platform !== 'all') {
    filter.accessTarget = options.platform;
  }

  if (options.search && options.search.length > 0) {
    filter.email = {
      $regex: escapeRegexLiteral(options.search),
      $options: 'i',
    };
  }

  return filter;
}

function toSubscriberRowDto(doc: AggregateRowDoc): SubscriberRowDto {
  return {
    id: doc._id.toString(),
    email: doc.email,
    recordType: doc.recordType,
    subscriberType: doc.subscriberType,
    accessTarget: doc.accessTarget,
    status: doc.status,
    ukAcDomain: doc.ukAcDomain,
    inviteCount: doc.inviteCount,
    invitedAt: doc.invitedAt ?? null,
    lastInviteSentAt: doc.lastInviteSentAt ?? null,
    createdAt: doc.createdAt,
  };
}

/**
 * Queries P04B metrics, tab counts, and paginated subscribers in one `$facet` aggregation.
 */
export async function listSubscribers(
  query: ListSubscribersQuery,
): Promise<SubscribersDashboardResponse> {
  const startOfUtcDay = new Date();
  startOfUtcDay.setUTCHours(0, 0, 0, 0);

  const scopeFilter = buildSubscriberMatchFilter({
    platform: query.platform,
    search: query.search,
  });
  const fullFilter = buildSubscriberMatchFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [facet] = await SubscriberModel.aggregate<FacetResult>([
    {
      $facet: {
        metrics: [
          {
            $group: {
              _id: null,
              totalSignups: { $sum: 1 },
              todaySignups: {
                $sum: {
                  $cond: [{ $gte: ['$createdAt', startOfUtcDay] }, 1, 0],
                },
              },
              waitlistCount: {
                $sum: {
                  $cond: [{ $eq: ['$recordType', 'waitlist'] }, 1, 0],
                },
              },
              partnerCount: {
                $sum: {
                  $cond: [{ $eq: ['$recordType', 'partner_pilot'] }, 1, 0],
                },
              },
              invitedCount: {
                $sum: {
                  $cond: [{ $eq: ['$status', 'invited'] }, 1, 0],
                },
              },
            },
          },
        ],
        tabCounts: [
          ...(Object.keys(scopeFilter).length > 0
            ? [{ $match: scopeFilter }]
            : []),
          {
            $group: {
              _id: null,
              all: { $sum: 1 },
              waitlist: {
                $sum: {
                  $cond: [{ $eq: ['$recordType', 'waitlist'] }, 1, 0],
                },
              },
              partners: {
                $sum: {
                  $cond: [{ $eq: ['$recordType', 'partner_pilot'] }, 1, 0],
                },
              },
              invited: {
                $sum: {
                  $cond: [{ $eq: ['$status', 'invited'] }, 1, 0],
                },
              },
            },
          },
        ],
        rows: [
          ...(Object.keys(fullFilter).length > 0
            ? [{ $match: fullFilter }]
            : []),
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: skip },
          { $limit: query.limit },
        ],
        filteredTotal: [
          ...(Object.keys(fullFilter).length > 0
            ? [{ $match: fullFilter }]
            : []),
          { $count: 'count' },
        ],
      },
    },
  ]);

  const rawMetrics = facet?.metrics[0];
  const rawTabCounts = facet?.tabCounts[0];
  const total = facet?.filteredTotal[0]?.count ?? 0;

  return {
    metrics: {
      totalSignups: rawMetrics?.totalSignups ?? 0,
      todaySignups: rawMetrics?.todaySignups ?? 0,
      waitlistCount: rawMetrics?.waitlistCount ?? 0,
      partnerCount: rawMetrics?.partnerCount ?? 0,
      invitedCount: rawMetrics?.invitedCount ?? 0,
    },
    tabCounts: {
      all: rawTabCounts?.all ?? 0,
      waitlist: rawTabCounts?.waitlist ?? 0,
      partners: rawTabCounts?.partners ?? 0,
      invited: rawTabCounts?.invited ?? 0,
    },
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    rows: (facet?.rows ?? []).map(toSubscriberRowDto),
  };
}

const SUBSCRIBER_TYPE_LABELS: Record<SubscriberType, string> = {
  waitlist: 'Waitlist',
  coach_pilot: 'Coach pilot',
  club_pilot: 'Club pilot',
  university_pilot: 'University pilot',
};

const ACCESS_TARGET_LABELS: Record<AccessTarget, string> = {
  android: 'Android',
  web: 'Web',
  both: 'Android + Web',
  '1_25': '1–25 seats',
  '25_100': '25–100 seats',
  '100_plus': '100+ seats',
};

const STATUS_LABELS: Record<SubscriberStatus, string> = {
  waiting: 'Waiting',
  invited: 'Invited',
};

/**
 * Returns subscriber emails scoped to checked IDs or the active filter set.
 */
export async function getSubscriberEmails(
  query: BulkSelectionQuery,
): Promise<string[]> {
  const filter = buildSubscriberMatchFilter(query);
  const docs = await SubscriberModel.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .select('email')
    .lean();

  return docs.map((doc) => doc.email);
}

/**
 * Builds an RFC-4180 formula-safe CSV string for selected or filtered subscribers.
 */
export async function buildSubscribersCsv(
  query: BulkSelectionQuery,
): Promise<string> {
  const filter = buildSubscriberMatchFilter(query);
  const docs = await SubscriberModel.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .select('email subscriberType accessTarget createdAt status ukAcDomain')
    .lean();

  const headers = ['Email', 'Type', 'Access', 'Joined', 'Status', 'UK University'];
  const rows = docs.map((doc) => [
    doc.email,
    SUBSCRIBER_TYPE_LABELS[doc.subscriberType],
    ACCESS_TARGET_LABELS[doc.accessTarget],
    doc.createdAt.toISOString(),
    STATUS_LABELS[doc.status],
    doc.ukAcDomain ? 'Yes' : 'No',
  ]);

  return rowsToSafeCsv(headers, rows);
}
