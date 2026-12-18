import type { AdminProfile, LoginCredentials } from '../../types/admin';
import { apiRequest, resolveApiUrl } from './httpClient';

interface AdminProfileEnvelope {
  success: true;
  data: AdminProfile;
}

interface AuthMessageResponse {
  success: boolean;
  message: string;
}

export async function loginAdmin(
  credentials: LoginCredentials,
): Promise<AdminProfile> {
  const response = await apiRequest<AdminProfileEnvelope>('/api/v1/auth/login', {
    method: 'POST',
    body: credentials,
  });
  return response.data;
}

export function logoutAdmin(): Promise<AuthMessageResponse> {
  return apiRequest<AuthMessageResponse>('/api/v1/auth/logout', {
    method: 'POST',
  });
}

export function forgotAdminPassword(
  email: string,
): Promise<AuthMessageResponse> {
  return apiRequest<AuthMessageResponse>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export async function getCurrentAdmin(
  signal?: AbortSignal,
): Promise<AdminProfile> {
  const response = await apiRequest<AdminProfileEnvelope>('/api/v1/auth/me', {
    method: 'GET',
    signal,
  });
  return response.data;
}

export function getGoogleSsoUrl(): string {
  return resolveApiUrl('/api/v1/auth/google');
}
