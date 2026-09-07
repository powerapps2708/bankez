import { StyleSheet, Text, View } from 'react-native';
import { colors, type } from '@/constants/colors';

type Props = {
  children: string;
  /** Optional right-hand hint, e.g. a count or status. */
  hint?: string;
};

export function SectionLabel({ children, hint }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{children}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 2,
    paddingHorizontal: 2,
  },
  label: type.label,
  hint: { color: colors.textMuted, fontSize: 12 },
});
