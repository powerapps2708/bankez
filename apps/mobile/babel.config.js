const { expoRouterBabelPlugin } = require(
  require.resolve('babel-preset-expo/build/expo-router-plugin', { paths: [__dirname] }),
);

module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        require.resolve('babel-preset-expo', { paths: [__dirname] }),
        {
          // zustand ESM uses import.meta.env; Hermes needs this polyfill.
          unstable_transformImportMeta: true,
        },
      ],
    ],
    // Hoisted babel-preset-expo at repo root cannot see expo-router; add explicitly.
    plugins: [expoRouterBabelPlugin],
  };
};
