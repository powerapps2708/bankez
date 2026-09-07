import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraPad } from '@/components/world3d/game/CameraPad';
import { VirtualJoystick } from '@/components/world3d/game/VirtualJoystick';
import { colors } from '@/constants/colors';
import { useCountUp } from '@/hooks/useCountUp';
import type { WorldPlacement } from '@/types';

type Props = {
  coins: number;
  landLabel?: string;
  buildMode: boolean;
  nearEnter: WorldPlacement | null;
  nearQuiz: boolean;
  onExit: () => void;
  onToggleBuild: () => void;
  onOpenShowcase?: () => void;
  onInteract: () => void;
  onEnterBuilding: (p: WorldPlacement) => void;
  onJump: () => void;
  onSprint: (active: boolean) => void;
  onToggleSit: () => void;
  sitting: boolean;
  sprinting: boolean;
  touchMove: (forward: number, strafe: number) => void;
  touchCamera: (dx: number, dy: number) => void;
  onRotatePlace?: () => void;
  movingPlacementId?: string | null;
  placementRotation?: number;
  coinAnimateFrom?: number | null;
};

export function GameHUD({
  coins,
  landLabel,
  buildMode,
  nearEnter,
  nearQuiz,
  onExit,
  onToggleBuild,
  onOpenShowcase,
  onInteract,
  onEnterBuilding,
  onJump,
  onSprint,
  onToggleSit,
  sitting,
  sprinting,
  touchMove,
  touchCamera,
  onRotatePlace,
  placementRotation = 0,
  coinAnimateFrom,
}: Props) {
  const shouldAnimateCoins = coinAnimateFrom != null && coinAnimateFrom !== coins;
  const displayCoins = useCountUp(coins, {
    from: coinAnimateFrom ?? coins,
    enabled: shouldAnimateCoins,
  });
  const [showHelp, setShowHelp] = useState(true);

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View style={styles.top}>
        <Pressable onPress={onExit} style={styles.pill} accessibilityLabel="Exit world">
          <Text style={styles.pillText}>✕ Exit</Text>
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>MY WORLD</Text>
          {landLabel ? <Text style={styles.landLabel}>{landLabel}</Text> : null}
          <Text style={[styles.coins, shouldAnimateCoins && styles.coinsPulse]}>🪙 {displayCoins}</Text>
        </View>
        <View style={styles.topRight}>
          {onOpenShowcase ? (
            <Pressable onPress={onOpenShowcase} style={styles.pill} accessibilityLabel="Share world">
              <Text style={styles.pillText}>👥</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => setShowHelp((v) => !v)} style={styles.pill}>
            <Text style={styles.pillText}>{showHelp ? '?' : 'i'}</Text>
          </Pressable>
        </View>
      </View>

      {showHelp ? (
        <View style={styles.helpCard} pointerEvents="none">
          <Text style={styles.helpTitle}>HOW TO PLAY</Text>
          <Text style={styles.helpLine}>🕹 Left stick — Walk & run</Text>
          <Text style={styles.helpLine}>👁 Right pad — Turn camera</Text>
          <Text style={styles.helpLine}>⬆ Jump · ⚡ Run · 🪑 Sit · 🛠 Build</Text>
          {Platform.OS === 'web' ? (
            <Text style={styles.helpLine}>⌨️ WASD + mouse also work on web</Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actionBar}>
        <Pressable
          style={[styles.actionBtn, buildMode && styles.actionBtnActive]}
          onPress={onToggleBuild}
        >
          <Text style={styles.actionIcon}>{buildMode ? '▶' : '🛠'}</Text>
          <Text style={styles.actionLabel}>{buildMode ? 'Explore' : 'Build'}</Text>
        </Pressable>

        {nearQuiz ? (
          <Pressable style={[styles.actionBtn, styles.actionBtnHighlight]} onPress={onInteract}>
            <Text style={styles.actionIcon}>📚</Text>
            <Text style={styles.actionLabel}>Quiz</Text>
          </Pressable>
        ) : null}

        {nearEnter ? (
          <Pressable
            style={[styles.actionBtn, styles.actionBtnHighlight, styles.enterBtnLarge]}
            onPress={() => onEnterBuilding(nearEnter)}
          >
            <Text style={styles.actionIcon}>{nearEnter.building.emoji}</Text>
            <Text style={styles.actionLabel}>ENTER {nearEnter.building.name.toUpperCase()}</Text>
          </Pressable>
        ) : null}
      </View>

      {!buildMode ? (
        <View style={styles.controlsRow} pointerEvents="box-none">
          <VirtualJoystick
            label="MOVE"
            hint="Drag to walk"
            onChange={(f, s) => touchMove(f, s)}
          />

          <View style={styles.rightCluster}>
            <Pressable
              style={styles.jumpBtn}
              onPress={onJump}
              accessibilityLabel="Jump once"
            >
              <Text style={styles.jumpIcon}>⬆</Text>
              <Text style={styles.jumpLabel}>JUMP</Text>
            </Pressable>
            <Pressable
              style={[styles.sprintBtn, sitting && styles.sitBtnActive]}
              onPress={onToggleSit}
            >
              <Text style={styles.sprintIcon}>🪑</Text>
              <Text style={styles.sprintLabel}>{sitting ? 'STAND' : 'SIT'}</Text>
            </Pressable>
            <Pressable
              style={[styles.sprintBtn, sprinting && styles.runBtnActive]}
              onPressIn={() => onSprint(true)}
              onPressOut={() => onSprint(false)}
            >
              <Text style={styles.sprintIcon}>⚡</Text>
              <Text style={styles.sprintLabel}>RUN</Text>
            </Pressable>
            <CameraPad onDrag={(dx, dy) => touchCamera(dx, dy)} />
          </View>
        </View>
      ) : (
        <View style={styles.buildBar} pointerEvents="box-none">
          <View style={styles.buildHint} pointerEvents="none">
            <Text style={styles.buildHintText}>
              {Platform.OS === 'web'
                ? 'Tap ground to place · green = ok · red = blocked'
                : 'Tap ground · green = ok · red = blocked'}
            </Text>
          </View>
          {onRotatePlace ? (
            <Pressable style={styles.rotateBtn} onPress={onRotatePlace}>
              <Text style={styles.rotateIcon}>↻</Text>
              <Text style={styles.rotateLabel}>ROT {placementRotation % 4}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    padding: 14,
    paddingTop: 52,
    paddingBottom: 16,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleWrap: { alignItems: 'center' },
  title: { color: '#fff', fontWeight: '900', fontSize: 16, letterSpacing: 1 },
  landLabel: { color: 'rgba(255,255,255,0.72)', fontWeight: '700', fontSize: 11, marginTop: 2 },
  coins: { color: colors.rewardGold, fontWeight: '900', fontSize: 14 },
  coinsPulse: { fontSize: 16, color: '#fde047' },
  pill: {
    backgroundColor: 'rgba(15,23,42,0.82)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillText: { color: colors.neonCyan, fontWeight: '800', fontSize: 13 },
  helpCard: {
    alignSelf: 'center',
    backgroundColor: 'rgba(15,23,42,0.78)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(6,182,212,0.25)',
    gap: 3,
    maxWidth: 320,
  },
  helpTitle: { color: colors.neonCyan, fontWeight: '900', fontSize: 11, letterSpacing: 1, marginBottom: 2 },
  helpLine: { color: 'rgba(255,255,255,0.82)', fontSize: 11, fontWeight: '600' },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignSelf: 'flex-start',
  },
  actionBtn: {
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 72,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  actionBtnActive: { borderColor: colors.neonCyan, backgroundColor: 'rgba(6,182,212,0.15)' },
  actionBtnHighlight: { borderColor: colors.rewardGold, backgroundColor: 'rgba(251,191,36,0.12)' },
  enterBtnLarge: { minWidth: 120, paddingHorizontal: 18 },
  actionIcon: { fontSize: 18 },
  actionLabel: { color: '#fff', fontWeight: '800', fontSize: 10, marginTop: 2 },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  rightCluster: { alignItems: 'flex-end', gap: 8 },
  jumpBtn: {
    backgroundColor: 'rgba(34,197,94,0.25)',
    borderWidth: 2,
    borderColor: '#22c55e',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 72,
  },
  jumpIcon: { color: '#fff', fontWeight: '900', fontSize: 18 },
  jumpLabel: { color: '#bbf7d0', fontWeight: '900', fontSize: 9, letterSpacing: 0.8 },
  sprintBtn: {
    backgroundColor: 'rgba(251,191,36,0.18)',
    borderWidth: 2,
    borderColor: '#fbbf24',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 72,
  },
  sprintIcon: { fontSize: 16 },
  sprintLabel: { color: '#fde68a', fontWeight: '900', fontSize: 9, letterSpacing: 0.8 },
  sitBtnActive: { borderColor: '#a78bfa', backgroundColor: 'rgba(167,139,250,0.22)' },
  runBtnActive: { borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,0.28)' },
  buildHint: { alignItems: 'center', paddingBottom: 4, flex: 1 },
  buildHintText: { color: 'rgba(255,255,255,0.75)', fontWeight: '600', fontSize: 12, textAlign: 'center' },
  buildBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingBottom: 8 },
  rotateBtn: {
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neonCyan,
  },
  rotateIcon: { color: colors.neonCyan, fontSize: 22, fontWeight: '900' },
  rotateLabel: { color: '#fff', fontWeight: '800', fontSize: 9, marginTop: 2 },
});
