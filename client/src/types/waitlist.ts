export type WaitlistPlatform = 'android' | 'web' | 'both';

export type OrganisationType = 'solo_coach' | 'gym_club' | 'uk_university';

export type RosterSize = '1_25' | '25_100' | '100_plus';

export interface WaitlistStatsData {
  queuedCount: number;
}

export interface WaitlistSubscribeRequest {
  email: string;
  platform: WaitlistPlatform;
}

export interface PartnerPilotRequest {
  email: string;
  organisationType: OrganisationType;
  rosterSize: RosterSize;
}

export interface WaitlistActionResponse {
  success: boolean;
  message: string;
}
