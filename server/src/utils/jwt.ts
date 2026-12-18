import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import type { AdminRole } from '../models/AdminUser.model.js';
import { AppError } from './AppError.js';

export const ACCESS_COOKIE_NAME = 'smackgym_access';
export const REFRESH_COOKIE_NAME = 'smackgym_refresh';
export const ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000;
export const REFRESH_TOKEN_PERSISTENT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export interface AdminTokenPayload {
  sub: string;
  role: AdminRole;
  email: string;
  rememberMe?: boolean;
}

export function signAccessToken(
  payload: AdminTokenPayload,
  secret = getEnv().jwtAccessSecret,
): string {
  return jwt.sign(
    {
      sub: payload.sub,
      role: payload.role,
      email: payload.email,
      ...(payload.rememberMe !== undefined && { rememberMe: payload.rememberMe }),
    },
    secret,
    { expiresIn: '15m' },
  );
}

export function signRefreshToken(
  payload: AdminTokenPayload,
  rememberMe: boolean,
  secret = getEnv().jwtRefreshSecret,
): string {
  return jwt.sign(
    {
      sub: payload.sub,
      role: payload.role,
      email: payload.email,
      rememberMe,
    },
    secret,
    { expiresIn: rememberMe ? '14d' : '12h' },
  );
}

function verifyToken(
  token: string,
  secret: string,
  errorMessage: string,
): AdminTokenPayload {
  try {
    const decoded = jwt.verify(token, secret);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new AppError(errorMessage, 401, 'UNAUTHENTICATED');
    }
    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role as AdminRole,
      ...(typeof decoded.rememberMe === 'boolean' && {
        rememberMe: decoded.rememberMe,
      }),
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(errorMessage, 401, 'UNAUTHENTICATED');
  }
}

export function verifyAccessToken(
  token: string,
  secret = getEnv().jwtAccessSecret,
): AdminTokenPayload {
  return verifyToken(token, secret, 'Invalid or expired access session');
}

export function verifyRefreshToken(
  token: string,
  secret = getEnv().jwtRefreshSecret,
): AdminTokenPayload {
  return verifyToken(token, secret, 'Invalid or expired refresh session');
}
