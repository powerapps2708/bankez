import type { CharacterLayers } from '@/types';

export type HairMeshStyle = 'classic' | 'spike' | 'fade';
export type OutfitMeshStyle = 'starter' | 'quant' | 'warrior';

/** Shared palette + mesh hints — same IDs as locker / API `assetKey`. */
export type CharacterLook = {
  skin: string;
  hair: string;
  outfit: string;
  pants: string;
  accent: string;
  hairStyle: HairMeshStyle;
  outfitStyle: OutfitMeshStyle;
  showGlasses: boolean;
  showSparkle: boolean;
  showBronzeArmor: boolean;
  showVaultArmor: boolean;
  faceEmoji: string;
  hairEmoji: string;
  outfitEmoji: string;
};

export type CharacterPalette = Pick<CharacterLook, 'skin' | 'hair' | 'outfit' | 'pants' | 'accent'>;

const FACE_STYLES: Record<string, { skin: string; emoji: string }> = {
  'face-01': { skin: '#FCD34D', emoji: '🙂' },
  'face-02': { skin: '#FCA5A5', emoji: '😎' },
  'face-03': { skin: '#C68642', emoji: '😊' },
  'face-04': { skin: '#FCA5A5', emoji: '🧐' },
  'face-05': { skin: '#FCD34D', emoji: '😁' },
};

const HAIR_STYLES: Record<string, { color: string; mesh: HairMeshStyle; emoji: string }> = {
  'hair-01': { color: '#3D2914', mesh: 'classic', emoji: '' },
  'hair-neon': { color: '#06B6D4', mesh: 'spike', emoji: '⚡' },
  'hair-fade': { color: '#6366F1', mesh: 'fade', emoji: '' },
  'hair-waves': { color: '#8B5CF6', mesh: 'classic', emoji: '💜' },
  'hair-braid': { color: '#4C1D95', mesh: 'classic', emoji: '👸' },
  'hair-buzz': { color: '#94A3B8', mesh: 'fade', emoji: '' },
  'hair-bun': { color: '#EC4899', mesh: 'classic', emoji: '🌸' },
};

const OUTFIT_STYLES: Record<string, { color: string; pants: string; mesh: OutfitMeshStyle; emoji: string }> = {
  'outfit-starter': { color: '#1B4DFF', pants: '#1e293b', mesh: 'starter', emoji: '🎓' },
  'outfit-quant': { color: '#7C3AED', pants: '#312e81', mesh: 'quant', emoji: '📊' },
  'outfit-warrior': { color: '#DC2626', pants: '#7f1d1d', mesh: 'warrior', emoji: '⚔️' },
  'outfit-blazer': { color: '#1e293b', pants: '#0f172a', mesh: 'starter', emoji: '💼' },
  'outfit-officer': { color: '#1B4DFF', pants: '#1e3a8a', mesh: 'quant', emoji: '🏦' },
  'outfit-hoodie': { color: '#64748b', pants: '#334155', mesh: 'starter', emoji: '🧥' },
  'outfit-kurta': { color: '#F59E0B', pants: '#92400e', mesh: 'starter', emoji: '🪷' },
  'outfit-track': { color: '#10B981', pants: '#065f46', mesh: 'warrior', emoji: '🏃' },
  'outfit-gown': { color: '#BE185D', pants: '#831843', mesh: 'quant', emoji: '👗' },
};

const ARMOR_STYLES: Record<string, { accent: string; emoji: string }> = {
  'armor-bronze': { accent: '#B45309', emoji: '🛡️' },
  'armor-vault': { accent: '#FFB020', emoji: '🏆' },
  'armor-silver': { accent: '#CBD5E1', emoji: '🛡️' },
  'armor-gold': { accent: '#FBBF24', emoji: '👑' },
};

const ACCESSORY_STYLES: Record<string, { emoji: string }> = {
  'acc-glasses': { emoji: '👓' },
  'acc-watch': { emoji: '⌚' },
  'acc-backpack': { emoji: '🎒' },
  'acc-headphones': { emoji: '🎧' },
  'acc-crown': { emoji: '👑' },
  'acc-scarf': { emoji: '🧣' },
  'acc-bowtie': { emoji: '🎀' },
};

