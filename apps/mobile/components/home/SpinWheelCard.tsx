import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinWheelModal } from '@/components/rewards/SpinWheelModal';
import { colors } from '@/constants/colors';
import { fetchHome } from '@/services/homeService';
import { useAuthStore } from '@/stores/authStore';
import { useRewardStore } from '@/stores/rewardStore';

type Props = {
  onSpun?: () => void;
};

export function SpinWheelCard({ onSpun }: Props) {
  const token = useAuthStore((s) => s.token);
  const setPlayerSnapshot = useRewardStore((s) => s.setPlayerSnapshot);
  const [open, setOpen] = useState(false);

  const handleOpen = useCallback(async () => {
    if (!token) return;
    try {
      const home = await fetchHome(token);
      setPlayerSnapshot(home.player);
    } catch {
      // spin still works without coin animation baseline
    }
    setOpen(true);
  }, [token, setPlayerSnapshot]);

  if (!token) return null;

  return (
    <>
      <Pressable style={styles.card} onPress={() => void handleOpen()}>
        <Text style={styles.emoji}>🎡</Text>
        <View style={styles.textWrap}>
          <Text style={styles.title}>Daily Spin</Text>
          <Text style={styles.sub}>Free coins, XP & rare unlocks</Text>
        </View>
        <Text style={styles.cta}>SPIN →</Text>
      </Pressable>

      <SpinWheelModal
        visible={open}
        token={token}
        onClose={() => setOpen(false)}
        onReward={() => onSpun?.()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emoji: { fontSize: 32 },
  textWrap: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontWeight: '900', fontSize: 16 },
  sub: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
  cta: { color: colors.rewardGold, fontWeight: '900', fontSize: 13 },
});
