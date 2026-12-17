import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../src/app.js';
import { disconnectDatabase, getDbReadyStateLabel } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { resendLimiter } from '../../src/middleware/rateLimiters.js';
import { redactSensitiveFields } from '../../src/middleware/requestLogger.js';
import { validateRequest } from '../../src/middleware/validateRequest.js';
import { AppError } from '../../src/utils/AppError.js';

function makeTestEnv(nodeEnv: 'test' | 'production' = 'test') {
  return parseEnv({
    NODE_ENV: nodeEnv,
    PORT: '5000',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
    CLIENT_ORIGIN: 'http://localhost:5173',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
    ADMIN_ALLOWED_DOMAINS: 'smackgym.co.uk',
    EMAIL_FROM: 'waitlist@smackgym.co.uk',
  } as NodeJS.ProcessEnv);
}

describe('Express app shell, health & security middleware', () => {
  it('returns 200 JSON from GET /api/v1/health with Helmet security headers', async () => {
    const app = createApp(makeTestEnv('test'));
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
    expect(res.body.dbState).toBe('disconnected');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('returns 404 JSON for unmatched /api/v1 routes', async () => {
    const app = createApp(makeTestEnv('test'));
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({
      success: false,
      code: 'NOT_FOUND',
      message: 'Route not found: GET /api/v1/does-not-exist',
    });
  });

  it('allows whitelisted CORS origin with credentials and omits header for unknown origin', async () => {
    const app = createApp(makeTestEnv('test'));

    const allowed = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const blocked = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('returns 422 VALIDATION_ERROR on invalid input and populates validated locals on success', async () => {
    const testApp = express();
    testApp.use(express.json());
    testApp.post(
      '/api/v1/validate-check',
      validateRequest({
        body: z.object({ email: z.string().trim().email() }),
        query: z.object({ page: z.coerce.number().int().min(1) }),
      }),
      (_req, res) => {
        res.status(200).json({ success: true, validated: res.locals.validated });
      },
    );
    testApp.use(errorHandler);

    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const invalid = await request(testApp)
        .post('/api/v1/validate-check?page=0')
        .send({ email: 'not-an-email' });

      expect(invalid.status).toBe(422);
      expect(invalid.body.success).toBe(false);
      expect(invalid.body.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(invalid.body.details)).toBe(true);
      expect(invalid.body.stack).toBeUndefined();

      const valid = await request(testApp)
        .post('/api/v1/validate-check?page=2')
        .send({ email: 'athlete@smackgym.co.uk' });

      expect(valid.status).toBe(200);
      expect(valid.body.validated.body).toEqual({ email: 'athlete@smackgym.co.uk' });
      expect(valid.body.validated.query).toEqual({ page: 2 });
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('returns 400 INVALID_JSON on malformed JSON payloads', async () => {
    const app = createApp(makeTestEnv('production'));
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('INVALID_JSON');
  });

  it('redacts sensitive fields in requestLogger and hides stack traces in production errorHandler', () => {
    const redacted = redactSensitiveFields({
      email: 'bishal@smackgym.co.uk',
      password: 'secret-password',
      authorization: 'Bearer abc',
      cookie: 'smackgym_access=xyz',
      tab: 'all',
    });

    expect(redacted).toEqual({
      email: '[REDACTED]',
      password: '[REDACTED]',
      authorization: '[REDACTED]',
      cookie: '[REDACTED]',
      tab: 'all',
    });

    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      errorHandler(
        new AppError('Unexpected failure', 500, 'INTERNAL_ERROR'),
        {} as never,
        { status } as never,
        vi.fn(),
      );
      expect(status).toHaveBeenCalledWith(500);
      expect(json).toHaveBeenCalledWith({
        success: false,
        code: 'INTERNAL_ERROR',
        message: 'Unexpected failure',
      });
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('validates route params and resolves disconnectDatabase safely when already disconnected', async () => {
    await expect(disconnectDatabase()).resolves.toBeUndefined();
    expect(getDbReadyStateLabel()).toBe('disconnected');

    const testApp = express();
    testApp.get(
      '/api/v1/items/:id',
      validateRequest({ params: z.object({ id: z.string().regex(/^[0-9a-f]{24}$/) }) }),
      (_req, res) => {
        res.status(200).json({ success: true, params: res.locals.validated?.params });
      },
    );
    testApp.use(errorHandler);

    const badParam = await request(testApp).get('/api/v1/items/bad-id');
    expect(badParam.status).toBe(422);
    expect(badParam.body.code).toBe('VALIDATION_ERROR');

    const validId = '507f1f77bcf86cd799439011';
    const goodParam = await request(testApp).get(`/api/v1/items/${validId}`);
    expect(goodParam.status).toBe(200);
    expect(goodParam.body.params).toEqual({ id: validId });
  });

  it('maps Mongoose duplicate key (409), CastError (400), and exposes stack only in development', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const originalEnv = process.env.NODE_ENV;

    try {
      process.env.NODE_ENV = 'production';
      const dupErr = Object.assign(new Error('E11000'), { code: 11000 });
      errorHandler(dupErr, {} as never, { status } as never, vi.fn());
      expect(status).toHaveBeenCalledWith(409);
      expect(json).toHaveBeenCalledWith({
        success: false,
        code: 'DUPLICATE_KEY',
        message: 'Duplicate resource',
      });

      const castErr = new Error('Cast to ObjectId failed');
      castErr.name = 'CastError';
      errorHandler(castErr, {} as never, { status } as never, vi.fn());
      expect(status).toHaveBeenCalledWith(400);
      expect(json).toHaveBeenCalledWith({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid identifier format',
      });

      process.env.NODE_ENV = 'development';
      errorHandler(new Error('Boom'), {} as never, { status } as never, vi.fn());
      expect(status).toHaveBeenCalledWith(500);
      const lastPayload = json.mock.calls.at(-1)?.[0] as Record<string, unknown>;
      expect(lastPayload.code).toBe('INTERNAL_ERROR');
      expect(typeof lastPayload.stack).toBe('string');
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('enforces JSON 429 RATE_LIMITED response on rateLimiters outside test mode', async () => {
    const testApp = express();
    testApp.post('/api/v1/limited', resendLimiter, (_req, res) => {
      res.status(200).json({ success: true });
    });

    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      for (let i = 0; i < 5; i += 1) {
        const ok = await request(testApp).post('/api/v1/limited');
        expect(ok.status).toBe(200);
      }
      const blocked = await request(testApp).post('/api/v1/limited');
      expect(blocked.status).toBe(429);
      expect(blocked.body.success).toBe(false);
      expect(blocked.body.code).toBe('RATE_LIMITED');
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });
});
