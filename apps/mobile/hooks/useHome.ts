import { useQuery } from '@tanstack/react-query';
import { config } from '@/constants/config';
import { fetchHome } from '@/services/homeService';
import { useAuthStore } from '@/stores/authStore';

export function useHome() {
  const token = useAuthStore((s) => s.token);

  return useQuery({
    queryKey: ['home', token],
    queryFn: () => fetchHome(token!),
    enabled: Boolean(token),
    staleTime: config.homeStaleTimeMs,
    retry: 2,
    networkMode: 'always',
  });
}
