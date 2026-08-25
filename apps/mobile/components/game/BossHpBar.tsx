import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

type Props = {
  hp: number;
  maxHp: number;
  bossName?: string;
};

export function BossHpBar({ hp, maxHp, bossName = 'BOSS' }: Props) {
  const pct = maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{bossName}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.hp}>{hp}/{maxHp} HP</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginBottom: 8 },
  label: { color: colors.errorSoft, fontWeight: '900', letterSpacing: 1, fontSize: 12 },
  track: {
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.errorSoft,
    borderRadius: 999,
  },
  hp: { color: colors.textSecondary, fontWeight: '700', fontSize: 12, textAlign: 'right' },
});
