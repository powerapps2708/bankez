import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/colors';
import { fetchQuickMathsStatus, type QuickMathsStatus } from '@/services/arcadeService';
import { useAuthStore } from '@/stores/authStore';

export function QuickMathsCard() {
  const token = useAuthStore((s) => s.token);
  const [status, setStatus] = useState<QuickMathsStatus | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let active = true;
      void fetchQuickMathsStatus(token)
        .then((s) => {
          if (active) setStatus(s);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [token]),
  );

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/quick-maths')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Ionicons name="flash" size={20} color={colors.brandBlue} />
      </View>

      <View style={styles.text}>
        <Text style={styles.title}>Quick Maths</Text>
        <Text style={styles.sub}>
          {status?.bestScore
            ? `60 seconds · your best is ${status.bestScore}`
            : '60 seconds · a coin per correct answer'}
        </Text>
      </View>

      {status?.coinsEarnedToday ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>+{status.coinsEarnedToday} today</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  pressed: { backgroundColor: colors.surface },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 1 },
  title: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.textMuted, fontSize: 12 },
  badge: {
    backgroundColor: colors.goldTint,
    borderRadius: radius.pill,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  badgeText: { color: colors.rewardGold, fontSize: 11, fontWeight: '600' },
});
