import { OAuth2Client } from 'google-auth-library';
import { getEnv, type EnvConfig } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export interface GoogleProfile {
  email: string;
  emailVerified: boolean;
  sub: string;
  name?: string;
}

function createGoogleOAuthClient(cfg: EnvConfig): OAuth2Client {
  if (!cfg.googleClientId || !cfg.googleClientSecret || !cfg.googleCallbackUrl) {
    throw new AppError(
      'Google Workspace SSO is not configured',
      503,
      'OAUTH_NOT_CONFIGURED',
    );
  }
  return new OAuth2Client(
    cfg.googleClientId,
    cfg.googleClientSecret,
    cfg.googleCallbackUrl,
  );
}

/**
 * Generates the Google Workspace consent screen URL with CSRF state parameter.
 */
export function buildGoogleAuthUrl(
  state: string,
  envConfig?: EnvConfig,
): string {
  const cfg = envConfig ?? getEnv();
  const client = createGoogleOAuthClient(cfg);
  return client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    state,
  });
}

/**
 * Exchanges an OAuth2 authorization code and verifies the Google ID token.
 */
export async function verifyGoogleStaffCallback(
  code: string,
  envConfig?: EnvConfig,
): Promise<GoogleProfile> {
  const cfg = envConfig ?? getEnv();
  const client = createGoogleOAuthClient(cfg);

  const { tokens } = await client.getToken(code);
  if (!tokens.id_token) {
    throw new AppError('Missing Google ID token', 401, 'SSO_NOT_AUTHORIZED');
  }

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: cfg.googleClientId,
  });
  const payload = ticket.getPayload();

  if (!payload || !payload.email || !payload.sub) {
    throw new AppError('Incomplete Google profile', 403, 'SSO_NOT_AUTHORIZED');
  }

  return {
    email: payload.email.toLowerCase(),
    emailVerified: Boolean(payload.email_verified),
    sub: payload.sub,
    ...(payload.name !== undefined && { name: payload.name }),
  };
}
