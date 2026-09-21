import { StyleSheet, Text, View } from 'react-native';
import { colors, space, type } from '@/constants/colors';

type Props = {
  value: string | number;
  label: string;
};

/** Quiet stat — no colored bubbles competing. */
export function StatBubble({ value, label }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    gap: 2,
    paddingVertical: space.sm,
  },
  value: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  label: { ...type.meta },
});
