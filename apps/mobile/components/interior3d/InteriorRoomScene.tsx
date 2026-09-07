import { useMemo, useState } from 'react';
import {
  canPlaceInterior,
  interiorGhostPlacement,
  snapPointerToGrid,
} from '@/components/interior3d/interiorCoords';
import { InteriorFurnitureMesh } from '@/components/interior3d/InteriorFurnitureMesh';
import {
  InteriorCameraRig,
  InteriorFloorPicker,
  InteriorRoomShell,
} from '@/components/interior3d/InteriorRoomShell';
import type { BuildingCatalogItem, InteriorPlacement } from '@/types';

type Props = {
  gridWidth: number;
  gridHeight: number;
  placements: InteriorPlacement[];
  buildMode: boolean;
  selectedItem: BuildingCatalogItem | null;
  onCellPress: (x: number, y: number) => void;
  onPlacementPress?: (placement: InteriorPlacement) => void;
};

export function InteriorRoomScene({
  gridWidth,
  gridHeight,
  placements,
  buildMode,
  selectedItem,
  onCellPress,
  onPlacementPress,
}: Props) {
  const [previewGrid, setPreviewGrid] = useState<{ x: number; y: number } | null>(null);

  const ghostPlacement = useMemo(() => {
    if (!buildMode || !selectedItem || !previewGrid) return null;
    return interiorGhostPlacement(
      {
        slug: selectedItem.slug,
        name: selectedItem.name,
        emoji: selectedItem.emoji,
        assetKey: selectedItem.assetKey,
        modelGlb: selectedItem.modelGlb,
        width: selectedItem.width,
        height: selectedItem.height,
        category: selectedItem.category,
      },
      previewGrid.x,
      previewGrid.y,
    );
  }, [buildMode, previewGrid, selectedItem]);

  const previewValid = useMemo(() => {
    if (!ghostPlacement || !selectedItem) return false;
    return canPlaceInterior(
      ghostPlacement.gridX,
      ghostPlacement.gridY,
      selectedItem.width,
      selectedItem.height,
      gridWidth,
      gridHeight,
      placements,
    );
  }, [ghostPlacement, gridHeight, gridWidth, placements, selectedItem]);

  function updatePreview(point: { x: number; z: number }) {
    if (!buildMode || !selectedItem) return;
    setPreviewGrid(
      snapPointerToGrid(point.x, point.z, gridWidth, gridHeight, selectedItem.width, selectedItem.height),
    );
  }

  function confirmPlace(point: { x: number; z: number }) {
    if (!buildMode || !selectedItem) return;
    const g = snapPointerToGrid(
      point.x,
      point.z,
      gridWidth,
      gridHeight,
      selectedItem.width,
      selectedItem.height,
    );
    if (!g) return;
    if (
      !canPlaceInterior(
        g.x,
        g.y,
        selectedItem.width,
        selectedItem.height,
        gridWidth,
        gridHeight,
        placements,
      )
    ) {
      return;
    }
    onCellPress(g.x, g.y);
  }

  return (
    <>
      <InteriorRoomShell gridWidth={gridWidth} gridHeight={gridHeight} />

      {buildMode ? (
        <InteriorFloorPicker
          gridWidth={gridWidth}
          gridHeight={gridHeight}
          onPointerMove={updatePreview}
          onPointerDown={confirmPlace}
        />
      ) : null}

      {placements.map((p) => (
        <InteriorFurnitureMesh
          key={p.id}
          placement={p}
          gridWidth={gridWidth}
          gridHeight={gridHeight}
          onPress={() => onPlacementPress?.(p)}
        />
      ))}

      {ghostPlacement ? (
        <InteriorFurnitureMesh
          placement={ghostPlacement}
          gridWidth={gridWidth}
          gridHeight={gridHeight}
          ghost
          ghostValid={previewValid}
        />
      ) : null}

      <InteriorCameraRig gridWidth={gridWidth} gridHeight={gridHeight} />
    </>
  );
}
