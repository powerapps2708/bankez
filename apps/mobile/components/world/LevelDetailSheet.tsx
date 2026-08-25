import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import type { MapLevel } from '@/types';

type Props = {
  level: MapLevel | null;
  worldName?: string;
  visible: boolean;
  onClose: () => void;
  onPlay: () => void;
};

export function LevelDetailSheet({ level, worldName, visible, onClose, onPlay }: Props) {
  if (!level) return null;

  const playable = level.status === 'current' || level.status === 'completed';

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.world}>{worldName}</Text>
          <Text style={styles.title}>{level.title}</Text>
          <Text style={styles.mode}>
            {level.isBoss ? '👑 ' : level.isTreasure ? '💎 ' : '● '}
            {level.gameModeName}
          </Text>
          <View style={styles.rewards}>
            <Text style={styles.reward}>🪙 {level.rewards.coins} coins</Text>
            <Text style={styles.reward}>⚡ {level.rewards.xp} XP</Text>
          </View>
          {level.status === 'locked' ? (
            <Text style={styles.locked}>Complete previous levels to unlock</Text>
          ) : null}
          <Button
            title={playable ? 'PLAY LEVEL' : 'LOCKED'}
            onPress={onPlay}
            disabled={!playable}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  world: { color: colors.textMuted, fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: '900' },
  mode: { color: colors.neonCyan, fontWeight: '700' },
  rewards: { flexDirection: 'row', gap: 16 },
  reward: { color: colors.rewardGold, fontWeight: '800' },
  locked: { color: colors.textSecondary, fontSize: 13 },
});
