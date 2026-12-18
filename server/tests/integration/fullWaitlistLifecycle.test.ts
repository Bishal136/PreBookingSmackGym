import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { AdminUserModel } from '../../src/models/AdminUser.model.js';
import { InviteLogModel } from '../../src/models/InviteLog.model.js';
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
  INVITE_RESEND_COOLDOWN_MINUTES: '10',
} as NodeJS.ProcessEnv);

describe('Full Waitlist & Admin Console End-to-End Lifecycle (RowHeader · 01)', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([
      SubscriberModel.syncIndexes(),
      AdminUserModel.syncIndexes(),
      InviteLogModel.syncIndexes(),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      SubscriberModel.deleteMany({}),
      AdminUserModel.deleteMany({}),
      InviteLogModel.deleteMany({}),
    ]);
    invalidateStatsCache();
  });

  it('completes public waitlist + partner intake, admin gate login, invite, copy/export, and sign-out', async () => {
    await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'SmackAdmin#2026',
      role: 'super_admin',
    });

    const sendEmail = vi.fn().mockResolvedValue({ messageId: 'e2e-msg-1' });
    const app = createApp(testEnv, { emailAdapter: { sendEmail } });

    // 1. Public athlete subscribes (P04 Hero form)
    const athleteRes = await request(app)
      .post('/api/v1/waitlist/subscribe')
      .send({ email: 'daniel.harris@gmail.com', platform: 'both' });
    expect(athleteRes.status).toBe(201);

    // 2. University coach submits partner pilot (P04 Section 06 form)
    const uniRes = await request(app)
      .post('/api/v1/waitlist/partner-pilot')
      .send({
        email: 'h.patel@lboro.ac.uk',
        organisationType: 'uk_university',
        rosterSize: '100_plus',
      });
    expect(uniRes.status).toBe(201);

    // 3. Public stats reflect queuedCount === 2 without PII
    const statsRes = await request(app).get('/api/v1/waitlist/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data).toEqual({ queuedCount: 2 });

    // 4. Unauthenticated access to admin dashboard fails (401)
    const unauthRes = await request(app).get('/api/v1/admin/subscribers');
    expect(unauthRes.status).toBe(401);

    // 5. Staff admin signs in (P04A)
    const adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: 'bishal@smackgym.co.uk',
      password: 'SmackAdmin#2026',
      keepMeSignedIn: true,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.initials).toBe('BH');

    // 6. Dashboard lists both rows & accurate KPIs (P04B)
    const dashRes = await adminAgent.get('/api/v1/admin/subscribers');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.metrics).toMatchObject({
      totalSignups: 2,
      todaySignups: 2,
      waitlistCount: 1,
      partnerCount: 1,
      invitedCount: 0,
    });
    expect(dashRes.body.data.rows).toHaveLength(2);

    const athleteRow = dashRes.body.data.rows.find(
      (r: { email: string }) => r.email === 'daniel.harris@gmail.com',
    ) as { id: string } | undefined;
    expect(athleteRow).toBeDefined();

    // 7. Staff invites athlete, filters ?tab=invited, copies emails, and exports CSV
    const inviteRes = await adminAgent.post(
      `/api/v1/admin/subscribers/${athleteRow!.id}/invite`,
    );
    expect(inviteRes.status).toBe(200);
    expect(inviteRes.body.data.status).toBe('invited');
    expect(sendEmail).toHaveBeenCalledTimes(1);

    const invitedTabRes = await adminAgent.get(
      '/api/v1/admin/subscribers?tab=invited',
    );
    expect(invitedTabRes.status).toBe(200);
    expect(invitedTabRes.body.data.metrics.invitedCount).toBe(1);
    expect(invitedTabRes.body.data.rows).toHaveLength(1);
    expect(invitedTabRes.body.data.rows[0].email).toBe('daniel.harris@gmail.com');

    const copyRes = await adminAgent.get(
      '/api/v1/admin/subscribers/emails?tab=invited',
    );
    expect(copyRes.status).toBe(200);
    expect(copyRes.body.data.emails).toEqual(['daniel.harris@gmail.com']);

    const csvRes = await adminAgent.get(
      '/api/v1/admin/subscribers/export?tab=all',
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Email,Type,Access,Joined,Status,UK University');
    expect(csvRes.text).toContain('daniel.harris@gmail.com,Waitlist,Android + Web,');
    expect(csvRes.text).toContain('h.patel@lboro.ac.uk,University pilot,100+ seats,');

    // 8. Staff signs out and subsequent admin calls return 401
    const logoutRes = await adminAgent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterSignOutRes = await adminAgent.get('/api/v1/admin/subscribers');
    expect(afterSignOutRes.status).toBe(401);
  });
});
