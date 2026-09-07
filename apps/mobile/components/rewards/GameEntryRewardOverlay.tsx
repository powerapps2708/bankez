import { Modal, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, radius } from '@/constants/colors';

type Props = {
  visible: boolean;
  coins: number;
  xp: number;
  onContinue: () => void;
};

export function GameEntryRewardOverlay({ visible, coins, xp, onContinue }: Props) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onContinue}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.badge}>Welcome gift</Text>
          <Text style={styles.coins}>+{coins}</Text>
          <Text style={styles.coinsLabel}>coins</Text>
          <Text style={styles.xp}>+{xp} XP</Text>
          <View style={styles.action}>
            <Button title="Claim and continue" onPress={onContinue} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16,19,23,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 22,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  badge: {
    color: colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.6,
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  coins: { color: colors.textPrimary, fontSize: 40, fontWeight: '700' },
  coinsLabel: { color: colors.textMuted, fontSize: 12 },
  xp: { color: colors.textSecondary, fontSize: 14, marginTop: 6 },
  action: { alignSelf: 'stretch', marginTop: 16 },
});
