import { rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

function createJsonLimiter(
  windowMs: number,
  limit: number,
  message: string,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        message,
      });
    },
  });
}

export const publicIntakeLimiter = createJsonLimiter(
  FIFTEEN_MINUTES_MS,
  20,
  'Too many waitlist submissions from this IP. Please try again shortly.',
);

export const authStrictLimiter = createJsonLimiter(
  FIFTEEN_MINUTES_MS,
  10,
  'Too many authentication attempts. Please wait before trying again.',
);

export const resendLimiter = createJsonLimiter(
  FIFTEEN_MINUTES_MS,
  5,
  'Too many invite resend requests. Please wait before retrying.',
);
