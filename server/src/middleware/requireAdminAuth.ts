import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { getEnv, type EnvConfig } from '../config/env.js';
import { AdminUserModel } from '../models/AdminUser.model.js';
import { AppError } from '../utils/AppError.js';
import {
  ACCESS_COOKIE_NAME,
  ACCESS_TOKEN_MAX_AGE_MS,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  verifyAccessToken,
  verifyRefreshToken,
  type AdminTokenPayload,
} from '../utils/jwt.js';

function resolveEnvConfig(req: Request): EnvConfig {
  const appLocals = req.app?.locals as { envConfig?: EnvConfig } | undefined;
  return appLocals?.envConfig ?? getEnv();
}

export function resolveCookieSecure(cfg: EnvConfig, req?: Request): boolean {
  if (cfg.cookieSecure === 'true') {
    return true;
  }
  if (cfg.cookieSecure === 'false') {
    return false;
  }
  if (req) {
    const forwardedProto =
      typeof req.get === 'function'
        ? req.get('x-forwarded-proto')
        : (req.headers?.['x-forwarded-proto'] as string | string[] | undefined);
    const rawProto = Array.isArray(forwardedProto)
      ? forwardedProto[0]
      : forwardedProto;
    const proto = rawProto?.split(',')[0]?.trim().toLowerCase();
    if (proto === 'https') {
      return true;
    }
    if (proto === 'http') {
      return false;
    }
    if (typeof req.secure === 'boolean') {
      return req.secure;
    }
  }
  return false;
}

export function buildCookieOptions(
  cfg: EnvConfig,
  maxAgeMs?: number,
  req?: Request,
): CookieOptions {
  return {
    httpOnly: true,
    secure: resolveCookieSecure(cfg, req),
    sameSite: 'lax',
    path: '/',
    ...(maxAgeMs !== undefined && { maxAge: maxAgeMs }),
  };
}

/**
 * Verifies HttpOnly staff session cookies and attaches active `req.adminUser`.
 */
export async function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cfg = resolveEnvConfig(req);
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const accessToken = cookies[ACCESS_COOKIE_NAME];
    const refreshToken = cookies[REFRESH_COOKIE_NAME];

    let payload: AdminTokenPayload | null = null;
    let refreshedFromRefreshCookie = false;

    if (accessToken) {
      try {
        payload = verifyAccessToken(accessToken, cfg.jwtAccessSecret);
      } catch {
        payload = null;
      }
    }

    if (!payload && refreshToken) {
      payload = verifyRefreshToken(refreshToken, cfg.jwtRefreshSecret);
      refreshedFromRefreshCookie = true;
    }

    if (!payload) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }

    const admin = await AdminUserModel.findById(payload.sub)
      .select('email fullName initials role isActive')
      .lean();

    if (!admin) {
      throw new AppError('Staff account not found', 401, 'UNAUTHENTICATED');
    }

    if (!admin.isActive) {
      throw new AppError('Staff account is disabled', 403, 'ACCOUNT_DISABLED');
    }

    if (refreshedFromRefreshCookie && typeof res?.cookie === 'function') {
      const nextAccess = signAccessToken(
        {
          sub: admin._id.toString(),
          email: admin.email,
          role: admin.role,
          rememberMe: payload.rememberMe,
        },
        cfg.jwtAccessSecret,
      );
      res.cookie(
        ACCESS_COOKIE_NAME,
        nextAccess,
        buildCookieOptions(
          cfg,
          payload.rememberMe ? ACCESS_TOKEN_MAX_AGE_MS : undefined,
          req,
        ),
      );
    }

    req.adminUser = {
      id: admin._id.toString(),
      email: admin.email,
      fullName: admin.fullName,
      initials: admin.initials,
      role: admin.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}
