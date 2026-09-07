/** Arena occupies bottom-right corner of the land grid. */
export const ARENA_WIDTH = 4;
export const ARENA_HEIGHT = 3;

export function isArenaCell(x: number, y: number, gridWidth: number, gridHeight: number): boolean {
  return x >= gridWidth - ARENA_WIDTH && y >= gridHeight - ARENA_HEIGHT;
}

export function placementAllowedInZone(
  x: number,
  y: number,
  zone: 'land' | 'arena',
  gridWidth: number,
  gridHeight: number,
): boolean {
  const inArena = isArenaCell(x, y, gridWidth, gridHeight);
  return zone === 'arena' ? inArena : !inArena;
}

export function arenaZoneLabel(): string {
  return 'Arena corner (bottom-right of map)';
}
