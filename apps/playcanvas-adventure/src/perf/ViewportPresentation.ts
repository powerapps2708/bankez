/**
 * Mobile presentation profiles — camera + render quality only.
 * Desktop (laptop) values stay exactly as shipped; phones get aspect-aware framing
 * so the same world feels immersive without resizing assets.
 */

export type CameraProfile = {
  distance: number;
  height: number;
  pitch: number;
  fov: number;
  shoulder: number;
  minDistance: number;
  maxDistance: number;
  farClip: number;
  climbMaxDistance: number;
  indoorFov: number;
};

export type RenderQuality = {
  /** Cap for graphicsDevice.maxPixelRatio */
  dprCap: number;
  /** Prefer GPU performance over thermal savings when true */
  highPerformance: boolean;
  /** Soft directional shadows (optimized, not off) */
  softShadows: boolean;
  shadowResolution: number;
  shadowDistance: number;
  /** Keep storybook fog / fill / fireflies */
  keepAtmosphere: boolean;
  fireflyStride: number;
  fogStartScale: number;
  fogEndScale: number;
};

export type ViewportPresentation = {
  compact: boolean;
  landscape: boolean;
  aspect: number;
  shortSide: number;
  camera: CameraProfile;
  render: RenderQuality;
};

/** Laptop countryside framing — close third-person, human-scale. */
export const DESKTOP_CAMERA: CameraProfile = {
  distance: 5.6,
  height: 1.55,
  pitch: 14,
  fov: 48,
  shoulder: 0.45,
  minDistance: 3.2,
  maxDistance: 9.0,
  farClip: 420,
  climbMaxDistance: 9.5,
  indoorFov: 55,
};

const DESKTOP_RENDER: RenderQuality = {
  dprCap: 2,
  highPerformance: true,
  softShadows: true,
  shadowResolution: 2048,
  shadowDistance: 90,
  keepAtmosphere: true,
  fireflyStride: 1,
  fogStartScale: 1,
  fogEndScale: 1,
};

export function isCompactViewport(
  width = typeof window !== 'undefined' ? window.innerWidth : 1280,
  height = typeof window !== 'undefined' ? window.innerHeight : 720,
  touchHint = false,
): boolean {
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  // Phones / phone WebViews. Large touch laptops stay desktop.
  if (shortSide <= 520) return true;
  if (touchHint && longSide <= 980 && shortSide <= 600) return true;
  return false;
}

/**
 * Aspect-aware third-person framing for compact screens.
 * Closer + slightly tighter FOV on wide landscape so the player and buildings
 * read large — without a hard zoomed-in feel.
 */
export function cameraForViewport(width: number, height: number): CameraProfile {
  if (!isCompactViewport(width, height)) return { ...DESKTOP_CAMERA };

  const aspect = width / Math.max(1, height);
  const landscape = aspect >= 1;

  if (landscape) {
    // 1.4 (squarish) → 2.4 (ultra-wide phone) — bring in gradually
    const wide = clamp((aspect - 1.35) / 1.05, 0, 1);
    return {
      distance: lerp(6.15, 5.15, wide),
      height: lerp(1.92, 1.74, wide),
      pitch: lerp(12.5, 15, wide),
      fov: lerp(46.5, 42.5, wide),
      shoulder: 0.4,
      minDistance: 3.4,
      maxDistance: 9.8,
      farClip: 360,
      climbMaxDistance: 9.2,
      indoorFov: 55,
    };
  }

  // Portrait — taller FOV window; keep subject large, avoid empty sky
  const tall = clamp((1 / aspect - 1.4) / 1.4, 0, 1);
  return {
    distance: lerp(5.85, 5.05, tall),
    height: lerp(1.86, 1.68, tall),
    pitch: lerp(14, 16.5, tall),
    fov: lerp(45.5, 41.5, tall),
    shoulder: 0.36,
    minDistance: 3.2,
    maxDistance: 9.0,
    farClip: 340,
    climbMaxDistance: 8.6,
    indoorFov: 54,
  };
}

export function renderQualityForViewport(
  width: number,
  height: number,
  dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
): RenderQuality {
  if (!isCompactViewport(width, height)) return { ...DESKTOP_RENDER };

  const pixels = width * height * Math.min(dpr, 3);
  // Ultra-dense screens: slight DPR cap to protect fill-rate, stay sharp (≥1.5)
  let dprCap = 2;
  if (pixels > 2_400_000) dprCap = 1.75;
  if (pixels > 3_200_000) dprCap = 1.5;
  // Low-end / tiny: still prefer ≥1.5 so textures don’t go soft
  const shortSide = Math.min(width, height);
  if (shortSide < 360) dprCap = Math.min(dprCap, 1.75);

  return {
    dprCap,
    highPerformance: true,
    softShadows: true,
    shadowResolution: shortSide < 400 ? 512 : 1024,
    shadowDistance: 48,
    keepAtmosphere: true,
    fireflyStride: 2,
    fogStartScale: 0.85,
    fogEndScale: 0.78,
  };
}

export function measurePresentation(touchHint = false): ViewportPresentation {
  const width = window.innerWidth || 1280;
  const height = window.innerHeight || 720;
  const compact = isCompactViewport(width, height, touchHint);
  const aspect = width / Math.max(1, height);
  return {
    compact,
    landscape: aspect >= 1,
    aspect,
    shortSide: Math.min(width, height),
    camera: cameraForViewport(width, height),
    render: renderQualityForViewport(width, height),
  };
}

export function effectivePixelRatio(cap: number): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.min(cap, Math.max(1, dpr));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
