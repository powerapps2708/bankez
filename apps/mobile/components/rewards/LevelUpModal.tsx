import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { CelebrationBurst } from '@/components/ui/CelebrationBurst';
import { colors, radius } from '@/constants/colors';

type Props = {
  visible: boolean;
  level: number;
  coinsEarned: number;
  xpEarned?: number;
  onClaim: () => void;
};

export function LevelUpModal({ visible, level, coinsEarned, xpEarned, onClaim }: Props) {
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      rise.setValue(0);
      return;
    }
    Vibration.vibrate(18);
    Animated.spring(rise, {
      toValue: 1,
      friction: 7,
      tension: 60,
      useNativeDriver: true,
    }).start();
  }, [visible, rise]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClaim}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity: rise,
              transform: [
                { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
              ],
            },
          ]}
        >
          <CelebrationBurst active={visible} size={200} sparkleCount={18} tint={colors.rewardGold}>
            <LinearGradient
              colors={['#F5B740', '#E08A1E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.badge}
            >
              <Text style={styles.badgeLabel}>Level</Text>
              <Text style={styles.badgeLevel}>{level}</Text>
            </LinearGradient>
          </CelebrationBurst>

          <Text style={styles.title}>Level up!</Text>
          <Text style={styles.body}>
            Nice work — you have reached level {level}. Keep the streak going.
          </Text>

          {coinsEarned > 0 || xpEarned ? (
            <View style={styles.rewards}>
              {coinsEarned > 0 ? (
                <View style={styles.reward}>
                  <Ionicons name="cash-outline" size={15} color={colors.rewardGold} />
                  <Text style={styles.rewardText}>+{coinsEarned} coins</Text>
                </View>
              ) : null}
              {xpEarned ? (
                <View style={styles.reward}>
                  <Ionicons name="trending-up-outline" size={15} color={colors.brandBlue} />
                  <Text style={[styles.rewardText, { color: colors.brandBlue }]}>
                    +{xpEarned} XP
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <Pressable
            onPress={onClaim}
            style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          >
            <Text style={styles.ctaLabel}>Claim</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16,19,23,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.card,
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 20,
    alignItems: 'center',
  },
  badge: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  badgeLevel: { color: '#FFFFFF', fontSize: 40, fontWeight: '700', lineHeight: 46 },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: '700', marginTop: 4 },
  body: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
  rewards: { flexDirection: 'row', gap: 10, marginTop: 14 },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  rewardText: { color: colors.rewardGold, fontSize: 13, fontWeight: '600' },
  cta: {
    alignSelf: 'stretch',
    marginTop: 20,
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
