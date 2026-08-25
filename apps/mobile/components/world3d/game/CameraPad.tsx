import { useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

const SIZE = 120;

type Props = {
  onDrag: (dx: number, dy: number) => void;
};

export function CameraPad({ onDrag }: Props) {
  const last = useRef({ x: 0, y: 0 });

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_, g) => {
        last.current = { x: g.x0, y: g.y0 };
      },
      onPanResponderMove: (_, g) => {
        const dx = g.moveX - last.current.x;
        const dy = g.moveY - last.current.y;
        last.current = { x: g.moveX, y: g.moveY };
        onDrag(dx, dy);
      },
      onPanResponderRelease: () => {
        last.current = { x: 0, y: 0 };
      },
    }),
  ).current;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>LOOK</Text>
      <View style={styles.pad} {...pan.panHandlers}>
        <Text style={styles.icon}>👁</Text>
        <Text style={styles.hint}>Drag to turn camera</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  label: {
    color: '#fbbf24',
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  pad: {
    width: SIZE,
    height: SIZE,
    borderRadius: 16,
    backgroundColor: 'rgba(15,23,42,0.72)',
    borderWidth: 2,
    borderColor: 'rgba(251,191,36,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  icon: { fontSize: 22 },
  hint: { color: 'rgba(255,255,255,0.55)', fontSize: 9, fontWeight: '600', textAlign: 'center' },
});
