import { Image, ImageBackground, StyleSheet, Text, View } from 'react-native';
import { WORLD_BUILDINGS, WORLD_TILES, type WorldTileKey } from '@/constants/worldAssets';

type TileProps = {
  surface: WorldTileKey;
  size: number;
};

export function WorldTileImage({ surface, size }: TileProps) {
  return (
    <ImageBackground
      source={WORLD_TILES[surface]}
      style={{ width: size, height: size }}
      imageStyle={styles.tileImage}
      resizeMode="cover"
    />
  );
}

type BuildingProps = {
  assetKey: string;
  width: number;
  height: number;
  showEnterHint?: boolean;
};

export function BuildingImage({ assetKey, width, height, showEnterHint }: BuildingProps) {
  const source = WORLD_BUILDINGS[assetKey];
  if (!source) return null;

  return (
    <View style={[styles.buildingWrap, { width, height }]}>
      <Image source={source} style={styles.buildingImg} resizeMode="contain" />
      {showEnterHint ? <Text style={styles.enterHint}>ENTER</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tileImage: { width: '100%', height: '100%' },
  buildingWrap: { alignItems: 'center', justifyContent: 'flex-end' },
  buildingImg: { width: '130%', height: '130%' },
  enterHint: {
    position: 'absolute',
    bottom: 2,
    fontSize: 7,
    fontWeight: '900',
    color: '#fff',
    backgroundColor: 'rgba(6,182,212,0.85)',
    paddingHorizontal: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
});
