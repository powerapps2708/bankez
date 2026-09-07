import { useMemo, useState } from 'react';
import type * as THREE from 'three';
import { BuildingMesh } from '@/components/world3d/BuildingMesh';
import { PlayerController } from '@/components/world3d/game/PlayerController';
import { QuizStation } from '@/components/world3d/game/QuizStation';
import { GroundPlane, WorldEnvironment } from '@/components/world3d/game/WorldEnvironment';
import type { GameRefs } from '@/components/world3d/game/gameState';
import { canPlaceAt, snapPointerToGrid } from '@/components/world3d/worldCoords';
import type { BuildingCatalogItem, MyWorldData, WorldPlacement } from '@/types';

type Props = {
  world: MyWorldData;
  refs: React.MutableRefObject<GameRefs>;
  selectedBuilding: BuildingCatalogItem | null;
  movingPlacementId?: string | null;
  placementRotation?: number;
  onNearEnterChange: (p: WorldPlacement | null) => void;
  onNearQuizChange: (near: boolean) => void;
  onPlaceAt: (x: number, y: number) => void;
};

export function WorldScene({
  world,
  refs,
  selectedBuilding,
  movingPlacementId,
  placementRotation = 0,
  onNearEnterChange,
  onNearQuizChange,
  onPlaceAt,
}: Props) {
  const gridWidth = world.land.gridWidth;
  const gridHeight = world.land.gridHeight;
  const [previewGrid, setPreviewGrid] = useState<{ x: number; y: number } | null>(null);

  const activeItem = selectedBuilding;
  const visiblePlacements = useMemo(
    () => {
      const all = [...world.landPlacements, ...(world.arenaPlacements ?? [])];
      return movingPlacementId ? all.filter((p) => p.id !== movingPlacementId) : all;
    },
    [world.landPlacements, world.arenaPlacements, movingPlacementId],
  );

  const ghostPlacement = useMemo(() => {
    if (refs.current.mode !== 'place' || !activeItem || !previewGrid) return null;
    return {
      id: 'ghost',
      buildingId: activeItem.id,
      zone: 'land' as const,
      gridX: previewGrid.x,
      gridY: previewGrid.y,
      rotation: placementRotation % 4,
      building: {
        slug: activeItem.slug,
        name: activeItem.name,
        emoji: activeItem.emoji,
        assetKey: activeItem.assetKey,
        width: activeItem.width,
        height: activeItem.height,
        category: activeItem.category,
        hasInterior: activeItem.hasInterior,
        interiorWidth: activeItem.interiorWidth,
        interiorHeight: activeItem.interiorHeight,
      },
    } satisfies WorldPlacement;
  }, [activeItem, previewGrid, placementRotation]);

  const previewValid = useMemo(() => {
    if (!ghostPlacement || !activeItem) return false;
    return canPlaceAt(
      ghostPlacement.gridX,
      ghostPlacement.gridY,
      activeItem.width,
      activeItem.height,
      gridWidth,
      gridHeight,
      world.landPlacements,
      movingPlacementId ?? undefined,
    );
  }, [ghostPlacement, activeItem, gridWidth, gridHeight, world.landPlacements, movingPlacementId]);

  function updatePreview(point: THREE.Vector3) {
    if (refs.current.mode !== 'place' || !activeItem) return;
    setPreviewGrid(
      snapPointerToGrid(point.x, point.z, gridWidth, gridHeight, activeItem.width, activeItem.height),
    );
  }

  function confirmPlace(point: THREE.Vector3) {
    if (refs.current.mode !== 'place' || !activeItem) return;
    const g = snapPointerToGrid(
      point.x,
      point.z,
      gridWidth,
      gridHeight,
      activeItem.width,
      activeItem.height,
    );
    if (!g) return;
    if (
      !canPlaceAt(
        g.x,
        g.y,
        activeItem.width,
        activeItem.height,
        gridWidth,
        gridHeight,
        world.landPlacements,
        movingPlacementId ?? undefined,
      )
    ) {
      return;
    }
    onPlaceAt(g.x, g.y);
  }

  return (
    <>
      <WorldEnvironment gridWidth={gridWidth} gridHeight={gridHeight} />

      <GroundPlane
        gridWidth={gridWidth}
        gridHeight={gridHeight}
        onPointerMove={updatePreview}
        onPointerDown={confirmPlace}
      />

      {visiblePlacements.map((p) => (
        <BuildingMesh key={p.id} placement={p} gridWidth={gridWidth} gridHeight={gridHeight} />
      ))}

      {ghostPlacement ? (
        <BuildingMesh
          placement={ghostPlacement}
          gridWidth={gridWidth}
          gridHeight={gridHeight}
          ghost
          ghostValid={previewValid}
        />
      ) : null}

      <QuizStation />

      <PlayerController
        world={world}
        refs={refs}
        onNearEnterChange={onNearEnterChange}
        onNearQuizChange={onNearQuizChange}
      />
    </>
  );
}
