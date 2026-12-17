import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const SENSITIVE_KEYS = new Set([
  'password',
  'email',
  'cookie',
  'authorization',
  'token',
  'jwt',
  'refreshtoken',
  'accesstoken',
]);

/**
 * Recursively redacts PII and credential fields prior to structured logging.
 */
export function redactSensitiveFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveFields(item));
  }
  if (value !== null && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        output[key] = '[REDACTED]';
      } else {
        output[key] = redactSensitiveFields(entry);
      }
    }
    return output;
  }
  return value;
}

/**
 * Emits structured JSON request logs with sensitive fields redacted.
 */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const requestId = randomUUID();
  const startedAt = Date.now();
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    const payload = {
      level: 'info',
      requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
      query: redactSensitiveFields(req.query),
    };
    console.log(JSON.stringify(payload));
  });

  next();
}
