import { apiRequest } from '@/services/apiClient';

export type WonderlandSave = {
  version?: number;
  coins?: number;
  wood?: number;
  stone?: number;
  flowers?: number;
  collected?: string[];
  gardenStyle?: string | null;
  shopStyle?: string | null;
  ownedLand?: string[];
  foxTrust?: number;
  foxAdopted?: boolean;
  summitSeen?: boolean;
  distantIslandSeen?: boolean;
};

export async function fetchWonderlandSave(token: string) {
  return apiRequest<{
    userId: string;
    displayName: string;
    wonderrankCoins?: number;
    save: WonderlandSave | null;
  }>('/adventure/wonderland', { token });
}

export async function putWonderlandSave(token: string, save: WonderlandSave) {
  return apiRequest<{ ok: boolean }>('/adventure/wonderland', {
    method: 'PUT',
    token,
    body: { save },
  });
}
