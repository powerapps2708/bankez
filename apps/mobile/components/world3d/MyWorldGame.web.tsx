import { Canvas } from '@react-three/fiber';
import { router } from 'expo-router';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameHUD } from '@/components/world3d/game/GameHUD.web';
import { createGameRefs } from '@/components/world3d/game/gameState';
import {
  applyTouchCameraInput,
  applyTouchMoveInput,
  clearPlayerActionState,
  queueJumpInput,
  setSprintInput,
  toggleSit,
  useGameInputWeb,
} from '@/components/world3d/game/useGameInput.web';
import { WorldScene } from '@/components/world3d/game/WorldScene';
import type { MyWorldGameProps } from '@/components/world3d/MyWorldGame.types';
import { colors } from '@/constants/colors';
import type { WorldPlacement } from '@/types';

export type Props = MyWorldGameProps;

export function MyWorldGame({
  world,
  buildMode,
  selectedBuilding,
  movingPlacementId,
  onPlaceAt,
  onOpenBuild,
  onOpenShowcase,
  onExit,
  coinAnimateFrom,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const gameRefs = useRef(createGameRefs());
  const focusRef = useRef<HTMLDivElement | null>(null);
  const [nearEnter, setNearEnter] = useState<WorldPlacement | null>(null);
  const [nearQuiz, setNearQuiz] = useState(false);
  const [sitting, setSitting] = useState(false);
  const [sprinting, setSprinting] = useState(false);
  const [placementRotation, setPlacementRotation] = useState(0);

  const canvasH = Math.max(400, height - insets.top - insets.bottom);

  useGameInputWeb(gameRefs, true, focusRef);

  useEffect(() => {
    gameRefs.current.mode = buildMode && selectedBuilding ? 'place' : 'explore';
    if (buildMode) {
      clearPlayerActionState(gameRefs);
      setSitting(false);
    }
  }, [buildMode, selectedBuilding]);

  useEffect(() => {
    const tick = () => {
      const g = gameRefs.current;
      setSitting(g.sitting);
      setSprinting(g.input.sprint || g.sprinting);
      const input = g.input;
      if (input.interact) {
        input.interact = false;
        if (g.nearQuiz) {
          router.push('/session?type=practice');
        } else if (g.nearEnter) {
          router.push({
            pathname: '/world-room/[layoutId]',
            params: { layoutId: g.nearEnter.id },
          });
        }
      }
      if (input.rotatePlace && g.mode === 'place') {
        input.rotatePlace = false;
        g.placementRotation = (g.placementRotation + 1) % 4;
        setPlacementRotation(g.placementRotation);
      }
      if (input.cancel && g.mode === 'place') {
        input.cancel = false;
        onOpenBuild();
      }
    };
    const id = setInterval(tick, 32);
    return () => clearInterval(id);
  }, [onOpenBuild]);

  const handleEnter = useCallback((p: WorldPlacement) => {
    router.push({ pathname: '/world-room/[layoutId]', params: { layoutId: p.id } });
  }, []);

  const handleJump = useCallback(() => {
    queueJumpInput(gameRefs);
  }, []);

  const handleSprint = useCallback((active: boolean) => {
    setSprintInput(gameRefs, active);
  }, []);

  const handleToggleSit = useCallback(() => {
    setSitting(toggleSit(gameRefs));
  }, []);

  const handleInteract = useCallback(() => {
    router.push('/session?type=practice');
  }, []);

  useEffect(() => {
    gameRefs.current.placementRotation = 0;
    setPlacementRotation(0);
  }, [selectedBuilding?.id, movingPlacementId]);

  const handlePlaceAt = useCallback(
    (x: number, y: number) => {
      onPlaceAt(x, y, gameRefs.current.placementRotation);
    },
    [onPlaceAt],
  );

  const handleRotatePlace = useCallback(() => {
    const g = gameRefs.current;
    if (g.mode !== 'place') return;
    g.placementRotation = (g.placementRotation + 1) % 4;
    setPlacementRotation(g.placementRotation);
  }, []);

  return (
    <View style={styles.root}>
      <Pressable
        ref={focusRef as never}
        style={[styles.canvasWrap, { width, height: canvasH }]}
        tabIndex={0}
        onPress={() => focusRef.current?.focus?.()}
      >
        <Suspense
          fallback={
            <View style={styles.loader}>
              <ActivityIndicator color={colors.neonCyan} size="large" />
              <Text style={styles.loaderText}>Loading your world…</Text>
            </View>
          }
        >
          <Canvas
            shadows
            style={{ width, height: canvasH }}
            camera={{ fov: 50, near: 0.1, far: 150, position: [0, 8, 12] }}
            gl={{ antialias: true, alpha: false }}
          >
            <WorldScene
              world={world}
              refs={gameRefs}
              selectedBuilding={selectedBuilding}
              movingPlacementId={movingPlacementId}
              placementRotation={placementRotation}
              onNearEnterChange={setNearEnter}
              onNearQuizChange={setNearQuiz}
              onPlaceAt={handlePlaceAt}
            />
          </Canvas>
        </Suspense>
      </Pressable>

      <GameHUD
        coins={world.coins ?? 0}
        landLabel={world.land.label}
        buildMode={buildMode && Boolean(selectedBuilding)}
        nearEnter={nearEnter}
        nearQuiz={nearQuiz}
        onExit={onExit}
        onToggleBuild={onOpenBuild}
        onOpenShowcase={onOpenShowcase}
        onInteract={handleInteract}
        onEnterBuilding={handleEnter}
        onJump={handleJump}
        onSprint={handleSprint}
        onToggleSit={handleToggleSit}
        sitting={sitting}
        sprinting={sprinting}
        touchMove={(f, s) => applyTouchMoveInput(gameRefs, f, s)}
        touchCamera={(dx, dy) => applyTouchCameraInput(gameRefs, dx * 0.004, dy * 0.003)}
        onRotatePlace={handleRotatePlace}
        placementRotation={placementRotation}
        movingPlacementId={movingPlacementId}
        coinAnimateFrom={coinAnimateFrom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#8fd4ff' },
  canvasWrap: { backgroundColor: '#8fd4ff' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loaderText: { color: '#fff', fontWeight: '700' },
});
