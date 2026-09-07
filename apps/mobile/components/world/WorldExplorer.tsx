import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CharacterRenderer } from '@/components/character/CharacterRenderer';
import { Button } from '@/components/ui/Button';
import { WORLD_CELL, WorldGrid } from '@/components/world/MyWorldView';
import { colors } from '@/constants/colors';
import type { BuildingCatalogItem, MyWorldData, WorldPlacement } from '@/types';
import {
  canWalkTo,
  findSpawnPosition,
  getEnterableBuilding,
  stepFromInput,
  stepToward,
  type GridPos,
} from '@/utils/worldMovement';

type Mode = 'explore' | 'build';

type Props = {
  world: MyWorldData;
  buildMode: boolean;
  selectedBuilding: BuildingCatalogItem | null;
  onCellPress: (x: number, y: number) => void;
  onPlacementPress: (placement: WorldPlacement) => void;
  onPlacementLongPress: (placement: WorldPlacement) => void;
  onOpenBuild: () => void;
  onExit: () => void;
};

export function WorldExplorer({
  world,
  buildMode,
  selectedBuilding,
  onCellPress,
  onPlacementPress,
  onPlacementLongPress,
  onOpenBuild,
  onExit,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = Dimensions.get('window');
  const viewportH = screenH - insets.top - insets.bottom;

  const gridWidth = world.land.gridWidth;
  const gridHeight = world.land.gridHeight;
  const placements = [...world.landPlacements, ...(world.arenaPlacements ?? [])];

  const [cameraAngle, setCameraAngle] = useState(0);
  const [zoom, setZoom] = useState(1.15);
  const [playerPos, setPlayerPos] = useState<GridPos>(() =>
    findSpawnPosition(gridWidth, gridHeight, placements),
  );

  useEffect(() => {
    setPlayerPos(findSpawnPosition(gridWidth, gridHeight, placements));
  }, [gridWidth, gridHeight, placements.length]);

  const cameraSteps = Math.round(cameraAngle / 90) % 4;
  const mode: Mode = buildMode ? 'build' : 'explore';
  const enterTarget = useMemo(
    () => (mode === 'explore' ? getEnterableBuilding(playerPos, placements) : null),
    [mode, playerPos, placements],
  );

  const tryMove = useCallback(
    (dx: number, dy: number) => {
      const next = { x: playerPos.x + dx, y: playerPos.y + dy };
      if (canWalkTo(next.x, next.y, placements, gridWidth, gridHeight)) {
        setPlayerPos(next);
      }
    },
    [playerPos, placements, gridWidth, gridHeight],
  );

  const moveInput = useCallback(
    (input: 'up' | 'down' | 'left' | 'right') => {
      const { x, y } = stepFromInput(input, cameraSteps);
      tryMove(x, y);
    },
    [cameraSteps, tryMove],
  );

  const handleExploreTap = useCallback(
    (x: number, y: number) => {
      if (buildMode) {
        onCellPress(x, y);
        return;
      }
      const target = { x, y };
      if (target.x === playerPos.x && target.y === playerPos.y) return;
      const step = stepToward(playerPos, target);
      if (canWalkTo(step.x, step.y, placements, gridWidth, gridHeight)) {
        setPlayerPos(step);
      }
    },
    [buildMode, onCellPress, playerPos, placements, gridWidth, gridHeight],
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (buildMode) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') moveInput('up');
      else if (key === 'arrowdown' || key === 's') moveInput('down');
      else if (key === 'arrowleft' || key === 'a') moveInput('left');
      else if (key === 'arrowright' || key === 'd') moveInput('right');
      else if (key === 'q') setCameraAngle((a) => a - 90);
      else if (key === 'e') setCameraAngle((a) => a + 90);
      else if (key === 'enter' && enterTarget) onPlacementPress(enterTarget);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [buildMode, moveInput, enterTarget, onPlacementPress]);

  const playerPx = (playerPos.x + 0.5) * WORLD_CELL;
  const playerPy = (playerPos.y + 0.5) * WORLD_CELL;

  const worldTransform: ViewStyle['transform'] = [
    { translateX: screenW / 2 },
    { translateY: viewportH / 2 },
    { rotate: `${cameraAngle}deg` },
    { scale: zoom },
    { translateX: -playerPx },
    { translateY: -playerPy },
  ];

  return (
    <View style={styles.root}>
      <View style={[styles.viewport, { height: viewportH }]}>
        <View style={[styles.worldStage, { transform: worldTransform }]}>
          <WorldGrid
            gridWidth={gridWidth}
            gridHeight={gridHeight}
            placements={placements}
            character={world.character}
            isOwner={world.isOwner}
            buildMode={buildMode}
            selectedBuilding={selectedBuilding}
            playerPos={playerPos}
            onCellPress={handleExploreTap}
            onPlacementPress={(p) => {
              if (buildMode) onPlacementPress(p);
              else if (getEnterableBuilding(playerPos, placements)?.id === p.id) {
                onPlacementPress(p);
              }
            }}
            highlightArena={buildMode}
            onPlacementLongPress={onPlacementLongPress}
          />
        </View>
      </View>

      <View style={[styles.hud, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.hudRow}>
          <Pressable onPress={onExit} style={styles.hudBtn}>
            <Text style={styles.hudBtnText}>✕ EXIT</Text>
          </Pressable>
          <Text style={styles.hudTitle}>MY WORLD</Text>
          <Text style={styles.coins}>🪙 {world.coins ?? 0}</Text>
        </View>

        <View style={styles.hudRow}>
          <Pressable
            onPress={() => setCameraAngle((a) => a - 90)}
            style={styles.hudBtn}
          >
            <Text style={styles.hudBtnText}>↺ LEFT</Text>
          </Pressable>
          <Text style={styles.viewLabel}>VIEW {cameraAngle}°</Text>
          <Pressable
            onPress={() => setCameraAngle((a) => a + 90)}
            style={styles.hudBtn}
          >
            <Text style={styles.hudBtnText}>RIGHT ↻</Text>
          </Pressable>
        </View>

        <View style={styles.hudRow}>
          <Pressable onPress={() => setZoom((z) => Math.max(0.7, z - 0.1))} style={styles.hudBtn}>
            <Text style={styles.hudBtnText}>−</Text>
          </Pressable>
          <Text style={styles.viewLabel}>{buildMode ? 'BUILD MODE' : 'WALK MODE'}</Text>
          <Pressable onPress={() => setZoom((z) => Math.min(2, z + 0.1))} style={styles.hudBtn}>
            <Text style={styles.hudBtnText}>+</Text>
          </Pressable>
        </View>

        <View style={styles.actionRow}>
          {world.isOwner ? (
            <>
              <Button
                title={buildMode ? 'WALK' : 'BUILD +'}
                variant={buildMode ? 'secondary' : 'primary'}
                onPress={onOpenBuild}
              />
              <Button title="MY CHARACTER" variant="secondary" onPress={() => router.push('/locker')} />
            </>
          ) : null}
          {enterTarget ? (
            <Button
              title={`ENTER ${enterTarget.building.emoji} ${enterTarget.building.name.toUpperCase()}`}
              variant="primary"
              onPress={() => onPlacementPress(enterTarget)}
            />
          ) : (
            <Text style={styles.enterHint}>
              Walk next to ⛺ tent (D-pad) — ENTER button appears here
            </Text>
          )}
        </View>

        {!buildMode ? (
          <View style={styles.dpadWrap}>
            <Text style={styles.dpadHint}>
              {Platform.OS === 'web' ? 'WASD walk · Q/E rotate view' : 'D-pad to walk · rotate view above'}
            </Text>
            <View style={styles.dpad}>
              <View style={styles.dpadRow}>
                <View style={styles.dpadSpacer} />
                <DpadBtn label="▲" onPress={() => moveInput('up')} />
                <View style={styles.dpadSpacer} />
              </View>
              <View style={styles.dpadRow}>
                <DpadBtn label="◀" onPress={() => moveInput('left')} />
                <View style={styles.dpadCenter}>
                  {world.character ? (
                    <CharacterRenderer
                      layers={{
                        faceId: world.character.faceId,
                        hairId: world.character.hairId,
                        outfitId: world.character.outfitId,
                        armorId: world.character.armorId,
                        accessoryIds: world.character.accessoryIds,
                        effectId: world.character.effectId,
                        frameId: world.character.frameId,
                      }}
                      size="sm"
                    />
                  ) : null}
                </View>
                <DpadBtn label="▶" onPress={() => moveInput('right')} />
              </View>
              <View style={styles.dpadRow}>
                <View style={styles.dpadSpacer} />
                <DpadBtn label="▼" onPress={() => moveInput('down')} />
                <View style={styles.dpadSpacer} />
              </View>
            </View>
          </View>
        ) : selectedBuilding ? (
          <Text style={styles.buildHint}>
            Tap grass to place {selectedBuilding.emoji} {selectedBuilding.name}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function DpadBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.dpadBtn}>
      <Text style={styles.dpadBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a1628' },
  viewport: { flex: 1, overflow: 'hidden', backgroundColor: '#0a1628' },
  worldStage: { alignItems: 'flex-start', justifyContent: 'flex-start' },
  hud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'box-none',
    paddingHorizontal: 12,
    justifyContent: 'space-between',
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    pointerEvents: 'box-none',
  },
  hudTitle: { color: colors.textPrimary, fontWeight: '900', fontSize: 16, letterSpacing: 1 },
  coins: { color: colors.rewardGold, fontWeight: '900', fontSize: 15 },
  hudBtn: {
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  hudBtnText: { color: colors.neonCyan, fontWeight: '800', fontSize: 12 },
  viewLabel: { color: colors.textSecondary, fontWeight: '700', fontSize: 12 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, pointerEvents: 'auto' },
  enterHint: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  dpadWrap: { alignItems: 'center', gap: 6, pointerEvents: 'auto' },
  dpadHint: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  dpad: { gap: 4 },
  dpadRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dpadSpacer: { width: 52, height: 52 },
  dpadBtn: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(15,23,42,0.9)',
    borderWidth: 1,
    borderColor: colors.neonCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadBtnText: { color: colors.textPrimary, fontSize: 20, fontWeight: '900' },
  dpadCenter: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  buildHint: {
    color: colors.neonCyan,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 13,
    pointerEvents: 'none',
  },
});
