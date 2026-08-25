# Expo Bankez Unity (Android stub)

Native module placeholder for Unity embed. Becomes active after:

1. Export Unity project as `unityLibrary`
2. Copy/link into this package's `android/` tree
3. Set `BankezUnityModule.isAvailable()` to return `true`
4. Implement `BankezUnityView` native component

Until then, the mobile app **falls back to R3F** automatically.

See [apps/unity/README.md](../../apps/unity/README.md).
