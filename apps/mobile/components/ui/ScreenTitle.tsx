import { StyleSheet, Text, View } from 'react-native';
import { colors, type } from '@/constants/colors';

type Props = {
  title: string;
  /** One line telling the user what this screen is for. */
  subtitle?: string;
};

/** Title block for top-level tab screens, which have no back button. */
export function ScreenTitle({ title, subtitle }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 2, marginBottom: 6 },
  title: type.title,
  subtitle: { ...type.sub, color: colors.textMuted },
});
