import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  type GestureResponderEvent,
  type PanResponderGestureState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius } from '@/constants/colors';

type Point = { x: number; y: number };
type Stroke = { id: number; groupId: number; points: Point[] };

const INK_WIDTH = 2.6;
/** Points closer than this to the previous one are dropped — keeps view count sane. */
const MIN_POINT_DISTANCE = 2.5;
/**
 * A live stroke re-renders on every touch move, so it is flushed into the
 * memoised committed layer once it gets this long. Undo still works because
 * chunks of one gesture share a groupId.
 */
const CHUNK_SIZE = 28;
/**
 * Every point is a View, so ink has a hard ceiling. 1600 is roughly 4000px of
 * stroke — far more than a few lines of working — and keeps the layer cheap
 * enough to reconcile on low-end phones.
 */
const MAX_POINTS = 1600;

let nextStrokeId = 0;

function Segment({ from, to }: { from: Point; to: Point }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (from.x + to.x) / 2 - length / 2,
        top: (from.y + to.y) / 2 - INK_WIDTH / 2,
        width: length,
        height: INK_WIDTH,
        borderRadius: INK_WIDTH / 2,
        backgroundColor: colors.textPrimary,
        transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }}
    />
  );
}

/** Committed strokes never change, so memo keeps reconciliation cheap. */
const StrokePath = memo(function StrokePath({ stroke }: { stroke: Stroke }) {
  const { points } = stroke;

  if (points.length === 1) {
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: points[0].x - INK_WIDTH / 2,
          top: points[0].y - INK_WIDTH / 2,
          width: INK_WIDTH,
          height: INK_WIDTH,
          borderRadius: INK_WIDTH / 2,
          backgroundColor: colors.textPrimary,
        }}
      />
    );
  }

  return (
    <>
      {points.slice(1).map((point, i) => (
        <Segment key={i} from={points[i]} to={point} />
      ))}
    </>
  );
});

/** Only re-renders when a stroke is committed, undone or cleared. */
const InkLayer = memo(function InkLayer({ strokes }: { strokes: Stroke[] }) {
  return (
    <>
      {strokes.map((stroke) => (
        <StrokePath key={stroke.id} stroke={stroke} />
      ))}
    </>
  );
});

type Props = {
  height: number;
  /** Extra room below the canvas when nothing else sits between it and the edge. */
  bottomInset?: number;
  onClose: () => void;
};

export function Scratchpad({ height, bottomInset = 0, onClose }: Props) {
  const [committed, setCommitted] = useState<Stroke[]>([]);
  const [live, setLive] = useState<Point[]>([]);

  const liveRef = useRef<Point[]>([]);
  const groupRef = useRef(0);
  const pointCountRef = useRef(0);
  const originRef = useRef<Point>({ x: 0, y: 0 });

  const flush = useCallback((points: Point[], groupId: number) => {
    if (points.length === 0) return;
    setCommitted((prev) => [...prev, { id: nextStrokeId++, groupId, points }]);
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        // Claim the gesture so the parent ScrollView doesn't steal vertical drags.
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,

        onPanResponderGrant: (event: GestureResponderEvent) => {
          if (pointCountRef.current >= MAX_POINTS) return;
          groupRef.current += 1;
          const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
          originRef.current = point;
          liveRef.current = [point];
          pointCountRef.current += 1;
          setLive(liveRef.current);
        },

        onPanResponderMove: (_event, gesture: PanResponderGestureState) => {
          if (liveRef.current.length === 0 || pointCountRef.current >= MAX_POINTS) return;

          // locationX/Y is unreliable mid-drag on Android, so track from the
          // grant point using the gesture's total translation instead.
          const point = {
            x: originRef.current.x + gesture.dx,
            y: originRef.current.y + gesture.dy,
          };
          const last = liveRef.current[liveRef.current.length - 1];
          if (Math.hypot(point.x - last.x, point.y - last.y) < MIN_POINT_DISTANCE) return;

          pointCountRef.current += 1;

          if (liveRef.current.length >= CHUNK_SIZE) {
            flush([...liveRef.current, point], groupRef.current);
            liveRef.current = [point];
          } else {
            liveRef.current = [...liveRef.current, point];
          }
          setLive(liveRef.current);
        },

        onPanResponderRelease: () => {
          flush(liveRef.current, groupRef.current);
          liveRef.current = [];
          setLive([]);
        },
        onPanResponderTerminate: () => {
          flush(liveRef.current, groupRef.current);
          liveRef.current = [];
          setLive([]);
        },
      }),
    [flush],
  );

  const undo = useCallback(() => {
    setCommitted((prev) => {
      if (prev.length === 0) return prev;
      const lastGroup = prev[prev.length - 1].groupId;
      const next = prev.filter((s) => s.groupId !== lastGroup);
      pointCountRef.current = next.reduce((sum, s) => sum + s.points.length, 0);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setCommitted([]);
    liveRef.current = [];
    pointCountRef.current = 0;
    setLive([]);
  }, []);

  const isEmpty = committed.length === 0 && live.length === 0;
  const ruleCount = Math.max(0, Math.floor((height - 40) / 30));

  return (
    <View style={[styles.wrap, { height: height + bottomInset, paddingBottom: bottomInset }]}>
      <View style={styles.toolbar}>
        <Text style={styles.label}>Rough work</Text>
        <View style={styles.tools}>
          <ToolButton icon="arrow-undo-outline" onPress={undo} disabled={isEmpty} />
          <ToolButton icon="trash-outline" onPress={clear} disabled={isEmpty} />
          <ToolButton icon="chevron-down" onPress={onClose} />
        </View>
      </View>

      <View style={styles.canvas} {...panResponder.panHandlers}>
        {Array.from({ length: ruleCount }, (_, i) => (
          <View key={i} pointerEvents="none" style={[styles.rule, { top: (i + 1) * 30 }]} />
        ))}

        <InkLayer strokes={committed} />
        {live.length > 0 ? (
          <StrokePath stroke={{ id: -1, groupId: -1, points: live }} />
        ) : null}

        {isEmpty ? (
          <View pointerEvents="none" style={styles.hint}>
            <Text style={styles.hintText}>Draw here to work it out</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function ToolButton({
  icon,
  onPress,
  disabled,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [styles.tool, pressed && styles.toolPressed]}
    >
      <Ionicons
        name={icon}
        size={17}
        color={disabled ? colors.locked : colors.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.bgDeep,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tool: { padding: 6, borderRadius: radius.sm },
  toolPressed: { backgroundColor: colors.surface },
  canvas: {
    flex: 1,
    marginHorizontal: 10,
    marginBottom: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  rule: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.divider,
  },
  hint: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  hintText: { color: colors.locked, fontSize: 13 },
});
