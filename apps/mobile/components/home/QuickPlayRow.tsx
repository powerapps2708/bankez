import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SpinWheelModal } from '@/components/rewards/SpinWheelModal';
import { colors, elevation, radius, space } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import { fetchQuickMathsStatus, type QuickMathsStatus } from '@/services/arcadeService';
import { fetchHome } from '@/services/homeService';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';

type Props = {
  onSpun?: () => void;
};

const ROW_H = 132;

/** Matching-height Quick Maths + Daily Spin tiles. */
export function QuickPlayRow({ onSpun }: Props) {
  const token = useAuthStore((s) => s.token);
  const setPlayerSnapshot = useRewardStore((s) => s.setPlayerSnapshot);
  const [status, setStatus] = useState<QuickMathsStatus | null>(null);
  const [spinOpen, setSpinOpen] = useState(false);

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

  async function openSpin() {
    if (!token) return;
    try {
      const home = await fetchHome(token);
      setPlayerSnapshot(home.player);
    } catch {
      // spin still works without baseline
    }
    setSpinOpen(true);
  }

  const mathSub =
    status?.bestScore != null && status.bestScore > 0
      ? `Best ${status.bestScore} · 60 sec`
      : '60-sec number sprint';

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/quick-maths')}
        style={({ pressed }) => [styles.mathTile, pressed && styles.pressed]}
      >
        <Image
          source={require('../../assets/quick_maths_tile.jpg')}
          style={styles.mathImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['transparent', 'rgba(6,22,20,0.4)', 'rgba(6,22,20,0.9)']}
          locations={[0.35, 0.65, 1]}
          style={styles.mathScrim}
        />
        <View style={styles.mathLabelWrap}>
          <Text style={styles.mathTitle}>Quick Maths</Text>
          <Text style={styles.mathSub}>{mathSub}</Text>
        </View>
      </Pressable>

      {FEATURES.spinWheel && token ? (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={() => void openSpin()}
            style={({ pressed }) => [styles.spinTile, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={['#FFF9EB', '#FEF3D0', '#F8E7A8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.spinGradient}
            />
            <View style={styles.spinContent}>
              <View style={styles.spinBadge}>
                <Text style={styles.spinGlyph}>✦</Text>
              </View>
              <Text style={styles.spinTitle}>Daily spin</Text>
              <Text style={styles.spinSub}>Free coins & XP once a day</Text>
            </View>
          </Pressable>
          <SpinWheelModal
            visible={spinOpen}
            token={token}
            onClose={() => setSpinOpen(false)}
            onReward={() => onSpun?.()}
          />
        </>
      ) : (
        <View style={styles.spinPlaceholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space.md,
    height: ROW_H,
  },
  pressed: { opacity: 0.9 },
  mathTile: {
    flex: 1.35,
    borderRadius: radius.xl,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    ...elevation.soft,
  },
  mathImage: {
    ...StyleSheet.absoluteFillObject,
  },
  mathScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  mathLabelWrap: {
    paddingHorizontal: space.md,
    paddingBottom: 14,
    paddingTop: 20,
    gap: 3,
    zIndex: 1,
  },
  mathTitle: {
    color: '#FFFDF8',
    fontWeight: '800',
    fontSize: 17,
    letterSpacing: -0.2,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  mathSub: {
    color: 'rgba(255,253,248,0.9)',
    fontSize: 12,
    fontWeight: '600',
  },
  spinTile: {
    flex: 1,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0DC9A',
    ...elevation.soft,
  },
  spinGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  spinContent: {
    flex: 1,
    paddingHorizontal: space.md,
    paddingVertical: 14,
    justifyContent: 'center',
    gap: 4,
  },
  spinBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1.5,
    borderColor: colors.rewardGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  spinGlyph: { color: colors.rewardGold, fontSize: 16, fontWeight: '700' },
  spinTitle: { color: colors.textPrimary, fontWeight: '800', fontSize: 15 },
  spinSub: { color: colors.textSecondary, fontSize: 11, fontWeight: '600', lineHeight: 15 },
  spinPlaceholder: { flex: 1 },
});
