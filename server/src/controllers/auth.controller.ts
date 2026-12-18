import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import { getEnv, type EnvConfig } from '../config/env.js';
import {
  buildGoogleAuthUrl,
  verifyGoogleStaffCallback,
} from '../config/googleOAuth.js';
import {
  buildCookieOptions,
  resolveCookieSecure,
} from '../middleware/requireAdminAuth.js';
import {
  getAdminProfile,
  loginWithGoogleProfile,
  loginWithPassword,
  requestPasswordReset,
  type AuthSessionResult,
} from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import { catchAsync } from '../utils/catchAsync.js';
import {
  ACCESS_COOKIE_NAME,
  ACCESS_TOKEN_MAX_AGE_MS,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_PERSISTENT_MAX_AGE_MS,
} from '../utils/jwt.js';
import type { ForgotPasswordDto, LoginDto } from '../validators/auth.schema.js';

const OAUTH_STATE_COOKIE = 'smackgym_oauth_state';
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

function resolveEnvConfig(req: Request): EnvConfig {
  return (req.app.locals.envConfig as EnvConfig | undefined) ?? getEnv();
}

function getPrimaryClientOrigin(cfg: EnvConfig): string {
  return cfg.clientOriginList[0] ?? 'http://localhost:5173';
}

function setSessionCookies(
  res: Response,
  cfg: EnvConfig,
  session: AuthSessionResult,
  req?: Request,
): void {
  res.cookie(
    ACCESS_COOKIE_NAME,
    session.accessToken,
    buildCookieOptions(
      cfg,
      session.rememberMe ? ACCESS_TOKEN_MAX_AGE_MS : undefined,
      req,
    ),
  );
  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    buildCookieOptions(
      cfg,
      session.rememberMe ? REFRESH_TOKEN_PERSISTENT_MAX_AGE_MS : undefined,
      req,
    ),
  );
}

function clearSessionCookies(
  res: Response,
  cfg: EnvConfig,
  req?: Request,
): void {
  const clearOpts = buildCookieOptions(cfg, undefined, req);
  res.clearCookie(ACCESS_COOKIE_NAME, clearOpts);
  res.clearCookie(REFRESH_COOKIE_NAME, clearOpts);
}

export const login = catchAsync(async (req: Request, res: Response) => {
  const cfg = resolveEnvConfig(req);
  const dto = (res.locals.validated?.body ?? req.body) as LoginDto;
  const session = await loginWithPassword(dto, cfg);

  setSessionCookies(res, cfg, session, req);
  res.status(200).json({
    success: true,
    data: session.admin,
  });
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const cfg = resolveEnvConfig(req);
  clearSessionCookies(res, cfg, req);
  res.status(200).json({
    success: true,
    message: 'Signed out',
  });
});

export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  const cfg = resolveEnvConfig(req);
  const dto = (res.locals.validated?.body ?? req.body) as ForgotPasswordDto;
  await requestPasswordReset(dto.email, cfg, req.app.locals.emailAdapter);

  res.status(200).json({
    success: true,
    message:
      'If an active staff account exists for that email, reset instructions have been sent.',
  });
});

export const me = catchAsync(async (req: Request, res: Response) => {
  if (!req.adminUser) {
    throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
  }
  const profile = await getAdminProfile(req.adminUser.id);
  res.status(200).json({
    success: true,
    data: profile,
  });
});

export const startGoogleAuth = catchAsync(async (req: Request, res: Response) => {
  const cfg = resolveEnvConfig(req);
  const state = randomBytes(24).toString('hex');
  const authUrl = buildGoogleAuthUrl(state, cfg);

  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: resolveCookieSecure(cfg, req),
    sameSite: 'lax',
    path: '/api/v1/auth/google',
    maxAge: OAUTH_STATE_MAX_AGE_MS,
  });

  res.redirect(302, authUrl);
});

export const handleGoogleCallback = catchAsync(
  async (req: Request, res: Response) => {
    const cfg = resolveEnvConfig(req);
    const primaryOrigin = getPrimaryClientOrigin(cfg);
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const expectedState = cookies[OAUTH_STATE_COOKIE];
    const queryState =
      typeof req.query.state === 'string' ? req.query.state : undefined;
    const code = typeof req.query.code === 'string' ? req.query.code : undefined;

    res.clearCookie(OAUTH_STATE_COOKIE, {
      httpOnly: true,
      secure: resolveCookieSecure(cfg, req),
      sameSite: 'lax',
      path: '/api/v1/auth/google',
    });

    if (!expectedState || !queryState || expectedState !== queryState || !code) {
      res.redirect(302, `${primaryOrigin}/admin/login?error=unauthorized`);
      return;
    }

    try {
      const profile = await verifyGoogleStaffCallback(code, cfg);
      const session = await loginWithGoogleProfile(profile, cfg);
      setSessionCookies(res, cfg, session, req);
      res.redirect(302, `${primaryOrigin}/admin/waitlist`);
    } catch {
      res.redirect(302, `${primaryOrigin}/admin/login?error=unauthorized`);
    }
  },
);
