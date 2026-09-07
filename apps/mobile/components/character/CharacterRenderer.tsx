import { StyleSheet, Text, View } from 'react-native';
import { cosmeticDisplayStyle, resolveCharacterLook } from '@/components/world3d/characterStyles';
import { colors } from '@/constants/colors';
import type { CharacterLayers } from '@/types';

type Props = {
  layers: CharacterLayers;
  size?: 'sm' | 'md' | 'lg';
};

export function CharacterRenderer({ layers, size = 'md' }: Props) {
  const dim = size === 'sm' ? 56 : size === 'lg' ? 120 : 88;
  const look = resolveCharacterLook(layers);
  const face = cosmeticDisplayStyle(layers.faceId ?? 'face-01');
  const outfit = cosmeticDisplayStyle(layers.outfitId ?? 'outfit-starter');
  const hair = layers.hairId ? cosmeticDisplayStyle(layers.hairId) : cosmeticDisplayStyle('hair-01');
  const armor = layers.armorId ? cosmeticDisplayStyle(layers.armorId) : null;
  const effect = layers.effectId ? cosmeticDisplayStyle(layers.effectId) : null;
  const accessory = layers.accessoryIds?.[0] ? cosmeticDisplayStyle(layers.accessoryIds[0]) : null;

  return (
    <View style={[styles.wrap, { width: dim, height: dim }]}>
      {layers.frameId === 'frame-champion' ? (
        <View style={[styles.frame, { width: dim + 8, height: dim + 8, borderRadius: (dim + 8) / 2 }]} />
      ) : null}
      <View style={[styles.body, { width: dim, height: dim, borderRadius: dim / 2, backgroundColor: look.outfit }]}>
        <View style={[styles.face, { backgroundColor: look.skin }]}>
          <Text style={styles.faceEmoji}>{look.faceEmoji || face.emoji}</Text>
        </View>
        <View style={[styles.hair, { backgroundColor: look.hair }]}>
          {look.hairEmoji || hair.emoji ? (
            <Text style={styles.miniEmoji}>{look.hairEmoji || hair.emoji}</Text>
          ) : null}
        </View>
        {armor ? (
          <View style={styles.armorBadge}>
            <Text style={styles.miniEmoji}>{armor.emoji}</Text>
          </View>
        ) : null}
        {look.outfitEmoji || outfit.emoji ? (
          <Text style={[styles.outfitEmoji, { fontSize: dim * 0.22 }]}>{look.outfitEmoji || outfit.emoji}</Text>
        ) : null}
      </View>
      {accessory ? <Text style={styles.accessory}>{accessory.emoji}</Text> : null}
      {effect ? <Text style={styles.effect}>{effect.emoji}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  frame: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: colors.rewardGold,
  },
  body: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  face: {
    width: '55%',
    height: '40%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '12%',
  },
  faceEmoji: { fontSize: 20 },
  hair: {
    position: 'absolute',
    top: '8%',
    width: '70%',
    height: '22%',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
    alignItems: 'center',
  },
  armorBadge: { position: 'absolute', bottom: '18%', right: '12%' },
  outfitEmoji: { position: 'absolute', bottom: '8%' },
  miniEmoji: { fontSize: 14 },
  accessory: { position: 'absolute', top: '38%', fontSize: 16 },
  effect: { position: 'absolute', top: -4, right: -4, fontSize: 18 },
});
