import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinWheelModal } from '@/components/rewards/SpinWheelModal';
import { colors, radius } from '@/constants/colors';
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
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={() => void handleOpen()}
      >
        <View style={styles.textWrap}>
          <Text style={styles.title}>Daily spin</Text>
          <Text style={styles.sub}>Free coins and XP, once a day</Text>
        </View>
        <Text style={styles.cta}>Spin</Text>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pressed: { opacity: 0.85 },
  textWrap: { flex: 1, gap: 1 },
  title: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  sub: { color: colors.textMuted, fontSize: 12 },
  cta: { color: colors.brandBlue, fontWeight: '600', fontSize: 14 },
});
