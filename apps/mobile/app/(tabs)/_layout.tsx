import { Ionicons } from '@expo/vector-icons';
import { Tabs, Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Platform, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LockedTabModal } from '@/components/ui/LockedTabModal';
import { colors } from '@/constants/colors';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { FEATURES } from '@/constants/featureFlags';
import { useAuthStore } from '@/stores/authStore';
import { flushOfflineQueue } from '@/utils/offlineQueue';

const TAB_ICONS = {
  index: { on: 'home', off: 'home-outline' },
  practice: { on: 'book', off: 'book-outline' },
  tests: { on: 'document-text', off: 'document-text-outline' },
  compete: { on: 'trophy', off: 'trophy-outline' },
  games: { on: 'umbrella', off: 'umbrella-outline' },
} as const satisfies Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap }>;

function LockedTabButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.lockedTab}>
      <Ionicons name={icon} size={21} color={colors.textMuted} />
      <Text style={styles.lockedLabel}>{label}</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  useLockedOrientation('portrait');
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const [lockedModal, setLockedModal] = useState<'compete' | 'games' | null>(null);
  const bottomPad =
    Platform.OS === 'android'
      ? Math.max(insets.bottom, 48) + 8
      : Math.max(insets.bottom, 10);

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
        screenOptions={({ route }) => {
          const icons = TAB_ICONS[route.name as keyof typeof TAB_ICONS];
          return {
            headerShown: false,
            tabBarActiveTintColor: colors.brandBlue,
            tabBarInactiveTintColor: colors.textMuted,
            tabBarHideOnKeyboard: true,
            tabBarLabelStyle: styles.tabLabel,
            tabBarItemStyle: styles.tabItem,
            tabBarSafeAreaInsets: { bottom: 0 },
            tabBarStyle: [
              styles.tabBar,
              {
                height: 52 + bottomPad,
                paddingBottom: bottomPad,
              },
            ],
            tabBarIcon: ({ color, focused }) =>
              icons ? (
                <Ionicons name={focused ? icons.on : icons.off} size={21} color={color} />
              ) : null,
          };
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
                    <LockedTabButton
                      label="Compete"
                      icon="trophy-outline"
                      onPress={() => setLockedModal('compete')}
                    />
                  ),
                }),
          }}
        />
        <Tabs.Screen
          name="games"
          options={{
            title: 'Islands',
            ...(FEATURES.gamesTab
              ? {}
              : {
                  tabBarButton: () => null,
                  tabBarItemStyle: { display: 'none' },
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
    borderTopColor: colors.divider,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 5,
    elevation: 0,
  },
  tabItem: {
    paddingTop: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  lockedTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    opacity: 0.5,
  },
  lockedLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '500',
  },
});
