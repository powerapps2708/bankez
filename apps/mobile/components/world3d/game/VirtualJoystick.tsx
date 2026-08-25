import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';

const PAD = 120;
const KNOB = 46;
const MAX = (PAD - KNOB) / 2;

type Props = {
  label: string;
  hint: string;
  onChange: (forward: number, strafe: number) => void;
};

/** Camera-relative move stick: drag up = walk forward, drag right = strafe right. */
export function VirtualJoystick({ label, hint, onChange }: Props) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef(false);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        active.current = true;
      },
      onPanResponderMove: (_, g) => {
        const x = Math.max(-MAX, Math.min(MAX, g.dx));
        const y = Math.max(-MAX, Math.min(MAX, g.dy));
        setKnob({ x, y });
        const strafe = x / MAX;
        const forward = -y / MAX;
        onChange(forward, strafe);
      },
      onPanResponderRelease: () => {
        active.current = false;
        setKnob({ x: 0, y: 0 });
        onChange(0, 0);
      },
      onPanResponderTerminate: () => {
        active.current = false;
        setKnob({ x: 0, y: 0 });
        onChange(0, 0);
      },
    }),
  ).current;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.pad} {...pan.panHandlers}>
        <View style={styles.ring} />
        <View style={[styles.knob, { transform: [{ translateX: knob.x }, { translateY: knob.y }] }]}>
          <Text style={styles.knobIcon}>⌂</Text>
        </View>
      </View>
      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  label: {
    color: colors.neonCyan,
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  pad: {
    width: PAD,
    height: PAD,
    borderRadius: PAD / 2,
    backgroundColor: 'rgba(15,23,42,0.72)',
    borderWidth: 2,
    borderColor: 'rgba(6,182,212,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: PAD - 16,
    height: PAD - 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: 'rgba(6,182,212,0.35)',
    borderWidth: 2,
    borderColor: colors.neonCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobIcon: { color: '#fff', fontWeight: '900', fontSize: 16 },
  hint: { color: 'rgba(255,255,255,0.55)', fontSize: 9, fontWeight: '600' },
});
