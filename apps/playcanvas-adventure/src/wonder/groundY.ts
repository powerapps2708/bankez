import type { HeightField } from './HeightField';

/** Universal ground-Y contract — every placer must use this. */
export function groundY(heights: HeightField, x: number, z: number, lift = 0): number {
  return heights.sample(x, z) + lift;
}

export type GroundSampler = (x: number, z: number) => number;

export function groundYFrom(
  sample: GroundSampler | HeightField | null | undefined,
  x: number,
  z: number,
  lift = 0,
): number {
  if (!sample) return lift;
  if (typeof sample === 'function') return sample(x, z) + lift;
  return sample.sample(x, z) + lift;
}
