import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { SubscriberModel } from '../../src/models/Subscriber.model.js';
import { invalidateStatsCache } from '../../src/services/waitlist.service.js';

let mongoServer: MongoMemoryServer;

const testEnv = parseEnv({
  NODE_ENV: 'test',
  PORT: '5000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  ADMIN_ALLOWED_DOMAINS: 'smackgym.co.uk',
  EMAIL_FROM: 'waitlist@smackgym.co.uk',
} as NodeJS.ProcessEnv);

describe('Public Waitlist & Partner Pilot API', () => {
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
    invalidateStatsCache();
  });

  it('creates a new waitlist subscriber on POST /api/v1/waitlist/subscribe (201)', async () => {
    const app = createApp(testEnv);
    const res = await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: '  Daniel.Harris@GMAIL.com ', platform: 'both' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.message).toBe('string');

    const doc = await SubscriberModel.findOne({ email: 'daniel.harris@gmail.com' }).lean();
    expect(doc).not.toBeNull();
    expect(doc?.recordType).toBe('waitlist');
    expect(doc?.subscriberType).toBe('waitlist');
    expect(doc?.accessTarget).toBe('both');
    expect(doc?.sourceSection).toBe('hero_waitlist');
    expect(doc?.status).toBe('waiting');
  });

  it('updates accessTarget idempotently on duplicate waitlist subscribe (200) without exposing PII', async () => {
    const app = createApp(testEnv);
    const first = await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'daniel.harris@gmail.com', platform: 'both' });
    expect(first.status).toBe(201);

    const beforeDoc = await SubscriberModel.findOne({ email: 'daniel.harris@gmail.com' }).lean();

    const second = await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'DANIEL.HARRIS@gmail.com', platform: 'android' });

    expect(second.status).toBe(200);
    expect(second.body.success).toBe(true);
    expect(JSON.stringify(second.body)).not.toContain('daniel.harris@gmail.com');

    const afterDoc = await SubscriberModel.findOne({ email: 'daniel.harris@gmail.com' }).lean();
    expect(afterDoc?.accessTarget).toBe('android');
    expect(afterDoc?.createdAt.getTime()).toBe(beforeDoc?.createdAt.getTime());
    expect(afterDoc?.status).toBe('waiting');
  });

  it('creates partner pilot requests and flags .ac.uk university domains (201)', async () => {
    const app = createApp(testEnv);

    const uni = await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'h.patel@lboro.ac.uk',
        organisationType: 'uk_university',
        rosterSize: '100_plus',
      });
    expect(uni.status).toBe(201);
    expect(uni.body.success).toBe(true);

    const uniDoc = await SubscriberModel.findOne({ email: 'h.patel@lboro.ac.uk' }).lean();
    expect(uniDoc?.recordType).toBe('partner_pilot');
    expect(uniDoc?.subscriberType).toBe('university_pilot');
    expect(uniDoc?.accessTarget).toBe('100_plus');
    expect(uniDoc?.sourceSection).toBe('partner_pilot');
    expect(uniDoc?.ukAcDomain).toBe(true);

    await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'tom.reid@reidcoaching.co.uk',
        organisationType: 'solo_coach',
        rosterSize: '25_100',
      });
    const coachDoc = await SubscriberModel.findOne({
      email: 'tom.reid@reidcoaching.co.uk',
    }).lean();
    expect(coachDoc?.subscriberType).toBe('coach_pilot');
    expect(coachDoc?.ukAcDomain).toBe(false);

    await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'claire.hughes@northsidegym.uk',
        organisationType: 'gym_club',
        rosterSize: '1_25',
      });
    const clubDoc = await SubscriberModel.findOne({
      email: 'claire.hughes@northsidegym.uk',
    }).lean();
    expect(clubDoc?.subscriberType).toBe('club_pilot');
    expect(clubDoc?.accessTarget).toBe('1_25');
  });

  it('promotes an existing invited waitlist email to partner_pilot while preserving createdAt, status, and inviteCount', async () => {
    const invitedAt = new Date('2026-12-16T18:39:00.000Z');
    const existing = await SubscriberModel.create({
      email: 'a.rahman@kcl.ac.uk',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
      status: 'invited',
      inviteCount: 2,
      invitedAt,
      lastInviteSentAt: invitedAt,
    });

    const app = createApp(testEnv);
    const res = await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'a.rahman@kcl.ac.uk',
        organisationType: 'uk_university',
        rosterSize: '100_plus',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const promoted = await SubscriberModel.findOne({ email: 'a.rahman@kcl.ac.uk' }).lean();
    expect(promoted?.recordType).toBe('partner_pilot');
    expect(promoted?.subscriberType).toBe('university_pilot');
    expect(promoted?.accessTarget).toBe('100_plus');
    expect(promoted?.status).toBe('invited');
    expect(promoted?.inviteCount).toBe(2);
    expect(promoted?.createdAt.getTime()).toBe(existing.createdAt.getTime());

    // Subsequent hero waitlist submission must NOT downgrade partner_pilot back to waitlist
    const afterSubscribe = await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'a.rahman@kcl.ac.uk', platform: 'web' });
    expect(afterSubscribe.status).toBe(200);

    const preserved = await SubscriberModel.findOne({ email: 'a.rahman@kcl.ac.uk' }).lean();
    expect(preserved?.recordType).toBe('partner_pilot');
    expect(preserved?.subscriberType).toBe('university_pilot');
    expect(preserved?.accessTarget).toBe('100_plus');
  });

  it('returns aggregate-only stats and caches GET /api/v1/waitlist/stats for 60s', async () => {
    const app = createApp(testEnv);

    await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'one@example.com', platform: 'android' });
    await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'two@example.com', platform: 'web' });
    await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'three@lboro.ac.uk',
        organisationType: 'uk_university',
        rosterSize: '100_plus',
      });

    const stats1 = await request(app).get('/api/v1/waitlist/stats');
    expect(stats1.status).toBe(200);
    expect(stats1.body).toEqual({
      success: true,
      data: {
        queuedCount: 3,
      },
    });
    expect(JSON.stringify(stats1.body)).not.toContain('example.com');

    // Insert directly in DB without calling write route -> cached value stays 3
    await SubscriberModel.create({
      email: 'four@example.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
    });

    const statsCached = await request(app).get('/api/v1/waitlist/stats');
    expect(statsCached.body.data.queuedCount).toBe(3);

    invalidateStatsCache();
    const statsFresh = await request(app).get('/api/v1/waitlist/stats');
    expect(statsFresh.body.data.queuedCount).toBe(4);
  });

  it('rejects invalid waitlist and partner-pilot payloads with 422 VALIDATION_ERROR', async () => {
    const app = createApp(testEnv);

    const badWaitlist = await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'bad-email', platform: 'ios' });
    expect(badWaitlist.status).toBe(422);
    expect(badWaitlist.body.code).toBe('VALIDATION_ERROR');

    const badPilot = await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'coach@club.uk',
        organisationType: 'unknown_org',
        rosterSize: '5000',
      });
    expect(badPilot.status).toBe(422);
    expect(badPilot.body.code).toBe('VALIDATION_ERROR');
  });
});
