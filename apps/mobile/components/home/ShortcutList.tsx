import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';

type Shortcut = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

/**
 * Only surfaces that don't already have a tab. Practice and Tests live in the
 * tab bar, so they are intentionally absent here.
 */
export function ShortcutList() {
  const items: Shortcut[] = [
    ...(FEATURES.bellwaterAdventure
      ? [
          {
            key: 'bellwater',
            label: 'Wonderland',
            icon: 'boat-outline' as const,
            onPress: () => router.push('/bellwater-island'),
          },
        ]
      : []),
    ...(FEATURES.rainyIsland
      ? [
          {
            key: 'rainy',
            label: 'Rainy Island',
            icon: 'umbrella-outline' as const,
            onPress: () => router.push('/rainy-island'),
          },
        ]
      : []),
    {
      key: 'skills',
      label: 'Skill progress',
      icon: 'stats-chart-outline',
      onPress: () => router.push('/skills'),
    },
    {
      key: 'bookmarks',
      label: 'Saved questions',
      icon: 'bookmark-outline',
      onPress: () => router.push('/bookmarks'),
    },
  ];

  if (FEATURES.social) {
    items.push({
      key: 'friends',
      label: 'Friends',
      icon: 'people-outline',
      onPress: () => router.push('/friends'),
    });
  }

  if (FEATURES.arena) {
    items.push({
      key: 'arena',
      label: 'Arena',
      icon: 'flash-outline',
      onPress: () => router.push('/arena'),
    });
  }

  return (
    <View style={styles.card}>
      {items.map((item, i) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          onPress={item.onPress}
          style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && styles.pressed]}
        >
          <Ionicons name={item.icon} size={18} color={colors.textSecondary} />
          <Text style={styles.label}>{item.label}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { backgroundColor: colors.surface },
  label: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '500' },
});
