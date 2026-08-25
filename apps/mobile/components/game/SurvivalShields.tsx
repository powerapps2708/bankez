import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

type Props = {
  total: number;
  remaining: number;
};

export function SurvivalShields({ total, remaining }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <Text key={i} style={[styles.shield, i < remaining ? styles.active : styles.broken]}>
          {i < remaining ? '🛡️' : '💔'}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  shield: { fontSize: 18 },
  active: { opacity: 1 },
  broken: { opacity: 0.35 },
});
