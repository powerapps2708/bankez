export const PAYMENTS_ENABLED = false;

export const FEATURES = {
  phase: 2 as 1 | 2 | 3 | 4,
  /** Prefer Unity when native library is linked (see EXPO_PUBLIC_UNITY_WORLD). */
  unityWorld: process.env.EXPO_PUBLIC_UNITY_WORLD === 'true',
  /** `auto` = unity if linked else r3f; force with `unity` | `r3f`. */
  worldRenderer: (process.env.EXPO_PUBLIC_WORLD_RENDERER ?? 'auto') as 'auto' | 'unity' | 'r3f',
  competeTab: true,
  gamesTab: true,
  worldMap: true,
  myWorld: true,
  locker: true,
  spinWheel: true,
  arena: true,
  social: true,
} as const;
