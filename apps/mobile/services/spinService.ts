import { apiRequest } from '@/services/apiClient';
import type { PlayerSummary } from '@/types';

export type SpinSegmentPreview = {
  id: string;
  label: string;
  color: string;
  rewardType: 'coins' | 'xp' | 'cosmetic';
};

export type SpinStatus = {
  canSpin: boolean;
  lastSpinAt: string | null;
  nextResetAt: string;
  segments: SpinSegmentPreview[];
  lastReward: {
    segmentId: string;
    rewardType: string;
    rewardValue: number;
    cosmeticAssetKey?: string;
  } | null;
};

export type SpinResult = {
  segmentId: string;
  segmentIndex: number;
  label: string;
  rewardType: 'coins' | 'xp' | 'cosmetic';
  rewardValue: number;
  cosmeticAssetKey?: string;
  spunAt: string;
  coinsRemaining: number;
  player: PlayerSummary;
  segments: SpinSegmentPreview[];
};

export async function fetchSpinStatus(token: string): Promise<SpinStatus> {
  return apiRequest<SpinStatus>('/rewards/spin/status', { token });
}

export async function spinWheel(token: string, idempotencyKey: string): Promise<SpinResult> {
  return apiRequest<SpinResult>('/rewards/spin', {
    method: 'POST',
    token,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
