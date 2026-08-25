export type SpinRewardType = 'coins' | 'xp' | 'cosmetic';

export type SpinSegment = {
  id: string;
  label: string;
  color: string;
  rewardType: SpinRewardType;
  rewardValue: number;
  cosmeticAssetKey?: string;
  weight: number;
};

/** Six server-authoritative wheel segments — weights sum to 100. */
export const SPIN_WHEEL_SEGMENTS: SpinSegment[] = [
  { id: 'coins-10', label: '10 🪙', color: '#3b82f6', rewardType: 'coins', rewardValue: 10, weight: 28 },
  { id: 'coins-25', label: '25 🪙', color: '#06b6d4', rewardType: 'coins', rewardValue: 25, weight: 24 },
  { id: 'coins-50', label: '50 🪙', color: '#8b5cf6', rewardType: 'coins', rewardValue: 50, weight: 18 },
  { id: 'coins-100', label: '100 🪙', color: '#f59e0b', rewardType: 'coins', rewardValue: 100, weight: 8 },
  { id: 'xp-50', label: '50 XP', color: '#22c55e', rewardType: 'xp', rewardValue: 50, weight: 17 },
  {
    id: 'cosmetic-sparkle',
    label: '✨ Rare',
    color: '#ec4899',
    rewardType: 'cosmetic',
    rewardValue: 0,
    cosmeticAssetKey: 'effect-sparkle',
    weight: 5,
  },
];

export function spinSegmentIndex(segmentId: string): number {
  const idx = SPIN_WHEEL_SEGMENTS.findIndex((s) => s.id === segmentId);
  return idx >= 0 ? idx : 0;
}

export function pickSpinSegment(options?: { excludeCosmetic?: boolean }): SpinSegment {
  const pool = options?.excludeCosmetic
    ? SPIN_WHEEL_SEGMENTS.filter((s) => s.rewardType !== 'cosmetic')
    : SPIN_WHEEL_SEGMENTS;

  const total = pool.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (const segment of pool) {
    roll -= segment.weight;
    if (roll <= 0) return segment;
  }
  return pool[pool.length - 1];
}

export function spinSegmentsForClient() {
  return SPIN_WHEEL_SEGMENTS.map(({ id, label, color, rewardType }) => ({
    id,
    label,
    color,
    rewardType,
  }));
}
