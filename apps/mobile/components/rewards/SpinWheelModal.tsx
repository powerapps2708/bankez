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
import { colors } from '@/constants/colors';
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
      <View style={styles.wheelHub} />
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
      duration: 3200,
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
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>

          <Text style={styles.title}>DAILY SPIN</Text>
          <Text style={styles.sub}>One free spin every day — rewards from the server</Text>

          {loading ? (
            <ActivityIndicator color={colors.neonCyan} style={{ marginVertical: 40 }} />
          ) : error && !status ? (
            <Text style={styles.error}>{error}</Text>
          ) : status ? (
            <>
              <View style={styles.wheelWrap}>
                <View style={styles.pointer} />
                <WheelFace segments={status.segments} rotation={rotation} />
              </View>

              {result ? (
                <View style={styles.resultBox}>
                  <Text style={styles.resultTitle}>You won!</Text>
                  <Text style={styles.resultLabel}>{result.label}</Text>
                  {result.rewardType === 'cosmetic' ? (
                    <Text style={styles.resultHint}>Check My Locker to equip ✨</Text>
                  ) : null}
                </View>
              ) : status.lastReward && !status.canSpin ? (
                <Text style={styles.doneHint}>Today's reward claimed. Next spin after midnight IST.</Text>
              ) : null}

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Button
                title={spinning ? 'Spinning…' : status.canSpin ? 'SPIN!' : 'Come back tomorrow'}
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

const WHEEL = 240;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    gap: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  closeBtn: { alignSelf: 'flex-end', padding: 4 },
  closeText: { color: colors.textMuted, fontSize: 20, fontWeight: '700' },
  title: { color: colors.textPrimary, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  sub: { color: colors.textSecondary, textAlign: 'center', fontWeight: '600', fontSize: 13 },
  wheelWrap: { alignSelf: 'center', width: WHEEL, height: WHEEL, marginVertical: 12 },
  pointer: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    zIndex: 2,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 18,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.rewardGold,
  },
  wheel: {
    width: WHEEL,
    height: WHEEL,
    borderRadius: WHEEL / 2,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: colors.rewardGold,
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
    paddingTop: 18,
  },
  segmentLabel: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 11,
    transform: [{ rotate: '30deg' }],
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  wheelHub: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1e293b',
    borderWidth: 3,
    borderColor: colors.neonCyan,
    top: WHEEL / 2 - 18,
    left: WHEEL / 2 - 18,
  },
  resultBox: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.rewardGold,
  },
  resultTitle: { color: colors.rewardGold, fontWeight: '900', fontSize: 14 },
  resultLabel: { color: colors.textPrimary, fontWeight: '800', fontSize: 20, marginTop: 4 },
  resultHint: { color: colors.textSecondary, fontSize: 12, marginTop: 6, fontWeight: '600' },
  doneHint: { color: colors.textMuted, textAlign: 'center', fontWeight: '600', fontSize: 13 },
  error: { color: colors.errorSoft, textAlign: 'center', fontWeight: '600' },
});
