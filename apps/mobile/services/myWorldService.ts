import { apiRequest } from '@/services/apiClient';
import type { InteriorRoomData, MyWorldData } from '@/types';

export async function fetchMyWorld(token: string): Promise<MyWorldData> {
  return apiRequest<MyWorldData>('/my-world', { token });
}

export async function visitWorld(token: string, userId: string): Promise<MyWorldData> {
  return apiRequest<MyWorldData>(`/my-world/visit/${userId}`, { token });
}

export async function placeBuilding(
  token: string,
  params: { buildingId: string; zone: 'land' | 'arena'; gridX: number; gridY: number; rotation?: number },
  idempotencyKey: string,
) {
  return apiRequest<{
    placement: MyWorldData['landPlacements'][0];
    coinsRemaining: number;
  }>('/my-world/place', {
    method: 'POST',
    token,
    body: params,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export async function removePlacement(token: string, placementId: string) {
  return apiRequest<{ removed: string }>(`/my-world/placements/${placementId}`, {
    method: 'DELETE',
    token,
  });
}

export async function movePlacement(
  token: string,
  placementId: string,
  params: { gridX: number; gridY: number; rotation?: number },
) {
  return apiRequest<{ placement: MyWorldData['landPlacements'][0] }>(
    `/my-world/placements/${placementId}`,
    {
      method: 'PATCH',
      token,
      body: params,
    },
  );
}

export async function fetchInteriorRoom(token: string, layoutId: string): Promise<InteriorRoomData> {
  return apiRequest<InteriorRoomData>(`/my-world/placements/${layoutId}/interior`, { token });
}

export async function placeInteriorItem(
  token: string,
  layoutId: string,
  params: { itemId: string; gridX: number; gridY: number },
  idempotencyKey: string,
) {
  return apiRequest<{
    placement: InteriorRoomData['placements'][0];
    coinsRemaining: number;
  }>(`/my-world/placements/${layoutId}/interior/place`, {
    method: 'POST',
    token,
    body: params,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export async function removeInteriorItem(token: string, placementId: string) {
  return apiRequest<{ removed: string }>(`/my-world/interior/${placementId}`, {
    method: 'DELETE',
    token,
  });
}
