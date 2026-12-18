import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { AdminUserModel } from '../../src/models/AdminUser.model.js';
import {
  CREATE_ADMIN_USAGE,
  parseCreateAdminArgs,
  upsertAdminAccount,
} from '../../src/scripts/adminProvisioning.js';
import { loginWithPassword } from '../../src/services/auth.service.js';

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

describe('createAdmin CLI parser & provisioning service', () => {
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

  it('parses CLI flags (--flag value, --flag=value, short aliases, and env fallback)', () => {
    const parsed = parseCreateAdminArgs(
      [
        '--email',
        'ops@smackgym.co.uk',
        '-n',
        'Bishal Ops',
        '--role=ops_admin',
        '-p',
        'StrongPass1234',
      ],
      {},
    );

    expect(parsed).toEqual({
      help: false,
      email: 'ops@smackgym.co.uk',
      fullName: 'Bishal Ops',
      role: 'ops_admin',
      password: 'StrongPass1234',
    });

    const helpParsed = parseCreateAdminArgs(['--help'], {});
    expect(helpParsed.help).toBe(true);
    expect(CREATE_ADMIN_USAGE).toContain('npm run create:admin');

    expect(() => parseCreateAdminArgs(['--unknown'], {})).toThrow(
      /Unknown option/i,
    );
    expect(() => parseCreateAdminArgs(['--email'], {})).toThrow(
      /Missing value/i,
    );
  });

  it('creates an active admin user with hashed password and allows immediate login', async () => {
    const created = await upsertAdminAccount({
      email: '  Founder@SmackGym.CO.UK  ',
      password: 'VeryStrongPassword#2026',
      fullName: 'Maya Torres',
      role: 'super_admin',
    });

    expect(created.action).toBe('created');
    expect(created.email).toBe('founder@smackgym.co.uk');
    expect(created.initials).toBe('MT');
    expect(created.role).toBe('super_admin');

    const stored = await AdminUserModel.findOne({
      email: 'founder@smackgym.co.uk',
    }).select('+passwordHash');

    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toBe('VeryStrongPassword#2026');
    expect(
      await bcrypt.compare('VeryStrongPassword#2026', stored!.passwordHash!),
    ).toBe(true);

    const session = await loginWithPassword(
      {
        email: 'founder@smackgym.co.uk',
        password: 'VeryStrongPassword#2026',
        keepMeSignedIn: true,
      },
      testEnv,
    );

    expect(session.admin.email).toBe('founder@smackgym.co.uk');
    expect(session.admin.role).toBe('super_admin');
  });

  it('updates existing admin cleanly without creating duplicates and validates password strength', async () => {
    await upsertAdminAccount({
      email: 'ops@smackgym.co.uk',
      password: 'InitialPassword123!',
      fullName: 'Initial Name',
      role: 'ops_admin',
    });

    const updated = await upsertAdminAccount({
      email: 'ops@smackgym.co.uk',
      password: 'RotatedPassword456!',
      fullName: 'Updated Lead',
      role: 'super_admin',
    });

    expect(updated.action).toBe('updated');
    expect(updated.initials).toBe('UL');
    expect(updated.role).toBe('super_admin');
    expect(await AdminUserModel.countDocuments({})).toBe(1);

    await expect(
      upsertAdminAccount({
        email: 'ops@smackgym.co.uk',
        password: 'short',
      }),
    ).rejects.toThrow();
  });
});
