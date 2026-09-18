import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;

export const config = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? extra?.apiUrl ?? 'http://localhost:3000/v1',
  homeStaleTimeMs: 60_000,
  authTokenKey: 'bankez.auth.token',
  authUserKey: 'bankez.auth.user',
  lastNameKey: 'bankez.auth.lastName',
  guestDeviceKey: 'bankez.auth.guestDevice',
  lastEmailKey: 'bankez.auth.lastEmail',
} as const;
