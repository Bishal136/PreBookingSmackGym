import dotenv from 'dotenv';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().trim().min(1, 'MONGODB_URI is required'),
  CLIENT_ORIGIN: z.string().trim().min(1, 'CLIENT_ORIGIN is required'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  GOOGLE_CLIENT_ID: z.string().trim().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(''),
  GOOGLE_CALLBACK_URL: z.string().trim().optional().default(''),
  ADMIN_ALLOWED_DOMAINS: z.string().optional().default('smackgym.co.uk'),
  COOKIE_SECURE: z.enum(['auto', 'true', 'false']).default('auto'),
  RESEND_API_KEY: z.string().trim().optional().default(''),
  EMAIL_FROM: z.string().trim().email('EMAIL_FROM must be a valid email address'),
  INVITE_RESEND_COOLDOWN_MINUTES: z.coerce.number().int().min(1).default(10),
});

export interface EnvConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  mongodbUri: string;
  clientOriginList: string[];
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  googleClientId: string;
  googleClientSecret: string;
  googleCallbackUrl: string;
  allowedAdminDomains: string[];
  cookieSecure: 'auto' | 'true' | 'false';
  resendApiKey: string;
  emailFrom: string;
  inviteResendCooldownMinutes: number;
}

function splitCsvList(raw: string, lowercase = false): string[] {
  return raw
    .split(',')
    .map((entry) => (lowercase ? entry.trim().toLowerCase() : entry.trim()))
    .filter((entry) => entry.length > 0);
}

/**
 * Validates and normalizes environment variables using the server Zod schema.
 */
export function parseEnv(raw: NodeJS.ProcessEnv = process.env): EnvConfig {
  const parsed = envSchema.parse(raw);
  const clientOriginList = splitCsvList(parsed.CLIENT_ORIGIN);
  if (clientOriginList.length === 0) {
    throw new Error('CLIENT_ORIGIN must contain at least one valid origin');
  }

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    mongodbUri: parsed.MONGODB_URI,
    clientOriginList,
    jwtAccessSecret: parsed.JWT_ACCESS_SECRET,
    jwtRefreshSecret: parsed.JWT_REFRESH_SECRET,
    googleClientId: parsed.GOOGLE_CLIENT_ID,
    googleClientSecret: parsed.GOOGLE_CLIENT_SECRET,
    googleCallbackUrl: parsed.GOOGLE_CALLBACK_URL,
    allowedAdminDomains: splitCsvList(parsed.ADMIN_ALLOWED_DOMAINS, true),
    cookieSecure: parsed.COOKIE_SECURE,
    resendApiKey: parsed.RESEND_API_KEY,
    emailFrom: parsed.EMAIL_FROM,
    inviteResendCooldownMinutes: parsed.INVITE_RESEND_COOLDOWN_MINUTES,
  };
}

let cachedEnv: EnvConfig | null = null;

/**
 * Loads `.env` once and returns the validated cached configuration.
 */
export function getEnv(): EnvConfig {
  if (!cachedEnv) {
    dotenv.config({ quiet: true });
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export const env: EnvConfig | undefined =
  process.env.NODE_ENV === 'test' ? undefined : getEnv();
