import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import {
  buildCookieOptions,
  requireAdminAuth,
} from '../../src/middleware/requireAdminAuth.js';
import { requireRole } from '../../src/middleware/requireRole.js';
import { AdminUserModel } from '../../src/models/AdminUser.model.js';
import { ACCESS_COOKIE_NAME, signAccessToken } from '../../src/utils/jwt.js';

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

describe('AdminUserModel, JWT & RBAC middleware', () => {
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

  it('hashes passwordHash with bcrypt (cost >= 12) and excludes passwordHash from default queries', async () => {
    const created = await AdminUserModel.create({
      email: 'Bishal@SmackGym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'StrongStaffPass!2026',
      role: 'super_admin',
    });

    expect(created.email).toBe('bishal@smackgym.co.uk');
    expect(created.initials).toBe('BH');

    const defaultFetch = await AdminUserModel.findById(created._id).lean();
    expect(defaultFetch).not.toBeNull();
    expect((defaultFetch as Record<string, unknown>).passwordHash).toBeUndefined();

    const withHash = await AdminUserModel.findById(created._id).select('+passwordHash');
    expect(withHash?.passwordHash).toBeTruthy();
    expect(withHash?.passwordHash).not.toBe('StrongStaffPass!2026');
    expect(bcrypt.getRounds(withHash!.passwordHash!)).toBeGreaterThanOrEqual(12);
    await expect(bcrypt.compare('StrongStaffPass!2026', withHash!.passwordHash!)).resolves.toBe(true);
  });

  it('rejects missing cookie (401), tampered JWT (401), and inactive admin accounts (403)', async () => {
    const admin = await AdminUserModel.create({
      email: 'ops@smackgym.co.uk',
      fullName: 'Ops Staff',
      passwordHash: 'OpsPass!2026',
      role: 'ops_admin',
      isActive: false,
    });

    const missingNext = vi.fn();
    await requireAdminAuth(
      { cookies: {}, app: { locals: { envConfig: testEnv } } } as never,
      {} as never,
      missingNext,
    );
    expect(missingNext.mock.calls[0]?.[0]).toMatchObject({
      statusCode: 401,
      code: 'UNAUTHENTICATED',
    });

    const tamperedNext = vi.fn();
    await requireAdminAuth(
      {
        cookies: { [ACCESS_COOKIE_NAME]: 'not.a.valid.jwt' },
        app: { locals: { envConfig: testEnv } },
      } as never,
      {} as never,
      tamperedNext,
    );
    expect(tamperedNext.mock.calls[0]?.[0]).toMatchObject({
      statusCode: 401,
      code: 'UNAUTHENTICATED',
    });

    const disabledToken = signAccessToken(
      { sub: admin._id.toString(), email: admin.email, role: admin.role },
      testEnv.jwtAccessSecret,
    );
    const disabledNext = vi.fn();
    await requireAdminAuth(
      {
        cookies: { [ACCESS_COOKIE_NAME]: disabledToken },
        app: { locals: { envConfig: testEnv } },
      } as never,
      {} as never,
      disabledNext,
    );
    expect(disabledNext.mock.calls[0]?.[0]).toMatchObject({
      statusCode: 403,
      code: 'ACCOUNT_DISABLED',
    });
  });

  it('attaches req.adminUser when active and enforces requireRole RBAC', async () => {
    const admin = await AdminUserModel.create({
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      passwordHash: 'StaffPass!2026',
      role: 'ops_admin',
      isActive: true,
    });

    const token = signAccessToken(
      { sub: admin._id.toString(), email: admin.email, role: admin.role },
      testEnv.jwtAccessSecret,
    );

    const req = {
      cookies: { [ACCESS_COOKIE_NAME]: token },
      app: { locals: { envConfig: testEnv } },
    } as Record<string, unknown>;
    const authNext = vi.fn();

    await requireAdminAuth(req as never, {} as never, authNext);
    expect(authNext).toHaveBeenCalledWith();
    expect(req.adminUser).toEqual({
      id: admin._id.toString(),
      email: 'bishal@smackgym.co.uk',
      fullName: 'Bishal Hasan',
      initials: 'BH',
      role: 'ops_admin',
    });

    const forbiddenNext = vi.fn();
    requireRole('super_admin')(req as never, {} as never, forbiddenNext);
    expect(forbiddenNext.mock.calls[0]?.[0]).toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
    });

    const allowedNext = vi.fn();
    requireRole('super_admin', 'ops_admin')(req as never, {} as never, allowedNext);
    expect(allowedNext).toHaveBeenCalledWith();
  });

  it('resolves cookie secure flag from COOKIE_SECURE and X-Forwarded-Proto', () => {
    const baseProdEnv = parseEnv({
      NODE_ENV: 'production',
      PORT: '5000',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
      CLIENT_ORIGIN: 'http://203.0.113.10',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      EMAIL_FROM: 'waitlist@smackgym.co.uk',
    } as NodeJS.ProcessEnv);

    expect(
      buildCookieOptions(baseProdEnv, 60_000, {
        secure: false,
        get: (h: string) =>
          h.toLowerCase() === 'x-forwarded-proto' ? 'http' : undefined,
      } as never).secure,
    ).toBe(false);

    expect(
      buildCookieOptions(baseProdEnv, 60_000, {
        secure: false,
        get: (h: string) =>
          h.toLowerCase() === 'x-forwarded-proto' ? 'https' : undefined,
      } as never).secure,
    ).toBe(true);

    expect(
      buildCookieOptions({ ...baseProdEnv, cookieSecure: 'true' }, 60_000, {
        secure: false,
      } as never).secure,
    ).toBe(true);

    expect(
      buildCookieOptions({ ...baseProdEnv, cookieSecure: 'false' }, 60_000, {
        secure: true,
        get: () => 'https',
      } as never).secure,
    ).toBe(false);
  });
});
