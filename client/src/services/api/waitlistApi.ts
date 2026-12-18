import type {
  PartnerPilotRequest,
  WaitlistActionResponse,
  WaitlistStatsData,
  WaitlistSubscribeRequest,
} from '../../types/waitlist';
import { apiRequest } from './httpClient';

interface WaitlistStatsEnvelope {
  success: true;
  data: WaitlistStatsData;
}

export async function getWaitlistStats(
  signal?: AbortSignal,
): Promise<WaitlistStatsData> {
  const response = await apiRequest<WaitlistStatsEnvelope>(
    '/api/v1/waitlist/stats',
    {
      method: 'GET',
      signal,
    },
  );
  return response.data;
}

export function subscribeWaitlist(
  payload: WaitlistSubscribeRequest,
): Promise<WaitlistActionResponse> {
  return apiRequest<WaitlistActionResponse>('/api/v1/waitlist/subscribe', {
    method: 'POST',
    body: payload,
  });
}

export function submitPartnerPilot(
  payload: PartnerPilotRequest,
): Promise<WaitlistActionResponse> {
  return apiRequest<WaitlistActionResponse>('/api/v1/waitlist/partner-pilot', {
    method: 'POST',
    body: payload,
  });
}
