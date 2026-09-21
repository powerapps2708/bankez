const config = {
  name: 'WonderRank',
  slug: 'wonderrank',
  version: '0.1.27',
  orientation: 'default',
  scheme: 'wonderrank',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#FAF8F4',
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.wonderrank.app',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#FAF8F4',
    },
    package: 'com.wonderrank.app',
    usesCleartextTraffic: true,
    softwareKeyboardLayoutMode: 'resize',
  },
  plugins: ['expo-router', 'expo-screen-orientation'],
  experiments: {
    autolinkingModuleResolution: true,
    typedRoutes: true,
  },
  extra: {
    // Play/release JS picks edge/railway at runtime (see lib/apiEndpoint.ts).
    apiUrl: 'https://wonderrank-api.bramble-cathedral.workers.dev/v1',
    adventureUrl: 'https://wonderrank-api.bramble-cathedral.workers.dev/adventure/bellwater/',
    eas: {
      projectId: '81e2fc43-4462-4ff5-8a1e-449dfd5294de',
    },
  },
  owner: 'saumyaaa12',
};

export default config;
