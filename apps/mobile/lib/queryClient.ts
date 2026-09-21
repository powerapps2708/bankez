import { QueryClient } from '@tanstack/react-query';

/** Shared so sign-in/out can wipe cached user data and prevent account bleed. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
    },
  },
});
