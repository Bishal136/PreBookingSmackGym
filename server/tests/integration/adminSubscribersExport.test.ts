import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { AdminUserModel } from '../../src/models/AdminUser.model.js';
import { SubscriberModel } from '../../src/models/Subscriber.model.js';
import { escapeCsvCell, rowsToSafeCsv } from '../../src/utils/csvSafe.js';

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

describe('Admin Subscribers Copy Emails & Formula-Safe CSV Export (P04B)', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([
      SubscriberModel.syncIndexes(),
      AdminUserModel.syncIndexes(),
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
    ]);
  });

  it('rejects unauthenticated requests to /api/v1/admin/subscribers endpoints with 401', async () => {
    const app = createApp(testEnv);

    const listRes = await request(app).get('/api/v1/admin/subscribers');
    const emailsRes = await request(app).get('/api/v1/admin/subscribers/emails');
    const exportRes = await request(app).get('/api/v1/admin/subscribers/export');

    expect(listRes.status).toBe(401);
    expect(emailsRes.status).toBe(401);
    expect(exportRes.status).toBe(401);
  });

  it('neutralizes CSV formula-injection prefixes (=, +, -, @, \\t, \\r) and applies RFC-4180 quoting', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvCell('+1234')).toBe("'+1234");
    expect(escapeCsvCell('-1+1')).toBe("'-1+1");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(escapeCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(escapeCsvCell('plain@smackgym.co.uk')).toBe('plain@smackgym.co.uk');
    expect(escapeCsvCell(null)).toBe('');

    const csv = rowsToSafeCsv(['Email', 'Note'], [['=HYPERLINK("x")', 'ok, fine']]);
    expect(csv).toBe('Email,Note\r\n"\'=HYPERLINK(""x"")","ok, fine"');
  });

  it('returns selected emails when ?ids is passed and filtered emails when omitted', async () => {
    await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'SmackAdmin#2026',
      role: 'super_admin',
    });

    const [s1, s2, s3] = await SubscriberModel.create([
      {
        email: 'daniel.harris@gmail.com',
        recordType: 'waitlist',
        subscriberType: 'waitlist',
        accessTarget: 'both',
        sourceSection: 'hero_waitlist',
      },
      {
        email: 'h.patel@lboro.ac.uk',
        recordType: 'partner_pilot',
        subscriberType: 'university_pilot',
        accessTarget: '100_plus',
        sourceSection: 'partner_pilot',
      },
      {
        email: 'jack.oconnor@icloud.com',
        recordType: 'waitlist',
        subscriberType: 'waitlist',
        accessTarget: 'web',
        sourceSection: 'hero_waitlist',
      },
    ]);

    const app = createApp(testEnv);
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/login').send({
      email: 'bishal@smackgym.co.uk',
      password: 'SmackAdmin#2026',
    });

    const selectedRes = await agent.get(
      `/api/v1/admin/subscribers/emails?ids=${s1!._id.toString()},${s3!._id.toString()}`,
    );
    expect(selectedRes.status).toBe(200);
    expect(selectedRes.body.data.emails).toEqual(
      expect.arrayContaining(['daniel.harris@gmail.com', 'jack.oconnor@icloud.com']),
    );
    expect(selectedRes.body.data.emails).toHaveLength(2);

    const filteredRes = await agent.get(
      '/api/v1/admin/subscribers/emails?tab=partners',
    );
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.emails).toEqual([s2!.email]);

    const listRes = await agent.get('/api/v1/admin/subscribers?tab=all&page=1&limit=7');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.metrics.totalSignups).toBe(3);
  });

  it('streams RFC-4180 formula-safe CSV on GET /api/v1/admin/subscribers/export', async () => {
    await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'SmackAdmin#2026',
      role: 'ops_admin',
    });

    await SubscriberModel.create([
      {
        email: '=evil+calc@example.com',
        recordType: 'waitlist',
        subscriberType: 'waitlist',
        accessTarget: 'android',
        sourceSection: 'hero_waitlist',
      },
      {
        email: 'h.patel@lboro.ac.uk',
        recordType: 'partner_pilot',
        subscriberType: 'university_pilot',
        accessTarget: '100_plus',
        sourceSection: 'partner_pilot',
        status: 'invited',
      },
    ]);

    const app = createApp(testEnv);
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/login').send({
      email: 'bishal@smackgym.co.uk',
      password: 'SmackAdmin#2026',
    });

    const exportRes = await agent.get('/api/v1/admin/subscribers/export');
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toMatch(/text\/csv;\s*charset=utf-8/i);
    expect(exportRes.headers['content-disposition']).toBe(
      'attachment; filename="smackgym-subscribers.csv"',
    );

    const lines = exportRes.text.split('\r\n');
    expect(lines[0]).toBe('Email,Type,Access,Joined,Status,UK University');
    expect(exportRes.text).toContain("'=evil+calc@example.com");
    expect(exportRes.text).toContain('h.patel@lboro.ac.uk,University pilot,100+ seats,');
    expect(exportRes.text).toContain(',Invited,Yes');
  });
});
