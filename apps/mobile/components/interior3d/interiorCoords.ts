import type { InteriorPlacement } from '@/types';
import { gridToWorld, snapPointerToGrid, TILE } from '@/components/world3d/worldCoords';

export { TILE, gridToWorld, snapPointerToGrid };

function overlapsInterior(
  gridX: number,
  gridY: number,
  width: number,
  height: number,
  placements: InteriorPlacement[],
  excludeId?: string,
): boolean {
  for (const p of placements) {
    if (excludeId && p.id === excludeId) continue;
    const pw = p.item.width;
    const ph = p.item.height;
    const noOverlap =
      gridX + width <= p.gridX || p.gridX + pw <= gridX || gridY + height <= p.gridY || p.gridY + ph <= gridY;
    if (!noOverlap) return true;
  }
  return false;
}

export function canPlaceInterior(
  gridX: number,
  gridY: number,
  width: number,
  height: number,
  gridWidth: number,
  gridHeight: number,
  placements: InteriorPlacement[],
  excludeId?: string,
): boolean {
  if (gridX < 0 || gridY < 0) return false;
  if (gridX + width > gridWidth || gridY + height > gridHeight) return false;
  return !overlapsInterior(gridX, gridY, width, height, placements, excludeId);
}

export function interiorFootprintCenter(
  gridX: number,
  gridY: number,
  width: number,
  height: number,
  gridWidth: number,
  gridHeight: number,
): [number, number] {
  const [x, z] = gridToWorld(gridX, gridY, gridWidth, gridHeight);
  const w = width * TILE;
  const d = height * TILE;
  return [x + w / 2 - TILE / 2, z + d / 2 - TILE / 2];
}

export function isTileFloorItem(slug: string, category: string): boolean {
  return category === 'floor' && (slug.includes('marble') || slug.includes('wood'));
}

export function floorTint(slug: string): string {
  if (slug.includes('marble')) return '#e7e5e4';
  if (slug.includes('wood')) return '#b8956a';
  if (slug.includes('rug') || slug.includes('welcome')) return '#8b6914';
  return '#c4a574';
}
