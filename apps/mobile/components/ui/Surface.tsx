import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, elevation, radius, space } from '@/constants/colors';

type Level = 'hero' | 'card' | 'plain';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  /** hero = primary action · card = secondary container · plain = no chrome */
  level?: Level;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
};

/**
 * Hierarchy container — use sparingly.
 * Prefer plain/open sections; one hero per screen; cards only for interaction.
 */
export function Surface({ children, onPress, level = 'card', style, contentStyle }: Props) {
  const body = (
    <View
      style={[
        level === 'hero' && styles.hero,
        level === 'card' && styles.card,
        level === 'plain' && styles.plain,
        style,
      ]}
    >
      <View style={[styles.inner, contentStyle]}>{children}</View>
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
  hero: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...elevation.soft,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  plain: {
    backgroundColor: 'transparent',
  },
  inner: {
    padding: space.lg,
    gap: space.sm,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
});
