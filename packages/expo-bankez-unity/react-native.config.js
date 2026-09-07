/** RN autolinking for legacy ReactPackage (not Expo Module API). */
module.exports = {
  dependency: {
    platforms: {
      android: {
        sourceDir: './android',
        packageImportPath: 'import com.bankez.unity.BankezUnityPackage;',
        packageInstance: 'new BankezUnityPackage()',
      },
      ios: null,
    },
  },
};
