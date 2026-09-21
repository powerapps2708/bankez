import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, elevation, radius, space } from '@/constants/colors';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  /** Kept for call-site compat — accent stripe removed to cut visual noise */
  accent?: string;
  mark?: string;
  gradient?: readonly [string, string];
  style?: ViewStyle;
  contentStyle?: ViewStyle;
};

/** Secondary interactive card — soft border, no rainbow accents. */
export function GameCard({ children, onPress, style, contentStyle }: Props) {
  const body = (
    <View style={[styles.shell, style]}>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
        {body}
      </Pressable>
    );
  }
  return body;
}

const styles = StyleSheet.create({
  shell: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    ...elevation.soft,
  },
  content: { padding: space.lg, gap: space.sm },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
});
