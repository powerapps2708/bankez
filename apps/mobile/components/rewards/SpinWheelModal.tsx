import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, elevation, radius, space } from '@/constants/colors';
import { ApiError } from '@/services/apiClient';
import {
  fetchSpinStatus,
  spinWheel,
  type SpinResult,
  type SpinSegmentPreview,
  type SpinStatus,
} from '@/services/spinService';

type Props = {
  visible: boolean;
  token: string;
  onClose: () => void;
  onReward?: () => void;
};

const SEGMENT_DEG = 360 / 6;
const WHEEL = 260;

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function WheelFace({ segments, rotation }: { segments: SpinSegmentPreview[]; rotation: Animated.Value }) {
  return (
    <Animated.View
      style={[
        styles.wheel,
        {
          transform: [
            {
              rotate: rotation.interpolate({
                inputRange: [0, 3600],
                outputRange: ['0deg', '3600deg'],
              }),
            },
          ],
        },
      ]}
    >
      {segments.map((seg, i) => (
        <View
          key={seg.id}
          style={[
            styles.segmentSlice,
            {
              backgroundColor: seg.color,
              transform: [{ rotate: `${i * SEGMENT_DEG}deg` }],
            },
          ]}
        >
          <Text style={styles.segmentLabel} numberOfLines={1}>
            {seg.label}
          </Text>
        </View>
      ))}
      <View style={styles.wheelHub}>
        <Text style={styles.hubStar}>✦</Text>
      </View>
    </Animated.View>
  );
}

