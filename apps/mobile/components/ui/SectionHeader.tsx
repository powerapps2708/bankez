import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, space, type } from '@/constants/colors';

type Props = {
  title: string;
  hint?: string;
  style?: ViewStyle;
};

/** Open section label — not a card. */
export function SectionHeader({ title, hint, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: space.sm,
    marginBottom: space.xs,
  },
  title: { ...type.sectionTitle },
  hint: { ...type.meta, color: colors.textMuted },
});
