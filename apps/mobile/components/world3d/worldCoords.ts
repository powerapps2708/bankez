import type { WorldPlacement } from '@/types';

export const TILE = 2.2;

export function gridToWorld(
  gridX: number,
  gridY: number,
  gridWidth: number,
  gridHeight: number,
): [number, number] {
  const x = (gridX + 0.5) * TILE - (gridWidth * TILE) / 2;
  const z = (gridY + 0.5) * TILE - (gridHeight * TILE) / 2;
  return [x, z];
}

export function worldToGrid(
  x: number,
  z: number,
  gridWidth: number,
  gridHeight: number,
): { x: number; y: number } | null {
  const gx = Math.floor((x + (gridWidth * TILE) / 2) / TILE);
  const gy = Math.floor((z + (gridHeight * TILE) / 2) / TILE);
  if (gx < 0 || gy < 0 || gx >= gridWidth || gy >= gridHeight) return null;
  return { x: gx, y: gy };
}

/** Integer grid snap — server uses whole tiles; large items center on pointer. */
export function snapPointerToGrid(
  x: number,
  z: number,
  gridWidth: number,
  gridHeight: number,
  itemWidth = 1,
  itemHeight = 1,
): { x: number; y: number } | null {
  const cell = worldToGrid(x, z, gridWidth, gridHeight);
  if (!cell) return null;

  let gx = cell.x - Math.floor((itemWidth - 1) / 2);
  let gy = cell.y - Math.floor((itemHeight - 1) / 2);

  if (gx < 0 || gy < 0 || gx + itemWidth > gridWidth || gy + itemHeight > gridHeight) {
    gx = Math.max(0, Math.min(cell.x, gridWidth - itemWidth));
    gy = Math.max(0, Math.min(cell.y, gridHeight - itemHeight));
  }

  return { x: gx, y: gy };
}

export function overlapsGrid(
  gridX: number,
  gridY: number,
  width: number,
  height: number,
  placements: WorldPlacement[],
  excludeId?: string,
): boolean {
  for (const p of placements) {
    if (excludeId && p.id === excludeId) continue;
    const pw = p.building.width;
    const ph = p.building.height;
    const noOverlap =
      gridX + width <= p.gridX || p.gridX + pw <= gridX || gridY + height <= p.gridY || p.gridY + ph <= gridY;
    if (!noOverlap) return true;
  }
  return false;
}

export function canPlaceAt(
  gridX: number,
  gridY: number,
  width: number,
  height: number,
  gridWidth: number,
  gridHeight: number,
  placements: WorldPlacement[],
  excludeId?: string,
): boolean {
  if (gridX < 0 || gridY < 0) return false;
  if (gridX + width > gridWidth || gridY + height > gridHeight) return false;
  return !overlapsGrid(gridX, gridY, width, height, placements, excludeId);
}

export function buildingBoxes(placements: WorldPlacement[], gridWidth: number, gridHeight: number) {
  return placements
    .filter((p) => p.building.category !== 'path')
    .map((p) => {
      const [wx, wz] = gridToWorld(p.gridX, p.gridY, gridWidth, gridHeight);
      const w = p.building.width * TILE;
      const d = p.building.height * TILE;
      return {
        id: p.id,
        placement: p,
        minX: wx - TILE * 0.05,
        maxX: wx + w - TILE * 0.1,
        minZ: wz - TILE * 0.05,
        maxZ: wz + d - TILE * 0.1,
        centerX: wx + w / 2 - TILE / 2,
        centerZ: wz + d / 2 - TILE / 2,
      };
    });
}

export const PLAYER_RADIUS = 0.38;

export function collidesCircleRect(
  px: number,
  pz: number,
  radius: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  const cx = Math.max(minX, Math.min(px, maxX));
  const cz = Math.max(minZ, Math.min(pz, maxZ));
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz < radius * radius;
}

/** Spawn away from building collision so the player is not stuck inside the starter tent. */
export function findSafeSpawnWorld(
  placements: WorldPlacement[],
  gridWidth: number,
  gridHeight: number,
  radius = PLAYER_RADIUS,
): [number, number] {
  const boxes = buildingBoxes(placements, gridWidth, gridHeight);
  const tent = placements.find((p) => p.building.slug === 'starter-tent' || p.building.hasInterior);

  if (tent) {
    const offsets = [
      { gx: tent.gridX + tent.building.width, gy: tent.gridY },
      { gx: tent.gridX - 1, gy: tent.gridY },
      { gx: tent.gridX, gy: tent.gridY + tent.building.height },
      { gx: tent.gridX, gy: tent.gridY - 1 },
    ];
    for (const { gx, gy } of offsets) {
      if (gx < 0 || gy < 0 || gx >= gridWidth || gy >= gridHeight) continue;
      const [wx, wz] = gridToWorld(gx, gy, gridWidth, gridHeight);
      const blocked = boxes.some((box) =>
        collidesCircleRect(wx, wz, radius, box.minX, box.maxX, box.minZ, box.maxZ),
      );
      if (!blocked) return [wx, wz];
    }
  }

  const cx = Math.floor(gridWidth / 2);
  const cy = Math.floor(gridHeight / 2);
  const maxRadius = Math.max(gridWidth, gridHeight);

  for (let r = 0; r <= maxRadius; r += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      for (let dy = -r; dy <= r; dy += 1) {
        if (r > 0 && Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const gx = cx + dx;
        const gy = cy + dy;
        if (gx < 0 || gy < 0 || gx >= gridWidth || gy >= gridHeight) continue;
        const [wx, wz] = gridToWorld(gx, gy, gridWidth, gridHeight);
        const blocked = boxes.some((box) =>
          collidesCircleRect(wx, wz, radius, box.minX, box.maxX, box.minZ, box.maxZ),
        );
        if (!blocked) return [wx, wz];
      }
    }
  }

  return gridToWorld(cx, cy, gridWidth, gridHeight);
}
