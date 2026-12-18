import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { AppError } from '../../src/utils/AppError.js';
import { catchAsync } from '../../src/utils/catchAsync.js';

describe('parseEnv & core utils', () => {
  it('rejects missing JWT_ACCESS_SECRET or short secrets', () => {
    expect(() =>
      parseEnv({ NODE_ENV: 'test', PORT: '5000' } as NodeJS.ProcessEnv),
    ).toThrow();

    expect(() =>
      parseEnv({
        NODE_ENV: 'test',
        PORT: '5000',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
        CLIENT_ORIGIN: 'http://localhost:5173',
        JWT_ACCESS_SECRET: 'too-short',
        JWT_REFRESH_SECRET: 'b'.repeat(32),
        EMAIL_FROM: 'waitlist@smackgym.co.uk',
      } as NodeJS.ProcessEnv),
    ).toThrow();
  });

  it('parses comma-separated ADMIN_ALLOWED_DOMAINS and CLIENT_ORIGIN into trimmed arrays', () => {
    const cfg = parseEnv({
      NODE_ENV: 'test',
      PORT: '5000',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
      CLIENT_ORIGIN: 'http://localhost:5173, https://smackgym.co.uk ',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      ADMIN_ALLOWED_DOMAINS: 'SmackGym.co.uk, ops.smackgym.co.uk ',
      EMAIL_FROM: 'waitlist@smackgym.co.uk',
    } as NodeJS.ProcessEnv);

    expect(cfg.port).toBe(5000);
    expect(cfg.cookieSecure).toBe('auto');
    expect(cfg.inviteResendCooldownMinutes).toBe(10);
    expect(cfg.allowedAdminDomains).toEqual(['smackgym.co.uk', 'ops.smackgym.co.uk']);
    expect(cfg.clientOriginList).toEqual([
      'http://localhost:5173',
      'https://smackgym.co.uk',
    ]);

    const forced = parseEnv({
      NODE_ENV: 'production',
      PORT: '5000',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/smackgym',
      CLIENT_ORIGIN: 'https://smackgym.co.uk',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      COOKIE_SECURE: 'true',
      EMAIL_FROM: 'waitlist@smackgym.co.uk',
    } as NodeJS.ProcessEnv);
    expect(forced.cookieSecure).toBe('true');

    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        PORT: '5000',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
        CLIENT_ORIGIN: 'https://smackgym.co.uk',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
        JWT_REFRESH_SECRET: 'b'.repeat(32),
        COOKIE_SECURE: 'invalid',
        EMAIL_FROM: 'waitlist@smackgym.co.uk',
      } as NodeJS.ProcessEnv),
    ).toThrow();
  });

  it('creates operational AppError and forwards async rejection in catchAsync', async () => {
    const details = [{ path: 'email', message: 'Invalid email' }];
    const err = new AppError('Invalid input', 422, 'VALIDATION_ERROR', details);

    expect(err).toBeInstanceOf(Error);
    expect(err.statusCode).toBe(422);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toEqual(details);
    expect(err.isOperational).toBe(true);

    let forwarded: unknown;
    const handler = catchAsync(async () => {
      throw err;
    });
    await handler({} as never, {} as never, (e) => {
      forwarded = e;
    });

    expect(forwarded).toBe(err);
  });
});
