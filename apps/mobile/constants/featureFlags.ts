export const PAYMENTS_ENABLED = false;

/**
 * Adventure: Bellwater (PlayCanvas) is the active 3D island path.
 * Legacy Godot rainy island remains behind rainyIsland until fully retired.
 * My World / Arena stay paused.
 */
export const FEATURES = {
  phase: 2 as 1 | 2 | 3 | 4,
  unityWorld: false,
  worldRenderer: (process.env.EXPO_PUBLIC_WORLD_RENDERER ?? '2d') as 'auto' | 'r3f' | '2d',
  competeTab: true,
  gamesTab: true,
  rainyIsland: false,
  bellwaterAdventure: true,
  worldMap: false,
  myWorld: false,
  locker: false,
  spinWheel: true,
  arena: false,
  social: true,
} as const;
