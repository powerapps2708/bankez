import { Tabs, Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { LockedTabModal } from '@/components/ui/LockedTabModal';
import { colors } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import { useAuthStore } from '@/stores/authStore';
import { flushOfflineQueue } from '@/utils/offlineQueue';

function LockedTabButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.lockedTab}>
      <Text style={styles.lockedIcon}>🔒</Text>
      <Text style={styles.lockedLabel}>{label}</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const token = useAuthStore((s) => s.token);
  const [lockedModal, setLockedModal] = useState<'compete' | 'games' | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (token) void flushOfflineQueue(token);
    }, [token]),
  );

  if (!token) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: colors.neonCyan,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: styles.tabLabel,
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="practice" options={{ title: 'Practice' }} />
        <Tabs.Screen name="tests" options={{ title: 'Tests' }} />
        <Tabs.Screen
          name="compete"
          options={{
            title: 'Compete',
            ...(FEATURES.competeTab
              ? {}
              : {
                  tabBarButton: () => (
                    <LockedTabButton label="Compete" onPress={() => setLockedModal('compete')} />
                  ),
                }),
          }}
        />
        <Tabs.Screen
          name="games"
          options={{
            title: 'Games',
            ...(FEATURES.gamesTab
              ? {}
              : {
                  tabBarButton: () => (
                    <LockedTabButton label="Games" onPress={() => setLockedModal('games')} />
                  ),
                }),
          }}
        />
      </Tabs>
      <LockedTabModal visible={lockedModal !== null} onClose={() => setLockedModal(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.card,
    borderTopColor: colors.cardBorder,
    height: 64,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  lockedTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    opacity: 0.6,
  },
  lockedIcon: {
    fontSize: 16,
  },
  lockedLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
});
