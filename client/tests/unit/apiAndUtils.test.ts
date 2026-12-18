import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getExportSubscribersCsvUrl,
  listSubscribers,
} from '../../src/services/api/adminSubscribersApi';
import {
  ApiError,
  apiRequest,
  buildQueryString,
  isApiError,
} from '../../src/services/api/httpClient';
import { subscribeWaitlist } from '../../src/services/api/waitlistApi';
import {
  formatJoinedDate,
  formatQueueCountBadge,
} from '../../src/utils/formatters';
import { isValidEmail, normalizeEmail } from '../../src/utils/validation';

describe('validation utilities', () => {
  it('normalizes email casing and surrounding whitespace', () => {
    expect(normalizeEmail('  Coach.Alex@Warwick.AC.UK  ')).toBe(
      'coach.alex@warwick.ac.uk',
    );
  });

  it('validates email format accurately', () => {
    expect(isValidEmail('athlete@smackgym.com')).toBe(true);
    expect(isValidEmail('  sc-dept@bath.ac.uk ')).toBe(true);
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('missing-domain@')).toBe(false);
  });
});

describe('formatter utilities', () => {
  it('formats queue badge with 1,420+ floor until live count exceeds baseline', () => {
    expect(formatQueueCountBadge(undefined)).toBe('1,420+');
    expect(formatQueueCountBadge(0)).toBe('1,420+');
    expect(formatQueueCountBadge(1420)).toBe('1,420+');
    expect(formatQueueCountBadge(2580)).toBe('2,580+');
  });

  it('formats ISO date strings in UTC P04B table format', () => {
    expect(formatJoinedDate('2026-12-17T14:22:00.000Z')).toBe(
      '17 Dec 2026, 14:22',
    );
    expect(formatJoinedDate('invalid-date')).toBe('—');
  });
});

describe('httpClient and typed API services', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds clean query strings and skips empty values', () => {
    expect(
      buildQueryString({
        tab: 'partners',
        platform: 'all',
        search: '',
        page: 2,
        ids: ['id1', 'id2'],
        ignored: undefined,
      }),
    ).toBe('?tab=partners&platform=all&page=2&ids=id1%2Cid2');

    expect(buildQueryString({})).toBe('');
  });

  it('sends credentials: include and JSON headers on POST requests', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: "You're on the SMACKGYM early access waitlist.",
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await subscribeWaitlist({
      email: 'athlete@smackgym.com',
      platform: 'android',
    });

    expect(res.success).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('/api/v1/waitlist/subscribe');
    expect(init?.credentials).toBe('include');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(
      JSON.stringify({ email: 'athlete@smackgym.com', platform: 'android' }),
    );
  });

  it('throws structured ApiError when backend returns non-2xx error JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          code: 'RATE_LIMITED',
          message: 'Too many requests',
          details: { retryAfter: 60 },
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    let caught: unknown;
    try {
      await apiRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'a@b.com', password: 'x', keepMeSignedIn: false },
      });
    } catch (error) {
      caught = error;
    }

    expect(isApiError(caught)).toBe(true);
    const apiErr = caught as ApiError;
    expect(apiErr.status).toBe(429);
    expect(apiErr.code).toBe('RATE_LIMITED');
    expect(apiErr.message).toBe('Too many requests');
    expect(apiErr.details).toEqual({ retryAfter: 60 });
  });

  it('builds CSV export URL and unwraps listSubscribers response', async () => {
    expect(
      getExportSubscribersCsvUrl({ tab: 'invited', ids: ['abc', 'def'] }),
    ).toBe('/api/v1/admin/subscribers/export?tab=invited&ids=abc%2Cdef');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            metrics: {
              totalSignups: 1,
              todaySignups: 1,
              waitlistCount: 1,
              partnerCount: 0,
              invitedCount: 0,
            },
            tabCounts: { all: 1, waitlist: 1, partners: 0, invited: 0 },
            pagination: { page: 1, limit: 7, total: 1, totalPages: 1 },
            rows: [],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const data = await listSubscribers({ tab: 'waitlist', page: 1 });
    expect(data.metrics.totalSignups).toBe(1);
  });
});
