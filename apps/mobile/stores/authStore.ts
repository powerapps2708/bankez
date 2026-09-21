import { queryClient } from '@/lib/queryClient';
import { create } from 'zustand';
import { config } from '@/constants/config';
import { getMe } from '@/services/authService';
import { getItem, removeItem, setItem } from '@/utils/storage';
import type { AuthUser } from '@/types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  onboardingComplete: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  signIn: (token: string, user: AuthUser) => Promise<void>;
  setUser: (user: AuthUser) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  onboardingComplete: false,
  hydrated: false,

  hydrate: async () => {
    const [token, userJson] = await Promise.all([
      getItem(config.authTokenKey),
      getItem(config.authUserKey),
    ]);

    if (!token || !userJson) {
      set({ token: null, user: null, onboardingComplete: false, hydrated: true });
      return;
    }

    // Show app immediately with cached user — don't block splash on slow mobile data.
    let cached: AuthUser | null = null;
    try {
      cached = JSON.parse(userJson) as AuthUser;
      set({
        token,
        user: cached,
        onboardingComplete: Boolean(cached.onboardingComplete),
        hydrated: true,
      });
    } catch {
      set({ token: null, user: null, onboardingComplete: false, hydrated: true });
      return;
    }

    try {
      const user = await getMe(token);
      set({
        token,
        user,
        onboardingComplete: Boolean(user.onboardingComplete),
      });
      await setItem(config.authUserKey, JSON.stringify(user));
    } catch (err) {
      // Flaky mobile data: keep cached session.
      // Only wipe when the server rejects the token.
      const status = typeof err === 'object' && err && 'status' in err ? Number((err as { status: number }).status) : 0;
      if (status === 401 || status === 403) {
        await removeItem(config.authTokenKey);
        await removeItem(config.authUserKey);
        set({ token: null, user: null, onboardingComplete: false });
      }
    }
  },

  signIn: async (token, user) => {
    // New session → never reuse previous account's React Query cache.
    queryClient.clear();
    await setItem(config.authTokenKey, token);
    await setItem(config.authUserKey, JSON.stringify(user));
    set({
      token,
      user,
      onboardingComplete: Boolean(user.onboardingComplete),
    });
  },

  setUser: (user) => {
    set({ user, onboardingComplete: Boolean(user.onboardingComplete) });
    void setItem(config.authUserKey, JSON.stringify(user));
  },

  signOut: async () => {
    queryClient.clear();
    await removeItem(config.authTokenKey);
    await removeItem(config.authUserKey);
    set({ token: null, user: null, onboardingComplete: false });
  },
}));
