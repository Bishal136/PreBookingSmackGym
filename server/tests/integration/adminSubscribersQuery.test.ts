import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SubscriberModel } from '../../src/models/Subscriber.model.js';
import { listSubscribers } from '../../src/services/adminSubscribers.service.js';
import { listSubscribersQuerySchema } from '../../src/validators/adminSubscribers.schema.js';

let mongoServer: MongoMemoryServer;

async function seedPenpotSubscribers() {
  const now = Date.now();
  const minute = 60_000;
  const yesterday = new Date(Date.now() - 36 * 60 * 60 * 1000);

  await SubscriberModel.create([
    {
      email: 'daniel.harris@gmail.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
      status: 'waiting',
      createdAt: new Date(now - 1 * minute),
    },
    {
      email: 'h.patel+test@lboro.ac.uk',
      recordType: 'partner_pilot',
      subscriberType: 'university_pilot',
      accessTarget: '100_plus',
      sourceSection: 'partner_pilot',
      status: 'waiting',
      createdAt: new Date(now - 2 * minute),
    },
    {
      email: 'tom.reid@reidcoaching.co.uk',
      recordType: 'partner_pilot',
      subscriberType: 'coach_pilot',
      accessTarget: '25_100',
      sourceSection: 'partner_pilot',
      status: 'invited',
      inviteCount: 1,
      invitedAt: new Date(now - 2 * minute),
      createdAt: new Date(now - 3 * minute),
    },
    {
      email: 'sophie.turner92@outlook.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'android',
      sourceSection: 'hero_waitlist',
      status: 'waiting',
      createdAt: yesterday,
    },
    {
      email: 'a.rahman@kcl.ac.uk',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
      status: 'invited',
      inviteCount: 1,
      invitedAt: yesterday,
      createdAt: new Date(yesterday.getTime() - 1 * minute),
    },
    {
      email: 'claire.hughes@northsidegym.uk',
      recordType: 'partner_pilot',
      subscriberType: 'club_pilot',
      accessTarget: '25_100',
      sourceSection: 'partner_pilot',
      status: 'waiting',
      createdAt: new Date(yesterday.getTime() - 2 * minute),
    },
    {
      email: 'jack.oconnor@icloud.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'web',
      sourceSection: 'hero_waitlist',
      status: 'waiting',
      createdAt: new Date(yesterday.getTime() - 3 * minute),
    },
    {
      email: 'eighth.athlete@gmail.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'android',
      sourceSection: 'hero_waitlist',
      status: 'waiting',
      createdAt: new Date(yesterday.getTime() - 4 * minute),
    },
  ]);
}

describe('Admin Subscribers Query & $facet Aggregation (P04B)', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await SubscriberModel.syncIndexes();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await SubscriberModel.deleteMany({});
  });

  it('returns global KPIs, tabCounts, newest-first 7-row page 1, and page 2 remainder', async () => {
    await seedPenpotSubscribers();
    const query1 = listSubscribersQuerySchema.parse({});
    const page1 = await listSubscribers(query1);

    expect(page1.metrics).toEqual({
      totalSignups: 8,
      todaySignups: 3,
      waitlistCount: 5,
      partnerCount: 3,
      invitedCount: 2,
    });
    expect(page1.tabCounts).toEqual({
      all: 8,
      waitlist: 5,
      partners: 3,
      invited: 2,
    });
    expect(page1.pagination).toEqual({
      page: 1,
      limit: 7,
      total: 8,
      totalPages: 2,
    });
    expect(page1.rows).toHaveLength(7);
    expect(page1.rows[0]?.email).toBe('daniel.harris@gmail.com');
    expect(page1.rows[6]?.email).toBe('jack.oconnor@icloud.com');

    const page2 = await listSubscribers(listSubscribersQuerySchema.parse({ page: '2' }));
    expect(page2.rows).toHaveLength(1);
    expect(page2.rows[0]?.email).toBe('eighth.athlete@gmail.com');
  });

  it('filters by tab (partners, invited) and platform (100_plus)', async () => {
    await seedPenpotSubscribers();

    const partners = await listSubscribers(
      listSubscribersQuerySchema.parse({ tab: 'partners' }),
    );
    expect(partners.pagination.total).toBe(3);
    expect(partners.rows.every((r) => r.recordType === 'partner_pilot')).toBe(true);

    const invited = await listSubscribers(
      listSubscribersQuerySchema.parse({ tab: 'invited' }),
    );
    expect(invited.pagination.total).toBe(2);
    expect(invited.rows.every((r) => r.status === 'invited')).toBe(true);

    const campus = await listSubscribers(
      listSubscribersQuerySchema.parse({ platform: '100_plus' }),
    );
    expect(campus.pagination.total).toBe(1);
    expect(campus.rows[0]?.email).toBe('h.patel+test@lboro.ac.uk');
  });

  it('escapes regex metacharacters in search queries safely', async () => {
    await seedPenpotSubscribers();

    const res = await listSubscribers(
      listSubscribersQuerySchema.parse({ search: 'h.patel+test@lboro' }),
    );
    expect(res.pagination.total).toBe(1);
    expect(res.rows[0]?.email).toBe('h.patel+test@lboro.ac.uk');

    // Metacharacters like .* must not act as wildcards
    const wildcard = await listSubscribers(
      listSubscribersQuerySchema.parse({ search: '.*' }),
    );
    expect(wildcard.pagination.total).toBe(0);
  });

  it('rejects out-of-range page and limit values in listSubscribersQuerySchema', () => {
    expect(() => listSubscribersQuerySchema.parse({ page: '0' })).toThrow();
    expect(() => listSubscribersQuerySchema.parse({ limit: '200' })).toThrow();
    expect(() => listSubscribersQuerySchema.parse({ tab: 'unknown' })).toThrow();
  });
});
