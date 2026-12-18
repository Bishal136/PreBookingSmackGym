import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { EnvConfig } from '../config/env.js';
import type { GoogleProfile } from '../config/googleOAuth.js';
import { createEmailAdapter, type EmailAdapter } from '../integrations/email.adapter.js';
import { AdminUserModel, type AdminRole } from '../models/AdminUser.model.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken, signRefreshToken } from '../utils/jwt.js';
import type { LoginDto } from '../validators/auth.schema.js';

export interface AdminProfileDto {
  id: string;
  email: string;
  fullName: string;
  initials: string;
  role: AdminRole;
}

export interface AuthSessionResult {
  admin: AdminProfileDto;
  accessToken: string;
  refreshToken: string;
  rememberMe: boolean;
}

function toAdminProfileDto(doc: {
  _id: { toString(): string };
  email: string;
  fullName: string;
  initials: string;
  role: AdminRole;
}): AdminProfileDto {
  return {
    id: doc._id.toString(),
    email: doc.email,
    fullName: doc.fullName,
    initials: doc.initials,
    role: doc.role,
  };
}

function buildSessionTokens(
  admin: AdminProfileDto,
  rememberMe: boolean,
  cfg: EnvConfig,
): AuthSessionResult {
  const payload = {
    sub: admin.id,
    email: admin.email,
    role: admin.role,
    rememberMe,
  };

  return {
    admin,
    accessToken: signAccessToken(payload, cfg.jwtAccessSecret),
    refreshToken: signRefreshToken(payload, rememberMe, cfg.jwtRefreshSecret),
    rememberMe,
  };
}

/**
 * Authenticates an admin user by work email and password.
 */
export async function loginWithPassword(
  dto: LoginDto,
  cfg: EnvConfig,
): Promise<AuthSessionResult> {
  const admin = await AdminUserModel.findOne({ email: dto.email }).select(
    '+passwordHash',
  );

  if (!admin || !admin.passwordHash) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await bcrypt.compare(dto.password, admin.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (!admin.isActive) {
    throw new AppError('Staff account is disabled', 403, 'ACCOUNT_DISABLED');
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  return buildSessionTokens(toAdminProfileDto(admin), dto.keepMeSignedIn, cfg);
}

/**
 * Authenticates a Google Workspace user against domain allowlist and active staff records.
 */
export async function loginWithGoogleProfile(
  profile: GoogleProfile,
  cfg: EnvConfig,
): Promise<AuthSessionResult> {
  const email = profile.email.trim().toLowerCase();
  const domain = email.split('@')[1] ?? '';

  if (!profile.emailVerified || !cfg.allowedAdminDomains.includes(domain)) {
    throw new AppError(
      'Google account is not authorized for SMACKGYM admin access',
      403,
      'SSO_NOT_AUTHORIZED',
    );
  }

  const admin = await AdminUserModel.findOne({ email });
  if (!admin || !admin.isActive) {
    throw new AppError(
      'Staff account is missing or inactive',
      403,
      'SSO_NOT_AUTHORIZED',
    );
  }

  if (admin.googleSubjectId && admin.googleSubjectId !== profile.sub) {
    throw new AppError(
      'Google Workspace identity mismatch',
      403,
      'SSO_NOT_AUTHORIZED',
    );
  }

  if (!admin.googleSubjectId) {
    admin.googleSubjectId = profile.sub;
  }
  admin.lastLoginAt = new Date();
  await admin.save();

  return buildSessionTokens(toAdminProfileDto(admin), true, cfg);
}

/**
 * Issues a time-limited password reset email for active staff without revealing account existence.
 */
export async function requestPasswordReset(
  email: string,
  cfg: EnvConfig,
  emailAdapter: EmailAdapter = createEmailAdapter(cfg),
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const admin = await AdminUserModel.findOne({
    email: normalizedEmail,
    isActive: true,
  }).lean();

  if (!admin) {
    return;
  }

  const resetToken = jwt.sign(
    {
      sub: admin._id.toString(),
      email: admin.email,
      purpose: 'password_reset',
    },
    cfg.jwtAccessSecret,
    { expiresIn: '15m' },
  );

  const primaryOrigin = cfg.clientOriginList[0] ?? 'http://localhost:5173';
  const resetUrl = `${primaryOrigin}/admin/login?resetToken=${encodeURIComponent(resetToken)}`;

  await emailAdapter.sendEmail({
    to: admin.email,
    subject: 'SMACKGYM Admin Password Reset',
    html: `<p>Use the link below within 15 minutes to reset your SMACKGYM admin password:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    text: `Reset your SMACKGYM admin password (valid 15 minutes): ${resetUrl}`,
  });
}

/**
 * Loads the current authenticated staff profile.
 */
export async function getAdminProfile(adminId: string): Promise<AdminProfileDto> {
  const admin = await AdminUserModel.findById(adminId)
    .select('email fullName initials role isActive')
    .lean();

  if (!admin) {
    throw new AppError('Staff account not found', 401, 'UNAUTHENTICATED');
  }
  if (!admin.isActive) {
    throw new AppError('Staff account is disabled', 403, 'ACCOUNT_DISABLED');
  }

  return toAdminProfileDto(admin);
}
