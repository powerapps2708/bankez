const fs = require('fs');
const path = require('path');
const { withSettingsGradle, withAppBuildGradle } = require('@expo/config-plugins');

// Relative to apps/mobile/android (Expo platformProjectRoot)
const UNITY_LIBRARY = '../../../packages/expo-bankez-unity/android/unityLibrary';

function withUnityAndroid(config) {
  config = withSettingsGradle(config, (cfg) => {
    const unityPath = path.join(cfg.modRequest.platformProjectRoot, UNITY_LIBRARY);
    if (!fs.existsSync(unityPath)) {
      return cfg;
    }

    let contents = cfg.modResults.contents;
    if (!contents.includes("':unityLibrary'")) {
      contents = contents.replace(
        /include ':app'/,
        `include ':unityLibrary'\nproject(':unityLibrary').projectDir = new File('${UNITY_LIBRARY}')\ninclude ':app'`,
      );
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    const unityPath = path.join(cfg.modRequest.platformProjectRoot, UNITY_LIBRARY);
    if (!fs.existsSync(unityPath)) {
      return cfg;
    }

    let contents = cfg.modResults.contents;
    if (!contents.includes("project(':unityLibrary')")) {
      contents = contents.replace(
        /dependencies\s*\{/,
        "dependencies {\n    implementation project(':unityLibrary')",
      );
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  return config;
}

module.exports = withUnityAndroid;
