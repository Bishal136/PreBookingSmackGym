import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import type { EmailAdapter } from '../../src/integrations/email.adapter.js';
import { AdminUserModel } from '../../src/models/AdminUser.model.js';
import { InviteLogModel } from '../../src/models/InviteLog.model.js';
import { SubscriberModel } from '../../src/models/Subscriber.model.js';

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

async function setupAuthedAgent(emailAdapter: EmailAdapter) {
  const admin = await AdminUserModel.create({
    email: 'bishal@smackgym.co.uk',
    fullName: 'Bishal Hasan',
    passwordHash: 'SmackAdmin#2026',
    role: 'super_admin',
  });

  const app = createApp(testEnv, { emailAdapter });
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/login').send({
    email: 'bishal@smackgym.co.uk',
    password: 'SmackAdmin#2026',
  });

  return { admin, agent };
}

describe('Admin Invite & Resend Workflow + InviteLog Audit (P04B)', () => {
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
  });

  it('invites a waiting subscriber, updates Subscriber fields, writes InviteLog, and sends 1 email', async () => {
    const sendEmail = vi.fn().mockResolvedValue({ messageId: 'resend-msg-101' });
    const { admin, agent } = await setupAuthedAgent({ sendEmail });

    const subscriber = await SubscriberModel.create({
      email: 'daniel.harris@gmail.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'both',
      sourceSection: 'hero_waitlist',
    });

    const res = await agent.post(
      `/api/v1/admin/subscribers/${subscriber._id.toString()}/invite`,
    );

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      subscriberId: subscriber._id.toString(),
      email: 'daniel.harris@gmail.com',
      status: 'invited',
      inviteCount: 1,
      messageId: 'resend-msg-101',
    });

    const updated = await SubscriberModel.findById(subscriber._id).lean();
    expect(updated?.status).toBe('invited');
    expect(updated?.inviteCount).toBe(1);
    expect(updated?.invitedAt).not.toBeNull();
    expect(updated?.lastInviteSentAt).not.toBeNull();
    expect(updated?.invitedBy?.toString()).toBe(admin._id.toString());

    const logs = await InviteLogModel.find({ subscriberId: subscriber._id }).lean();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      action: 'invite',
      status: 'sent',
      providerMessageId: 'resend-msg-101',
    });
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('allows only one email dispatch when two concurrent invite requests race on a waiting subscriber', async () => {
    const sendEmail = vi.fn().mockResolvedValue({ messageId: 'resend-msg-race' });
    const { agent } = await setupAuthedAgent({ sendEmail });

    const subscriber = await SubscriberModel.create({
      email: 'h.patel@lboro.ac.uk',
      recordType: 'partner_pilot',
      subscriberType: 'university_pilot',
      accessTarget: '100_plus',
      sourceSection: 'partner_pilot',
    });

    const url = `/api/v1/admin/subscribers/${subscriber._id.toString()}/invite`;
    const [resA, resB] = await Promise.all([agent.post(url), agent.post(url)]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const loser = resA.status === 409 ? resA : resB;
    expect(loser.body.code).toBe('ALREADY_INVITED');
    expect(sendEmail).toHaveBeenCalledTimes(1);

    const logs = await InviteLogModel.find({ subscriberId: subscriber._id }).lean();
    expect(logs).toHaveLength(1);
  });

  it('rejects resend on a waiting subscriber with 409 NOT_YET_INVITED', async () => {
    const sendEmail = vi.fn().mockResolvedValue({ messageId: 'unused' });
    const { agent } = await setupAuthedAgent({ sendEmail });

    const subscriber = await SubscriberModel.create({
      email: 'sophie.turner92@outlook.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'android',
      sourceSection: 'hero_waitlist',
    });

    const res = await agent.post(
      `/api/v1/admin/subscribers/${subscriber._id.toString()}/resend`,
    );

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NOT_YET_INVITED');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('allows resend after cooldown expires and blocks rapid repeat resend with 429 RESEND_COOLDOWN', async () => {
    const sendEmail = vi.fn().mockResolvedValue({ messageId: 'resend-msg-202' });
    const { agent } = await setupAuthedAgent({ sendEmail });

    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60_000);
    const subscriber = await SubscriberModel.create({
      email: 'tom.reid@reidcoaching.co.uk',
      recordType: 'partner_pilot',
      subscriberType: 'coach_pilot',
      accessTarget: '25_100',
      sourceSection: 'partner_pilot',
      status: 'invited',
      inviteCount: 1,
      invitedAt: fifteenMinutesAgo,
      lastInviteSentAt: fifteenMinutesAgo,
    });

    const resendUrl = `/api/v1/admin/subscribers/${subscriber._id.toString()}/resend`;

    const firstResend = await agent.post(resendUrl);
    expect(firstResend.status).toBe(200);
    expect(firstResend.body.data.inviteCount).toBe(2);
    expect(sendEmail).toHaveBeenCalledTimes(1);

    const logs = await InviteLogModel.find({ subscriberId: subscriber._id }).lean();
    expect(logs).toHaveLength(1);
    expect(logs[0]?.action).toBe('resend');

    const immediateSecond = await agent.post(resendUrl);
    expect(immediateSecond.status).toBe(429);
    expect(immediateSecond.body.code).toBe('RESEND_COOLDOWN');
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('rolls back subscriber waiting state and records failed InviteLog if email dispatch fails', async () => {
    const sendEmail = vi.fn().mockRejectedValue(new Error('Provider down'));
    const { agent } = await setupAuthedAgent({ sendEmail });

    const subscriber = await SubscriberModel.create({
      email: 'fail.case@example.com',
      recordType: 'waitlist',
      subscriberType: 'waitlist',
      accessTarget: 'web',
      sourceSection: 'hero_waitlist',
    });

    const res = await agent.post(
      `/api/v1/admin/subscribers/${subscriber._id.toString()}/invite`,
    );

    expect(res.status).toBe(502);
    expect(res.body.code).toBe('EMAIL_DISPATCH_FAILED');

    const rolledBack = await SubscriberModel.findById(subscriber._id).lean();
    expect(rolledBack?.status).toBe('waiting');
    expect(rolledBack?.inviteCount).toBe(0);
    expect(rolledBack?.invitedAt).toBeNull();
    expect(rolledBack?.lastInviteSentAt).toBeNull();

    const logs = await InviteLogModel.find({ subscriberId: subscriber._id }).lean();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ action: 'invite', status: 'failed' });
  });

  it('rejects malformed ObjectId params with 422 VALIDATION_ERROR', async () => {
    const sendEmail = vi.fn();
    const { agent } = await setupAuthedAgent({ sendEmail });

    const res = await agent.post('/api/v1/admin/subscribers/not-an-id/invite');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
