import { LinearGradient } from 'expo-linear-gradient';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';

type Props = {
  visible: boolean;
  coins: number;
  xp: number;
  onContinue: () => void;
};

export function GameEntryRewardOverlay({ visible, coins, xp, onContinue }: Props) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onContinue}>
      <LinearGradient colors={[...gradients.brand]} style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🎮</Text>
          <Text style={styles.badge}>GAME ENTRY REWARD</Text>
          <Text style={styles.sub}>Welcome to your world — first reward unlocked!</Text>
          <Text style={styles.coins}>+{coins} 🪙</Text>
          <Text style={styles.xp}>+{xp} XP</Text>
          <Button title="CLAIM & ENTER" onPress={onContinue} />
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 2,
    borderColor: colors.rewardGold,
  },
  emoji: { fontSize: 48 },
  badge: {
    color: colors.rewardGold,
    fontWeight: '900',
    letterSpacing: 2,
    fontSize: 14,
  },
  sub: {
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  coins: { color: colors.rewardGold, fontSize: 40, fontWeight: '900' },
  xp: { color: colors.neonCyan, fontWeight: '800', fontSize: 18, marginBottom: 8 },
});
