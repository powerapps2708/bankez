import type { ImageSourcePropType } from 'react-native';

/** Tile textures for world grid surfaces. */
export const WORLD_TILES = {
  grass: require('../assets/world/tiles/grass.png'),
  stone: require('../assets/world/tiles/stone.png'),
  marble: require('../assets/world/tiles/marble.png'),
  wood: require('../assets/world/tiles/wood.png'),
  dirt: require('../assets/world/tiles/dirt.png'),
} as const satisfies Record<string, ImageSourcePropType>;

export type WorldTileKey = keyof typeof WORLD_TILES;

/** Building / decor sprites keyed by catalog assetKey. */
export const WORLD_BUILDINGS: Record<string, ImageSourcePropType> = {
  'bld-tent': require('../assets/world/buildings/bld-tent.png'),
  'bld-house': require('../assets/world/buildings/bld-house.png'),
  'bld-cottage': require('../assets/world/buildings/bld-cottage.png'),
  'bld-shop': require('../assets/world/buildings/bld-shop.png'),
  'bld-pethouse': require('../assets/world/buildings/bld-pethouse.png'),
  'bld-tree': require('../assets/world/buildings/bld-tree.png'),
  'bld-bench': require('../assets/world/buildings/bld-bench.png'),
  'bld-path': require('../assets/world/buildings/bld-path.png'),
  'bld-stone': require('../assets/world/buildings/bld-stone.png'),
  'bld-marble': require('../assets/world/buildings/bld-marble.png'),
  'bld-flowers': require('../assets/world/buildings/bld-flowers.png'),
  'bld-lamp': require('../assets/world/buildings/bld-lamp.png'),
  'bld-fountain': require('../assets/world/buildings/bld-fountain.png'),
  'bld-library': require('../assets/world/buildings/bld-library.png'),
  'bld-lab': require('../assets/world/buildings/bld-lab.png'),
  'bld-tower': require('../assets/world/buildings/bld-tower.png'),
  'bld-hall': require('../assets/world/buildings/bld-hall.png'),
  'bld-trophy': require('../assets/world/buildings/bld-trophy.png'),
  'arena-ring': require('../assets/world/buildings/arena-ring.png'),
  'arena-banner': require('../assets/world/buildings/arena-banner.png'),
  'arena-seats': require('../assets/world/buildings/arena-seats.png'),
  'arena-torch': require('../assets/world/buildings/arena-torch.png'),
  'arena-podium': require('../assets/world/buildings/arena-podium.png'),
  'arena-gate': require('../assets/world/buildings/arena-gate.png'),
  'int-welcome': require('../assets/world/buildings/int-welcome.png'),
  'int-bed': require('../assets/world/buildings/int-bed.png'),
  'int-desk': require('../assets/world/buildings/int-desk.png'),
  'int-chair': require('../assets/world/buildings/int-chair.png'),
  'int-rug': require('../assets/world/buildings/int-rug.png'),
  'int-lamp': require('../assets/world/buildings/int-lamp.png'),
  'int-painting': require('../assets/world/buildings/int-painting.png'),
  'int-art-gold': require('../assets/world/buildings/int-art-gold.png'),
  'int-art-master': require('../assets/world/buildings/int-art-master.png'),
  'int-marble': require('../assets/world/buildings/int-marble.png'),
  'int-wood': require('../assets/world/buildings/int-wood.png'),
  'int-shelf': require('../assets/world/buildings/int-shelf.png'),
  'int-shelf-tall': require('../assets/world/buildings/int-shelf-tall.png'),
  'int-plant': require('../assets/world/buildings/int-plant.png'),
  'int-palm': require('../assets/world/buildings/int-palm.png'),
  'int-cat': require('../assets/world/buildings/int-cat.png'),
  'int-dog': require('../assets/world/buildings/int-dog.png'),
  'int-counter': require('../assets/world/buildings/int-counter.png'),
  'int-npc': require('../assets/world/buildings/int-npc.png'),
  'int-sofa': require('../assets/world/buildings/int-sofa.png'),
  'int-tv': require('../assets/world/buildings/int-tv.png'),
  'int-trophy': require('../assets/world/buildings/int-trophy.png'),
  'int-chandelier': require('../assets/world/buildings/int-chandelier.png'),
};

/** Pick ground tile from building slug/category when placed. */
export function tileForBuilding(slug: string, category: string): WorldTileKey {
  if (slug.includes('marble') || category === 'floor' && slug.includes('marble')) return 'marble';
  if (slug.includes('stone') || slug.includes('path') || category === 'path') return 'stone';
  if (category === 'floor') return 'wood';
  if (category === 'arena') return 'dirt';
  return 'grass';
}

export function buildingImage(assetKey: string): ImageSourcePropType | null {
  return WORLD_BUILDINGS[assetKey] ?? null;
}