export function SpinWheelModal({ visible, token, onClose, onReward }: Props) {
  const [status, setStatus] = useState<SpinStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rotation = useRef(new Animated.Value(0)).current;
  const rotationBase = useRef(0);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible || !token) return;
    setLoading(true);
    setResult(null);
    setError(null);
    rotation.setValue(0);
    rotationBase.current = 0;
    void fetchSpinStatus(token)
      .then(setStatus)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load spin wheel'))
      .finally(() => setLoading(false));
  }, [visible, token, rotation]);

  useEffect(() => {
    if (!visible || spinning) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, spinning, pulse]);

  function animateToSegment(segmentIndex: number, onDone: () => void) {
    const pointerOffset = SEGMENT_DEG / 2;
    const targetMod = (360 - segmentIndex * SEGMENT_DEG - pointerOffset + 360) % 360;
    const currentMod = rotationBase.current % 360;
    let delta = targetMod - currentMod;
    if (delta < 0) delta += 360;
    const total = rotationBase.current + 360 * 5 + delta;
    rotationBase.current = total;

    Animated.timing(rotation, {
      toValue: total,
      duration: 3400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(onDone);
  }

  async function handleSpin() {
    if (!status?.canSpin || spinning) return;
    setSpinning(true);
    setError(null);
    try {
      const spinResult = await spinWheel(token, randomUuid());
      animateToSegment(spinResult.segmentIndex, () => {
        setResult(spinResult);
        setSpinning(false);
        setStatus((prev) =>
          prev
            ? {
                ...prev,
                canSpin: false,
                lastSpinAt: spinResult.spunAt,
                lastReward: {
                  segmentId: spinResult.segmentId,
                  rewardType: spinResult.rewardType,
                  rewardValue: spinResult.rewardValue,
                  cosmeticAssetKey: spinResult.cosmeticAssetKey,
                },
              }
            : prev,
        );
        onReward?.();
      });
    } catch (err) {
      setSpinning(false);
      if (err instanceof ApiError && err.code === 'ALREADY_SPUN') {
        setError('Already spun today — come back tomorrow!');
        void fetchSpinStatus(token).then(setStatus);
      } else {
        setError(err instanceof Error ? err.message : 'Spin failed');
      }
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>

          <Text style={styles.kicker}>Daily reward</Text>
          <Text style={styles.title}>Spin & win</Text>
          <Text style={styles.sub}>One free spin every day — coins, XP, or a surprise cosmetic</Text>

          {loading ? (
            <ActivityIndicator color={colors.brandBlue} style={{ marginVertical: 48 }} />
          ) : error && !status ? (
            <Text style={styles.error}>{error}</Text>
          ) : status ? (
            <>
              <Animated.View style={[styles.wheelWrap, { transform: [{ scale: pulse }] }]}>
                <View style={styles.pointer} />
                <View style={styles.wheelGlow} />
                <WheelFace segments={status.segments} rotation={rotation} />
              </Animated.View>

              {result ? (
                <View style={styles.resultBox}>
                  <Text style={styles.resultTitle}>You won</Text>
                  <Text style={styles.resultLabel}>{result.label}</Text>
                  {result.rewardType === 'cosmetic' ? (
                    <Text style={styles.resultHint}>Equip it from your locker</Text>
                  ) : null}
                </View>
              ) : status.lastReward && !status.canSpin ? (
                <View style={styles.doneBox}>
                  <Text style={styles.doneHint}>Already claimed today</Text>
                  <Text style={styles.doneSub}>Next free spin after midnight</Text>
                </View>
              ) : (
                <Text style={styles.readyHint}>Tap spin and watch the wheel land</Text>
              )}

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Button
                title={spinning ? 'Spinning…' : status.canSpin ? 'Spin the wheel' : 'Come back tomorrow'}
                variant="primary"
                disabled={!status.canSpin || spinning}
                onPress={() => void handleSpin()}
              />
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16,19,23,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: 36,
    gap: space.sm,
    ...elevation.soft,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.divider,
    marginBottom: 4,
  },
  closeBtn: { position: 'absolute', right: 16, top: 16, zIndex: 2, padding: 6 },
  closeText: { color: colors.textMuted, fontSize: 18, fontWeight: '600' },
  kicker: {
    color: colors.rewardGold,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.4,
    marginTop: 8,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  sub: { color: colors.textMuted, textAlign: 'center', fontSize: 13, lineHeight: 18, marginBottom: 4 },
  wheelWrap: {
    alignSelf: 'center',
    width: WHEEL,
    height: WHEEL,
    marginVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelGlow: {
    position: 'absolute',
    width: WHEEL + 16,
    height: WHEEL + 16,
    borderRadius: (WHEEL + 16) / 2,
    backgroundColor: colors.goldTint,
    opacity: 0.55,
  },
  pointer: {
    position: 'absolute',
    top: -4,
    zIndex: 3,
    width: 0,
    height: 0,
    borderLeftWidth: 11,
    borderRightWidth: 11,
    borderBottomWidth: 20,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.brandBlue,
  },
  wheel: {
    width: WHEEL,
    height: WHEEL,
    borderRadius: WHEEL / 2,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: colors.card,
  },
  segmentSlice: {
    position: 'absolute',
    width: '50%',
    height: '50%',
    left: '50%',
    top: 0,
    transformOrigin: 'left bottom',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 20,
  },
  segmentLabel: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
    transform: [{ rotate: '30deg' }],
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  wheelHub: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.rewardGold,
    top: WHEEL / 2 - 21,
    left: WHEEL / 2 - 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubStar: { color: colors.rewardGold, fontSize: 16, fontWeight: '700' },
  resultBox: {
    backgroundColor: colors.brandTint,
    borderRadius: radius.xl,
    padding: space.lg,
    alignItems: 'center',
    gap: 4,
  },
  resultTitle: {
    color: colors.brandBlue,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  resultLabel: { color: colors.textPrimary, fontWeight: '800', fontSize: 22 },
  resultHint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  doneBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: space.md,
    alignItems: 'center',
    gap: 2,
  },
  doneHint: { color: colors.textPrimary, textAlign: 'center', fontSize: 14, fontWeight: '700' },
  doneSub: { color: colors.textMuted, textAlign: 'center', fontSize: 12 },
  readyHint: { color: colors.textMuted, textAlign: 'center', fontSize: 13 },
  error: { color: colors.errorSoft, textAlign: 'center', fontSize: 13 },
});
