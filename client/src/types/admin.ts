import type { RosterSize, WaitlistPlatform } from './waitlist';

export type AdminRole = 'super_admin' | 'ops_admin';

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  initials: string;
  role: AdminRole;
}

export type RecordType = 'waitlist' | 'partner_pilot';

export type SubscriberType =
  | 'waitlist'
  | 'coach_pilot'
  | 'club_pilot'
  | 'university_pilot';

export type AccessTarget = WaitlistPlatform | RosterSize;

export type SubscriberStatus = 'waiting' | 'invited';

export type SubscriberTab = 'all' | 'waitlist' | 'partners' | 'invited';

export type PlatformFilter = 'all' | AccessTarget;

export interface SubscriberRow {
  id: string;
  email: string;
  recordType: RecordType;
  subscriberType: SubscriberType;
  accessTarget: AccessTarget;
  status: SubscriberStatus;
  ukAcDomain: boolean;
  inviteCount: number;
  invitedAt: string | null;
  lastInviteSentAt: string | null;
  createdAt: string;
}

export interface SubscriberMetrics {
  totalSignups: number;
  todaySignups: number;
  waitlistCount: number;
  partnerCount: number;
  invitedCount: number;
}

export interface SubscriberTabCounts {
  all: number;
  waitlist: number;
  partners: number;
  invited: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SubscribersDashboardData {
  metrics: SubscriberMetrics;
  tabCounts: SubscriberTabCounts;
  pagination: PaginationMeta;
  rows: SubscriberRow[];
}

export interface ListSubscribersParams {
  tab?: SubscriberTab;
  platform?: PlatformFilter;
  search?: string;
  page?: number;
  limit?: number;
}

export interface BulkSelectionParams {
  tab?: SubscriberTab;
  platform?: PlatformFilter;
  search?: string;
  ids?: string[];
}

export interface CopyEmailsData {
  emails: string[];
  count: number;
}

export interface InviteDispatchResult {
  subscriberId: string;
  email: string;
  status: SubscriberStatus;
  inviteCount: number;
  invitedAt: string;
  lastInviteSentAt: string;
  messageId: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  keepMeSignedIn: boolean;
}