const EFFECT_STYLES: Record<string, { emoji: string }> = {
  'effect-sparkle': { emoji: '✨' },
  'effect-fire': { emoji: '🔥' },
  'effect-stars': { emoji: '⭐' },
  'effect-lightning': { emoji: '⚡' },
};

const FRAME_STYLES: Record<string, { emoji: string }> = {
  'frame-champion': { emoji: '' },
  'frame-gold': { emoji: '💫' },
};

/** 2D locker preview styles derived from the same IDs. */
export function cosmeticDisplayStyle(assetKey: string): { bg: string; emoji: string } {
  if (FACE_STYLES[assetKey]) {
    return { bg: FACE_STYLES[assetKey].skin, emoji: FACE_STYLES[assetKey].emoji };
  }
  if (HAIR_STYLES[assetKey]) {
    return { bg: HAIR_STYLES[assetKey].color, emoji: HAIR_STYLES[assetKey].emoji };
  }
  if (OUTFIT_STYLES[assetKey]) {
    return { bg: OUTFIT_STYLES[assetKey].color, emoji: OUTFIT_STYLES[assetKey].emoji };
  }
  if (ARMOR_STYLES[assetKey]) {
    return { bg: ARMOR_STYLES[assetKey].accent, emoji: ARMOR_STYLES[assetKey].emoji };
  }
  if (ACCESSORY_STYLES[assetKey]) {
    return { bg: 'transparent', emoji: ACCESSORY_STYLES[assetKey].emoji };
  }
  if (EFFECT_STYLES[assetKey]) {
    return { bg: 'transparent', emoji: EFFECT_STYLES[assetKey].emoji };
  }
  if (FRAME_STYLES[assetKey]) {
    return { bg: 'transparent', emoji: FRAME_STYLES[assetKey].emoji };
  }
  return { bg: '#64748b', emoji: '' };
}

export function resolveCharacterLook(layers: CharacterLayers | null): CharacterLook {
  const face = FACE_STYLES[layers?.faceId ?? 'face-01'] ?? FACE_STYLES['face-01'];
  const hair = HAIR_STYLES[layers?.hairId ?? 'hair-01'] ?? HAIR_STYLES['hair-01'];
  const outfit = OUTFIT_STYLES[layers?.outfitId ?? 'outfit-starter'] ?? OUTFIT_STYLES['outfit-starter'];
  const armorId = layers?.armorId;
  const armor = armorId ? ARMOR_STYLES[armorId] : null;

  return {
    skin: face.skin,
    hair: hair.color,
    outfit: outfit.color,
    pants: outfit.pants,
    accent: armor?.accent ?? '#64748b',
    hairStyle: hair.mesh,
    outfitStyle: outfit.mesh,
    showGlasses: (layers?.accessoryIds ?? []).includes('acc-glasses'),
    showSparkle: layers?.effectId === 'effect-sparkle',
    showBronzeArmor: armorId === 'armor-bronze',
    showVaultArmor: armorId === 'armor-vault',
    faceEmoji: face.emoji,
    hairEmoji: hair.emoji,
    outfitEmoji: outfit.emoji,
  };
}

export function paletteFromLayers(layers: CharacterLayers | null): CharacterPalette {
  const look = resolveCharacterLook(layers);
  return {
    skin: look.skin,
    hair: look.hair,
    outfit: look.outfit,
    pants: look.pants,
    accent: look.accent,
  };
}

/** Stable key for remounting 3D character when locker equip changes. */
export function characterLookKey(layers: CharacterLayers | null): string {
  if (!layers) return 'default';
  return [
    layers.faceId,
    layers.hairId,
    layers.outfitId,
    layers.armorId,
    layers.effectId,
    ...(layers.accessoryIds ?? []),
  ]
    .filter(Boolean)
    .join(':');
}
