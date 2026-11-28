import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, LogBox, StyleSheet, View } from 'react-native';
import { FloatingStudyTimer } from '@/components/ui/FloatingStudyTimer';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { colors } from '@/constants/colors';
import { ensureApiEndpoint } from '@/lib/apiEndpoint';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { flushOfflineQueue } from '@/utils/offlineQueue';

LogBox.ignoreLogs([
  'Unable to activate keep awake',
  'THREE.GLTFLoader',
  "Couldn't load texture",
  'Multiple instances of Three.js',
]);

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.token);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    // Don't block boot forever if both API hosts are down — hydrate after a short probe.
    const ready = Promise.race([
      ensureApiEndpoint(),
      new Promise((r) => setTimeout(r, 4_000)),
    ]);
    void ready.finally(() => {
      void hydrate();
    });
  }, [hydrate]);

  useEffect(() => {
    if (token) {
      void flushOfflineQueue(token);
    } else {
      // Leaving an account must drop every cached query (tests, practice, home…).
      queryClient.clear();
    }
  }, [token, hydrated]);

  if (!hydrated) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.textMuted} size="large" />
        <StatusBar style="dark" />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {!splashDone ? <SplashScreen onDone={() => setSplashDone(true)} /> : null}
      <View style={styles.root}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="session" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="results" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="mock-review" options={{ presentation: 'card' }} />
          <Stack.Screen name="fix-these" options={{ presentation: 'card' }} />
          <Stack.Screen name="skills" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="bookmarks" />
        <Stack.Screen name="study-plan" />
        <Stack.Screen name="locker" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="wonder-meadow" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="my-world" options={{ presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="world-room/[layoutId]" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="arena" />
        </Stack>
        {token ? <FloatingStudyTimer /> : null}
        <StatusBar style="dark" />
      </View>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  boot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
