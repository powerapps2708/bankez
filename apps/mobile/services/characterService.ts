import { apiRequest } from '@/services/apiClient';
import type { CharacterLayers, LockerData } from '@/types';

export async function fetchLocker(token: string): Promise<LockerData> {
  return apiRequest<LockerData>('/locker', { token });
}

export async function equipCosmetic(token: string, cosmeticId: string): Promise<{ equippedLayers: CharacterLayers }> {
  return apiRequest<{ equippedLayers: CharacterLayers }>(`/locker/equip/${cosmeticId}`, {
    method: 'POST',
    token,
  });
}

export async function purchaseCosmetic(token: string, cosmeticId: string, idempotencyKey: string) {
  return apiRequest<{
    cosmeticId: string;
    coinsRemaining: number;
    item: { id: string; name: string; category: string; assetKey: string; rarity: string };
  }>(`/locker/purchase/${cosmeticId}`, {
    method: 'POST',
    token,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export async function fetchCharacter(token: string): Promise<{ equippedLayers: CharacterLayers }> {
  return apiRequest<{ equippedLayers: CharacterLayers }>('/character/me', { token });
}
