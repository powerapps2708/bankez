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

    try {
      const user = await getMe(token);
      set({
        token,
        user,
        onboardingComplete: Boolean(user.onboardingComplete),
        hydrated: true,
      });
      await setItem(config.authUserKey, JSON.stringify(user));
    } catch {
      await removeItem(config.authTokenKey);
      await removeItem(config.authUserKey);
      set({ token: null, user: null, onboardingComplete: false, hydrated: true });
    }
  },

  signIn: async (token, user) => {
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
    await removeItem(config.authTokenKey);
    await removeItem(config.authUserKey);
    set({ token: null, user: null, onboardingComplete: false });
  },
}));
