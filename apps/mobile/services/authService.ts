import { apiRequest } from '@/services/apiClient';
import type { AuthUser } from '@/types';

export interface DevLoginResult {
  accessToken: string;
  user: AuthUser;
}

export interface OnboardingPayload {
  displayName: string;
  targetExam: string;
  focusSubjects: Array<'maths' | 'english' | 'reasoning'>;
  character: {
    faceId: string;
    hairId: string;
    outfitId: string;
  };
}

export async function devLogin(displayName: string, phone?: string): Promise<DevLoginResult> {
  return apiRequest<DevLoginResult>('/auth/dev-login', {
    method: 'POST',
    body: { displayName, phone },
  });
}

/** Free Render cold-start can take ~60s — auth must wait it out. */
const AUTH_TIMEOUT_MS = 90_000;

export async function emailLogin(email: string, displayName?: string): Promise<DevLoginResult> {
  return apiRequest<DevLoginResult>('/auth/email-login', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), displayName },
    timeoutMs: AUTH_TIMEOUT_MS,
  });
}

export async function guestLogin(deviceId: string, displayName?: string): Promise<DevLoginResult> {
  return apiRequest<DevLoginResult>('/auth/guest-login', {
    method: 'POST',
    body: { deviceId, displayName },
    timeoutMs: AUTH_TIMEOUT_MS,
  });
}

export interface OnboardingResult extends AuthUser {
  onboardingComplete: boolean;
  entryReward?: {
    label: string;
    type: 'game_entry';
    coins: number;
    xp: number;
  } | null;
}

export async function completeOnboarding(
  token: string,
  payload: OnboardingPayload,
): Promise<OnboardingResult> {
  return apiRequest<OnboardingResult>('/auth/onboarding', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function getMe(token: string): Promise<AuthUser & { onboardingComplete?: boolean }> {
  return apiRequest<AuthUser & { onboardingComplete?: boolean }>('/auth/me', { token });
}
