import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import type { EmailAdapter } from '../../src/integrations/email.adapter.js';
import { AdminUserModel } from '../../src/models/AdminUser.model.js';
import {
  loginWithGoogleProfile,
  requestPasswordReset,
} from '../../src/services/auth.service.js';

let mongoServer: MongoMemoryServer;

const testEnv = parseEnv({
  NODE_ENV: 'test',
  PORT: '5000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  GOOGLE_CLIENT_ID: 'test-google-client-id',
  GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
  GOOGLE_CALLBACK_URL: 'http://localhost:5000/api/v1/auth/google/callback',
  ADMIN_ALLOWED_DOMAINS: 'smackgym.co.uk',
  EMAIL_FROM: 'waitlist@smackgym.co.uk',
} as NodeJS.ProcessEnv);

describe('Admin Auth & Google Workspace SSO (P04A)', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await AdminUserModel.syncIndexes();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await AdminUserModel.deleteMany({});
  });

  it('logs in staff with keepMeSignedIn=true using persistent HttpOnly cookies and returns profile', async () => {
    await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'SmackAdmin#2026',
      role: 'super_admin',
    });

    const app = createApp(testEnv);
    const agent = request.agent(app);

    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'Bishal@SmackGym.co.uk',
      password: 'SmackAdmin#2026',
      keepMeSignedIn: true,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data).toMatchObject({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      initials: 'BH',
      role: 'super_admin',
    });

    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith('smackgym_access=') && c.includes('HttpOnly') && c.includes('SameSite=Lax'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('smackgym_refresh=') && c.includes('Max-Age=1209600'))).toBe(true);

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('bishal@smackgym.co.uk');
  });

  it('sets session-only cookies when keepMeSignedIn=false and clears session on logout', async () => {
    await AdminUserModel.create({
      email: 'ops@smackgym.co.uk',
      fullName: 'Ops Staff',
      passwordHash: 'OpsPass#2026',
      role: 'ops_admin',
    });

    const app = createApp(testEnv);
    const agent = request.agent(app);

    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'ops@smackgym.co.uk',
      password: 'OpsPass#2026',
      keepMeSignedIn: false,
    });

    expect(loginRes.status).toBe(200);
    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    for (const cookie of setCookies) {
      expect(cookie).not.toMatch(/Max-Age=/i);
      expect(cookie).not.toMatch(/Expires=/i);
    }

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('rejects wrong password with 401 and returns generic 200 on forgot-password without staff enumeration', async () => {
    await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'SmackAdmin#2026',
      role: 'super_admin',
    });

    const app = createApp(testEnv);
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'bishal@smackgym.co.uk',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.code).toBe('INVALID_CREDENTIALS');

    const sendMock = vi.fn().mockResolvedValue({ messageId: 'msg-1' });
    const mockAdapter: EmailAdapter = { sendEmail: sendMock };

    await requestPasswordReset('unknown@smackgym.co.uk', testEnv, mockAdapter);
    expect(sendMock).not.toHaveBeenCalled();

    await requestPasswordReset('bishal@smackgym.co.uk', testEnv, mockAdapter);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock.mock.calls[0]?.[0].to).toBe('bishal@smackgym.co.uk');

    const httpKnown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'bishal@smackgym.co.uk' });
    const httpUnknown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@example.com' });

    expect(httpKnown.status).toBe(200);
    expect(httpUnknown.status).toBe(200);
    expect(httpKnown.body).toEqual(httpUnknown.body);
  });

  it('enforces Google Workspace allowlist, verified email, active account, and links googleSubjectId', async () => {
    await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: null,
      role: 'super_admin',
      isActive: true,
    });
    await AdminUserModel.create({
      email: 'disabled@smackgym.co.uk',
      fullName: 'Disabled Staff',
      passwordHash: null,
      role: 'ops_admin',
      isActive: false,
    });

    // Unverified email rejected
    await expect(
      loginWithGoogleProfile(
        { email: 'bishal@smackgym.co.uk', emailVerified: false, sub: 'g-1' },
        testEnv,
      ),
    ).rejects.toMatchObject({ statusCode: 403, code: 'SSO_NOT_AUTHORIZED' });

    // Non-allowlisted domain rejected
    await expect(
      loginWithGoogleProfile(
        { email: 'outsider@gmail.com', emailVerified: true, sub: 'g-2' },
        testEnv,
      ),
    ).rejects.toMatchObject({ statusCode: 403, code: 'SSO_NOT_AUTHORIZED' });

    // Domain match but not provisioned in AdminUser rejected
    await expect(
      loginWithGoogleProfile(
        { email: 'unprovisioned@smackgym.co.uk', emailVerified: true, sub: 'g-3' },
        testEnv,
      ),
    ).rejects.toMatchObject({ statusCode: 403, code: 'SSO_NOT_AUTHORIZED' });

    // Disabled AdminUser rejected
    await expect(
      loginWithGoogleProfile(
        { email: 'disabled@smackgym.co.uk', emailVerified: true, sub: 'g-4' },
        testEnv,
      ),
    ).rejects.toMatchObject({ statusCode: 403, code: 'SSO_NOT_AUTHORIZED' });

    // Valid allowlisted active staff succeeds and binds googleSubjectId
    const ssoSession = await loginWithGoogleProfile(
      { email: 'Bishal@SmackGym.co.uk', emailVerified: true, sub: 'google-sub-123' },
      testEnv,
    );
    expect(ssoSession.admin.email).toBe('bishal@smackgym.co.uk');
    expect(ssoSession.accessToken.length).toBeGreaterThan(20);

    const updated = await AdminUserModel.findOne({ email: 'bishal@smackgym.co.uk' }).lean();
    expect(updated?.googleSubjectId).toBe('google-sub-123');
    expect(updated?.lastLoginAt).not.toBeNull();
  });

  it('redirects Google OAuth callback to login?error=unauthorized on missing/mismatched CSRF state', async () => {
    const app = createApp(testEnv);

    const initRes = await request(app).get('/api/v1/auth/google');
    expect(initRes.status).toBe(302);
    expect(initRes.headers.location).toContain('accounts.google.com');

    const badCallback = await request(app)
      .get('/api/v1/auth/google/callback?code=fake&state=wrong');
    expect(badCallback.status).toBe(302);
    expect(badCallback.headers.location).toBe('http://localhost:5173/admin/login?error=unauthorized');
  });
});
