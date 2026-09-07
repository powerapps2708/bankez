import type { WorldPlacement } from '@/types';

export type GridPos = { x: number; y: number };

export function isBlocked(x: number, y: number, placements: WorldPlacement[]): boolean {
  return placements.some(
    (p) =>
      p.building.category !== 'path' &&
      x >= p.gridX &&
      x < p.gridX + p.building.width &&
      y >= p.gridY &&
      y < p.gridY + p.building.height,
  );
}

export function canWalkTo(
  x: number,
  y: number,
  placements: WorldPlacement[],
  gridWidth: number,
  gridHeight: number,
): boolean {
  if (x < 0 || y < 0 || x >= gridWidth || y >= gridHeight) return false;
  return !isBlocked(x, y, placements);
}

export function findSpawnPosition(
  gridWidth: number,
  gridHeight: number,
  placements: WorldPlacement[],
): GridPos {
  const tent = placements.find((p) => p.building.slug === 'starter-tent' || p.building.hasInterior);
  if (tent) {
    const offsets = [
      { x: tent.gridX + tent.building.width, y: tent.gridY },
      { x: tent.gridX - 1, y: tent.gridY },
      { x: tent.gridX, y: tent.gridY + tent.building.height },
      { x: tent.gridX, y: tent.gridY - 1 },
      { x: tent.gridX + tent.building.width, y: tent.gridY + tent.building.height - 1 },
      { x: tent.gridX - 1, y: tent.gridY + tent.building.height - 1 },
    ];
    for (const spot of offsets) {
      if (canWalkTo(spot.x, spot.y, placements, gridWidth, gridHeight)) return spot;
    }
  }

  const cx = Math.floor(gridWidth / 2);
  const cy = Math.floor(gridHeight / 2);
  for (let r = 0; r <= Math.max(gridWidth, gridHeight); r++) {
    for (let y = Math.max(0, cy - r); y <= Math.min(gridHeight - 1, cy + r); y++) {
      for (let x = Math.max(0, cx - r); x <= Math.min(gridWidth - 1, cx + r); x++) {
        if (canWalkTo(x, y, placements, gridWidth, gridHeight)) return { x, y };
      }
    }
  }
  return { x: 0, y: 0 };
}

/** Rotate a grid direction by 90° steps clockwise (camera rotation). */
export function rotateDirection(dx: number, dy: number, steps: number): GridPos {
  let x = dx;
  let y = dy;
  const n = ((steps % 4) + 4) % 4;
  for (let i = 0; i < n; i++) {
    [x, y] = [y, -x];
  }
  return { x, y };
}

export function stepFromInput(
  input: 'up' | 'down' | 'left' | 'right',
  cameraSteps: number,
): GridPos {
  const base =
    input === 'up'
      ? { x: 0, y: -1 }
      : input === 'down'
        ? { x: 0, y: 1 }
        : input === 'left'
          ? { x: -1, y: 0 }
          : { x: 1, y: 0 };
  return rotateDirection(base.x, base.y, cameraSteps);
}

export function isAdjacentOrOn(pos: GridPos, placement: WorldPlacement): boolean {
  const left = placement.gridX - 1;
  const right = placement.gridX + placement.building.width;
  const top = placement.gridY - 1;
  const bottom = placement.gridY + placement.building.height;
  return pos.x >= left && pos.x <= right && pos.y >= top && pos.y <= bottom;
}

export function getEnterableBuilding(pos: GridPos, placements: WorldPlacement[]): WorldPlacement | null {
  return (
    placements.find((p) => p.building.hasInterior && isAdjacentOrOn(pos, p)) ?? null
  );
}

/** One step toward target (used for tap-to-walk). */
export function stepToward(from: GridPos, to: GridPos): GridPos {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)) return { x: from.x + dx, y: from.y };
  if (dy !== 0) return { x: from.x, y: from.y + dy };
  if (dx !== 0) return { x: from.x + dx, y: from.y };
  return from;
}
