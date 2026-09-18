import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Bankez',
  slug: 'bankez',
  version: '0.1.0',
  orientation: 'default',
  scheme: 'bankez',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#FFFFFF',
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.bankez.app',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0B1220',
    },
    package: 'com.bankez.app',
    usesCleartextTraffic: true,
  },
  plugins: ['expo-router', 'expo-screen-orientation'],
  experiments: {
    autolinkingModuleResolution: true,
    typedRoutes: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/v1',
  },
};

export default config;
