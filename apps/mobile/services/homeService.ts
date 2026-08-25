import { apiRequest } from '@/services/apiClient';
import type { HomeAggregate } from '@/types';

export async function fetchHome(token: string): Promise<HomeAggregate> {
  return apiRequest<HomeAggregate>('/home', { token });
}
