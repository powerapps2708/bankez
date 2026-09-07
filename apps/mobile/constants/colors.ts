/**
 * Light, minimal palette. One accent colour, quiet greys, thin borders.
 * Legacy keys (neonCyan, rewardGold, worldPurple…) are kept so older screens
 * keep compiling — they now resolve to the light equivalents.
 */
export const colors = {
  background: '#FFFFFF',
  bgDeep: '#F6F7F9',
  surface: '#F6F7F9',
  surfaceLight: '#F6F7F9',

  card: '#FFFFFF',
  cardBorder: '#E6E8EC',
  divider: '#EEF0F3',

  brandBlue: '#2563EB',
  brandBlueDark: '#1D4ED8',
  brandTint: '#EFF4FF',

  neonCyan: '#2563EB',
  worldPurple: '#4F46E5',
  rewardGold: '#B45309',
  goldTint: '#FEF6E7',
  successGreen: '#15803D',
  successTint: '#ECFAF1',
  errorSoft: '#DC2626',
  errorTint: '#FEF0F0',

  textPrimary: '#101317',
  textSecondary: '#5A6070',
  textMuted: '#8A90A0',
  locked: '#C3C8D2',
} as const;

export const gradients = {
  home: ['#FFFFFF', '#F6F7F9', '#FFFFFF'] as const,
  brand: ['#2563EB', '#4F46E5'] as const,
} as const;

/** Shared spacing scale — keep screens tight and consistent. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/**
 * Shared type scale. Six roles cover every screen — reach for one of these
 * before inventing another fontSize/fontWeight pair.
 */
export const type = {
  /** Screen titles. */
  title: { fontSize: 22, fontWeight: '600', color: colors.textPrimary },
  /** Card and row headings. */
  heading: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  /** Question text and other long-form reading. */
  body: { fontSize: 15, fontWeight: '400', color: colors.textPrimary, lineHeight: 21 },
  /** Explanatory text under a title. */
  sub: { fontSize: 13, fontWeight: '400', color: colors.textSecondary },
  /** Metadata, counts, timestamps. */
  meta: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
  /** Uppercase section dividers. */
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
} as const;
