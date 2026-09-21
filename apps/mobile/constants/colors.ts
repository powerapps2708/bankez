/**
 * WonderRank whimsical light palette — warm cream, deep teal, soft pastels.
 * Legacy keys kept so older screens keep compiling.
 */
export const colors = {
  background: '#FAF8F4',
  bgDeep: '#FAF8F4',
  surface: '#F3F0EA',
  surfaceLight: '#FFFDF9',

  card: '#FFFFFF',
  cardBorder: '#E8E2D8',
  divider: '#EFEAE2',

  /** Primary action — deep teal from the mock */
  brandBlue: '#0F6B5C',
  brandBlueDark: '#0A5246',
  brandTint: '#E4F4F0',

  accent: '#1FA88F',
  accentSoft: '#D8F3EC',

  pastelMint: '#D4EFE6',
  pastelCream: '#F8E9C8',
  pastelPink: '#F5D9D4',
  pastelBlue: '#D6E8F5',
  pastelYellow: '#F6E7B8',

  neonCyan: '#0F6B5C',
  worldPurple: '#0F6B5C',
  rewardGold: '#E8A317',
  goldTint: '#FEF6E0',
  successGreen: '#1FA88F',
  successTint: '#E4F4F0',
  errorSoft: '#D64545',
  errorTint: '#FCECEC',

  nodeTeal: '#0F6B5C',
  nodeYellow: '#E8B84A',
  nodeOrange: '#E07A3D',
  nodeLocked: '#C9C4BC',

  textPrimary: '#1A2330',
  textSecondary: '#5C6570',
  textMuted: '#8B929C',
  locked: '#B8BEC6',
} as const;

export const gradients = {
  home: ['#FAF8F4', '#F0EBE3', '#FAF8F4'] as const,
  brand: ['#0F6B5C', '#1FA88F'] as const,
  wonderland: ['#1A6B5C', '#2D8F7A', '#4BA890'] as const,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

export const elevation = {
  soft: {
    shadowColor: '#1A2330',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

export const type = {
  title: { fontSize: 24, fontWeight: '700' as const, color: colors.textPrimary, letterSpacing: -0.3 },
  pageTitle: { fontSize: 24, fontWeight: '700' as const, color: colors.textPrimary, letterSpacing: -0.3 },
  heading: { fontSize: 16, fontWeight: '700' as const, color: colors.textPrimary },
  sectionTitle: { fontSize: 16, fontWeight: '700' as const, color: colors.textPrimary },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.textPrimary, lineHeight: 21 },
  sub: { fontSize: 13, fontWeight: '400' as const, color: colors.textSecondary, lineHeight: 18 },
  support: { fontSize: 13, fontWeight: '400' as const, color: colors.textSecondary, lineHeight: 18 },
  meta: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted },
  label: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.textMuted,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
} as const;
