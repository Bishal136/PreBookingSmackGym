import type {
  BulkSelectionParams,
  CopyEmailsData,
  InviteDispatchResult,
  ListSubscribersParams,
  SubscribersDashboardData,
} from '../../types/admin';
import { apiRequest, resolveApiUrl } from './httpClient';

interface SubscribersDashboardEnvelope {
  success: true;
  data: SubscribersDashboardData;
}

interface CopyEmailsEnvelope {
  success: true;
  data: CopyEmailsData;
}

interface InviteDispatchEnvelope {
  success: true;
  data: InviteDispatchResult;
}

export async function listSubscribers(
  params?: ListSubscribersParams,
  signal?: AbortSignal,
): Promise<SubscribersDashboardData> {
  const response = await apiRequest<SubscribersDashboardEnvelope>(
    '/api/v1/admin/subscribers',
    {
      method: 'GET',
      query: params,
      signal,
    },
  );
  return response.data;
}

export async function copySubscriberEmails(
  params?: BulkSelectionParams,
  signal?: AbortSignal,
): Promise<CopyEmailsData> {
  const response = await apiRequest<CopyEmailsEnvelope>(
    '/api/v1/admin/subscribers/emails',
    {
      method: 'GET',
      query: params,
      signal,
    },
  );
  return response.data;
}

export function getExportSubscribersCsvUrl(
  params?: BulkSelectionParams,
): string {
  return resolveApiUrl('/api/v1/admin/subscribers/export', params);
}

export async function inviteSubscriber(
  subscriberId: string,
): Promise<InviteDispatchResult> {
  const encodedId = encodeURIComponent(subscriberId);
  const response = await apiRequest<InviteDispatchEnvelope>(
    `/api/v1/admin/subscribers/${encodedId}/invite`,
    {
      method: 'POST',
    },
  );
  return response.data;
}

export async function resendSubscriberInvite(
  subscriberId: string,
): Promise<InviteDispatchResult> {
  const encodedId = encodeURIComponent(subscriberId);
  const response = await apiRequest<InviteDispatchEnvelope>(
    `/api/v1/admin/subscribers/${encodedId}/resend`,
    {
      method: 'POST',
    },
  );
  return response.data;
}
