const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');
const mobileModules = path.resolve(projectRoot, 'node_modules');
const rootModules = path.resolve(workspaceRoot, 'node_modules');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), workspaceRoot];

config.resolver.assetExts = [...config.resolver.assetExts, 'glb', 'gltf'];

// Block stale SDK-52 hoists at repo root only (not apps/mobile copies).
const escapeRegExp = (value) => value.replace(/[/\\]/g, '[/\\\\]');
const blockRootPackage = (name) =>
  new RegExp(`^${escapeRegExp(path.join(rootModules, name))}[/\\\\].*`);

config.resolver.blockList = [
  ...(config.resolver.blockList ?? []),
  blockRootPackage('react-native'),
  blockRootPackage('react-native-screens'),
  blockRootPackage('react-native-safe-area-context'),
];

const pinnedModules = {
  react: path.join(rootModules, 'react'),
  'react-dom': path.join(rootModules, 'react-dom'),
  'react-native': path.join(mobileModules, 'react-native'),
  'react-native-screens': path.join(mobileModules, 'react-native-screens'),
  'react-native-safe-area-context': path.join(mobileModules, 'react-native-safe-area-context'),
  '@react-native/virtualized-lists': path.join(
    mobileModules,
    'react-native/node_modules/@react-native/virtualized-lists',
  ),
  'expo-modules-core': path.join(rootModules, 'expo-modules-core'),
  'expo-constants': path.join(rootModules, 'expo-constants'),
  '@bankez/game-bridge': path.join(workspaceRoot, 'packages/game-bridge'),
  'expo-bankez-unity': path.join(workspaceRoot, 'packages/expo-bankez-unity'),
  three: path.join(rootModules, 'three'),
  '@react-three/fiber': path.join(rootModules, '@react-three/fiber'),
  '@react-three/drei': path.join(rootModules, '@react-three/drei'),
};

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  ...pinnedModules,
};

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName in pinnedModules) {
    return context.resolveRequest(
      { ...context, originModulePath: path.join(projectRoot, 'index.js') },
      moduleName,
      platform,
    );
  }

  if (moduleName === '@bankez/game-bridge' || moduleName === 'expo-bankez-unity') {
    const pkgRoot = pinnedModules[moduleName];
    const filePath = path.join(pkgRoot, 'src/index.ts');
    return { type: 'sourceFile', filePath };
  }

  if (moduleName.startsWith('@react-native/')) {
    try {
      const filePath = require.resolve(moduleName, { paths: [mobileModules, rootModules] });
      return { type: 'sourceFile', filePath };
    } catch {
      // fall through
    }
  }

  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
