/** WonderRank world shop catalog — Kenney CC0 GLB models where noted. */

export type CatalogSeed = {
  slug: string;
  name: string;
  category: string;
  zone: 'land' | 'interior' | 'arena';
  coinPrice: number;
  unlockLevel: number;
  assetKey: string;
  modelGlb?: string;
  emoji: string;
  width: number;
  height: number;
  hasInterior?: boolean;
  interiorWidth?: number;
  interiorHeight?: number;
  description?: string;
  rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
};

export const WORLD_CATALOG: CatalogSeed[] = [
  // ── STARTER ──
  {
    slug: 'starter-tent',
    name: 'Study Tent',
    category: 'house',
    zone: 'land',
    coinPrice: 0,
    unlockLevel: 1,
    assetKey: 'bld-tent',
    modelGlb: 'buildings/building-type-q.glb',
    emoji: '⛺',
    width: 2,
    height: 2,
    hasInterior: true,
    interiorWidth: 5,
    interiorHeight: 5,
    description: 'Your first home — enter inside to decorate and study.',
    rarity: 'common',
  },

  // ── HOUSES (Kenney suburban) ──
  { slug: 'suburban-home-a', name: 'Blue Ridge Home', category: 'house', zone: 'land', coinPrice: 120, unlockLevel: 3, assetKey: 'kenney-a', modelGlb: 'buildings/building-type-a.glb', emoji: '🏠', width: 2, height: 2, hasInterior: true, interiorWidth: 5, interiorHeight: 4, description: 'Cozy suburban house with enterable interior.', rarity: 'common' },
  { slug: 'suburban-home-b', name: 'Mint Villa', category: 'house', zone: 'land', coinPrice: 140, unlockLevel: 4, assetKey: 'kenney-b', modelGlb: 'buildings/building-type-b.glb', emoji: '🏡', width: 2, height: 2, hasInterior: true, interiorWidth: 5, interiorHeight: 4, rarity: 'common' },
  { slug: 'suburban-home-c', name: 'Sunset Bungalow', category: 'house', zone: 'land', coinPrice: 160, unlockLevel: 5, assetKey: 'kenney-c', modelGlb: 'buildings/building-type-c.glb', emoji: '🏘️', width: 2, height: 3, hasInterior: true, interiorWidth: 5, interiorHeight: 5, rarity: 'uncommon' },
  { slug: 'suburban-home-d', name: 'Corner Manor', category: 'house', zone: 'land', coinPrice: 190, unlockLevel: 6, assetKey: 'kenney-d', modelGlb: 'buildings/building-type-d.glb', emoji: '🏛️', width: 3, height: 2, hasInterior: true, interiorWidth: 6, interiorHeight: 4, rarity: 'uncommon' },
  { slug: 'suburban-home-e', name: 'Scholar Residence', category: 'house', zone: 'land', coinPrice: 220, unlockLevel: 7, assetKey: 'kenney-e', modelGlb: 'buildings/building-type-e.glb', emoji: '📚', width: 3, height: 2, hasInterior: true, interiorWidth: 6, interiorHeight: 5, rarity: 'uncommon' },
  { slug: 'suburban-home-f', name: 'Garden Cottage', category: 'house', zone: 'land', coinPrice: 250, unlockLevel: 8, assetKey: 'kenney-f', modelGlb: 'buildings/building-type-f.glb', emoji: '🌿', width: 3, height: 3, hasInterior: true, interiorWidth: 6, interiorHeight: 5, rarity: 'rare' },
  { slug: 'suburban-home-g', name: 'Hilltop House', category: 'house', zone: 'land', coinPrice: 280, unlockLevel: 9, assetKey: 'kenney-g', modelGlb: 'buildings/building-type-g.glb', emoji: '⛰️', width: 3, height: 3, hasInterior: true, interiorWidth: 6, interiorHeight: 6, rarity: 'rare' },
  { slug: 'suburban-home-h', name: 'Executive Home', category: 'house', zone: 'land', coinPrice: 320, unlockLevel: 10, assetKey: 'kenney-h', modelGlb: 'buildings/building-type-h.glb', emoji: '💼', width: 3, height: 3, hasInterior: true, interiorWidth: 7, interiorHeight: 6, rarity: 'rare' },
  { slug: 'suburban-home-i', name: 'Twin Duplex', category: 'house', zone: 'land', coinPrice: 350, unlockLevel: 11, assetKey: 'kenney-i', modelGlb: 'buildings/building-type-i.glb', emoji: '🏢', width: 4, height: 2, hasInterior: true, interiorWidth: 7, interiorHeight: 5, rarity: 'rare' },
  { slug: 'suburban-home-j', name: 'Premium Estate', category: 'house', zone: 'land', coinPrice: 420, unlockLevel: 12, assetKey: 'kenney-j', modelGlb: 'buildings/building-type-j.glb', emoji: '✨', width: 4, height: 3, hasInterior: true, interiorWidth: 8, interiorHeight: 6, rarity: 'epic' },
  { slug: 'suburban-home-k', name: 'Banker Mansion', category: 'house', zone: 'land', coinPrice: 550, unlockLevel: 15, assetKey: 'kenney-k', modelGlb: 'buildings/building-type-k.glb', emoji: '🏰', width: 4, height: 4, hasInterior: true, interiorWidth: 8, interiorHeight: 7, rarity: 'epic' },
  { slug: 'suburban-home-l', name: 'Legacy Villa', category: 'house', zone: 'land', coinPrice: 680, unlockLevel: 18, assetKey: 'kenney-l', modelGlb: 'buildings/building-type-l.glb', emoji: '👑', width: 4, height: 4, hasInterior: true, interiorWidth: 9, interiorHeight: 7, rarity: 'legendary' },

  // ── SHOPS & COMMERCIAL ──
  { slug: 'corner-shop', name: 'Corner Shop', category: 'shop', zone: 'land', coinPrice: 200, unlockLevel: 6, assetKey: 'kenney-m', modelGlb: 'buildings/building-type-m.glb', emoji: '🏪', width: 3, height: 2, hasInterior: true, interiorWidth: 6, interiorHeight: 4, description: 'Enter inside — stock shelves & counter decor.', rarity: 'uncommon' },
  { slug: 'market-stall', name: 'Open Market', category: 'shop', zone: 'land', coinPrice: 175, unlockLevel: 5, assetKey: 'kenney-n', modelGlb: 'buildings/building-type-n.glb', emoji: '🛒', width: 2, height: 2, hasInterior: true, interiorWidth: 5, interiorHeight: 4, rarity: 'uncommon' },
  { slug: 'cafe-corner', name: 'Study Café', category: 'shop', zone: 'land', coinPrice: 240, unlockLevel: 8, assetKey: 'kenney-o', modelGlb: 'buildings/building-type-o.glb', emoji: '☕', width: 3, height: 2, hasInterior: true, interiorWidth: 6, interiorHeight: 5, rarity: 'rare' },
  { slug: 'bookstore', name: 'PYQ Bookstore', category: 'shop', zone: 'land', coinPrice: 300, unlockLevel: 10, assetKey: 'kenney-p', modelGlb: 'buildings/building-type-p.glb', emoji: '📖', width: 3, height: 3, hasInterior: true, interiorWidth: 7, interiorHeight: 5, rarity: 'rare' },
  { slug: 'logic-lab', name: 'Logic Lab', category: 'landmark', zone: 'land', coinPrice: 380, unlockLevel: 12, assetKey: 'kenney-r', modelGlb: 'buildings/building-type-r.glb', emoji: '🧪', width: 3, height: 2, hasInterior: true, interiorWidth: 6, interiorHeight: 5, rarity: 'epic' },
  { slug: 'word-library', name: 'Word Library', category: 'landmark', zone: 'land', coinPrice: 450, unlockLevel: 14, assetKey: 'kenney-s', modelGlb: 'buildings/building-type-s.glb', emoji: '📚', width: 4, height: 2, hasInterior: true, interiorWidth: 8, interiorHeight: 5, rarity: 'epic' },
  { slug: 'knowledge-hall', name: 'Hall of Knowledge', category: 'trophy', zone: 'land', coinPrice: 750, unlockLevel: 22, assetKey: 'kenney-t', modelGlb: 'buildings/building-type-t.glb', emoji: '🏛️', width: 4, height: 3, hasInterior: true, interiorWidth: 8, interiorHeight: 6, rarity: 'legendary' },
  { slug: 'quant-tower', name: 'Quant Tower', category: 'landmark', zone: 'land', coinPrice: 520, unlockLevel: 16, assetKey: 'kenney-u', modelGlb: 'buildings/building-type-u.glb', emoji: '🗼', width: 2, height: 3, hasInterior: false, rarity: 'epic' },

  // ── GARDEN & DECOR (nature + props) ──
  { slug: 'focus-tree-large', name: 'Grand Oak', category: 'garden', zone: 'land', coinPrice: 45, unlockLevel: 1, assetKey: 'tree-large', modelGlb: 'nature/tree-large.glb', emoji: '🌳', width: 1, height: 1, rarity: 'common' },
  { slug: 'focus-tree-small', name: 'Young Tree', category: 'garden', zone: 'land', coinPrice: 25, unlockLevel: 1, assetKey: 'tree-small', modelGlb: 'nature/tree-small.glb', emoji: '🌲', width: 1, height: 1, rarity: 'common' },
  { slug: 'flower-planter', name: 'Planter Box', category: 'garden', zone: 'land', coinPrice: 35, unlockLevel: 1, assetKey: 'planter', modelGlb: 'nature/planter.glb', emoji: '🪴', width: 1, height: 1, rarity: 'common' },
  { slug: 'stone-path', name: 'Stone Path', category: 'path', zone: 'land', coinPrice: 18, unlockLevel: 1, assetKey: 'path-short', modelGlb: 'props/path-stones-short.glb', emoji: '🧱', width: 1, height: 1, rarity: 'common' },
  { slug: 'stone-path-long', name: 'Long Stone Path', category: 'path', zone: 'land', coinPrice: 28, unlockLevel: 2, assetKey: 'path-long', modelGlb: 'props/path-stones-long.glb', emoji: '⬜', width: 2, height: 1, rarity: 'common' },
  { slug: 'messy-stones', name: 'Rustic Stones', category: 'path', zone: 'land', coinPrice: 32, unlockLevel: 2, assetKey: 'path-messy', modelGlb: 'props/path-stones-messy.glb', emoji: '🪨', width: 1, height: 1, rarity: 'common' },
  { slug: 'paved-walk', name: 'Paved Walk', category: 'path', zone: 'land', coinPrice: 22, unlockLevel: 1, assetKey: 'path-paved', modelGlb: 'props/path-short.glb', emoji: '🛤️', width: 1, height: 1, rarity: 'common' },
  { slug: 'driveway-short', name: 'Driveway', category: 'path', zone: 'land', coinPrice: 40, unlockLevel: 3, assetKey: 'drive-short', modelGlb: 'props/driveway-short.glb', emoji: '🚗', width: 2, height: 1, rarity: 'uncommon' },
  { slug: 'driveway-long', name: 'Long Driveway', category: 'path', zone: 'land', coinPrice: 55, unlockLevel: 4, assetKey: 'drive-long', modelGlb: 'props/driveway-long.glb', emoji: '🛣️', width: 3, height: 1, rarity: 'uncommon' },
  { slug: 'garden-fence', name: 'Garden Fence', category: 'decoration', zone: 'land', coinPrice: 30, unlockLevel: 2, assetKey: 'fence-low', modelGlb: 'props/fence-low.glb', emoji: '🚧', width: 2, height: 1, rarity: 'common' },
  { slug: 'fence-panel-2', name: 'Fence Panel', category: 'decoration', zone: 'land', coinPrice: 38, unlockLevel: 2, assetKey: 'fence-2', modelGlb: 'props/fence-2x2.glb', emoji: '⬛', width: 2, height: 1, rarity: 'common' },
  { slug: 'fence-panel-3', name: 'Tall Fence', category: 'decoration', zone: 'land', coinPrice: 48, unlockLevel: 3, assetKey: 'fence-3', modelGlb: 'props/fence-3x3.glb', emoji: '🧱', width: 2, height: 1, rarity: 'uncommon' },
  { slug: 'pet-house', name: 'Pet House', category: 'pet', zone: 'land', coinPrice: 85, unlockLevel: 3, assetKey: 'kenney-c', modelGlb: 'buildings/building-type-c.glb', emoji: '🐾', width: 1, height: 1, hasInterior: false, rarity: 'uncommon' },
  { slug: 'coin-fountain', name: 'Coin Fountain', category: 'decoration', zone: 'land', coinPrice: 120, unlockLevel: 6, assetKey: 'bld-fountain', emoji: '⛲', width: 2, height: 2, rarity: 'rare' },
  { slug: 'boss-trophy', name: 'Boss Trophy', category: 'trophy', zone: 'land', coinPrice: 200, unlockLevel: 8, assetKey: 'bld-trophy', emoji: '🏆', width: 1, height: 1, rarity: 'rare' },

  // ── ARENA ZONE (place in arena corner) ──
  { slug: 'arena-ring', name: 'Arena Ring', category: 'arena', zone: 'arena', coinPrice: 0, unlockLevel: 1, assetKey: 'arena-ring', modelGlb: 'buildings/building-type-d.glb', emoji: '🏟️', width: 4, height: 3, description: 'Free arena foundation — place in arena zone.', rarity: 'common' },
  { slug: 'arena-gate', name: 'Arena Gate', category: 'arena', zone: 'arena', coinPrice: 90, unlockLevel: 3, assetKey: 'arena-gate', modelGlb: 'props/fence-1x4.glb', emoji: '🚪', width: 2, height: 1, rarity: 'uncommon' },
  { slug: 'arena-banner', name: 'Victory Banner', category: 'arena', zone: 'arena', coinPrice: 65, unlockLevel: 2, assetKey: 'arena-banner', emoji: '🚩', width: 1, height: 2, rarity: 'common' },
  { slug: 'arena-seats', name: 'Spectator Seats', category: 'arena', zone: 'arena', coinPrice: 110, unlockLevel: 4, assetKey: 'arena-seats', modelGlb: 'props/fence-3x2.glb', emoji: '🪑', width: 2, height: 1, rarity: 'uncommon' },
  { slug: 'arena-torch', name: 'Arena Torch', category: 'arena', zone: 'arena', coinPrice: 75, unlockLevel: 3, assetKey: 'arena-torch', emoji: '🔥', width: 1, height: 1, rarity: 'common' },
  { slug: 'arena-podium', name: 'Champion Podium', category: 'arena', zone: 'arena', coinPrice: 180, unlockLevel: 7, assetKey: 'arena-podium', modelGlb: 'buildings/building-type-a.glb', emoji: '🥇', width: 2, height: 2, rarity: 'rare' },
  { slug: 'arena-colosseum', name: 'Battle Colosseum', category: 'arena', zone: 'arena', coinPrice: 420, unlockLevel: 12, assetKey: 'arena-col', modelGlb: 'buildings/building-type-j.glb', emoji: '⚔️', width: 4, height: 3, hasInterior: true, interiorWidth: 6, interiorHeight: 5, rarity: 'epic' },
  { slug: 'arena-scoreboard', name: 'Live Scoreboard', category: 'arena', zone: 'arena', coinPrice: 250, unlockLevel: 9, assetKey: 'arena-score', modelGlb: 'buildings/building-type-e.glb', emoji: '📊', width: 2, height: 2, rarity: 'rare' },

  // ── INTERIOR (enter buildings to place) ──
  { slug: 'interior-welcome', name: 'Welcome Mat', category: 'floor', zone: 'interior', coinPrice: 0, unlockLevel: 1, assetKey: 'int-welcome', modelGlb: 'interior/rugSquare.fbx', emoji: '🟩', width: 2, height: 1, description: 'Free starter mat inside your tent.', rarity: 'common' },
  { slug: 'interior-bed', name: 'Cozy Bed', category: 'furniture', zone: 'interior', coinPrice: 45, unlockLevel: 1, assetKey: 'int-bed', modelGlb: 'interior/bedDouble.fbx', emoji: '🛏️', width: 2, height: 1, rarity: 'common' },
  { slug: 'interior-desk', name: 'Study Desk', category: 'furniture', zone: 'interior', coinPrice: 40, unlockLevel: 1, assetKey: 'int-desk', modelGlb: 'interior/desk.fbx', emoji: '🪑', width: 2, height: 1, rarity: 'common' },
  { slug: 'interior-chair', name: 'Chair', category: 'furniture', zone: 'interior', coinPrice: 18, unlockLevel: 1, assetKey: 'int-chair', modelGlb: 'interior/chair.fbx', emoji: '💺', width: 1, height: 1, rarity: 'common' },
  { slug: 'interior-rug', name: 'Warm Rug', category: 'floor', zone: 'interior', coinPrice: 30, unlockLevel: 1, assetKey: 'int-rug', modelGlb: 'interior/rugRectangle.fbx', emoji: '🟫', width: 2, height: 2, rarity: 'common' },
  { slug: 'interior-lamp', name: 'Table Lamp', category: 'light', zone: 'interior', coinPrice: 25, unlockLevel: 1, assetKey: 'int-lamp', modelGlb: 'interior/lampRoundTable.fbx', emoji: '🪔', width: 1, height: 1, rarity: 'common' },
  { slug: 'interior-painting', name: 'Wall Painting', category: 'art', zone: 'interior', coinPrice: 65, unlockLevel: 3, assetKey: 'int-painting', modelGlb: 'interior/books.fbx', emoji: '🖼️', width: 1, height: 1, description: 'Premium art for your walls.', rarity: 'uncommon' },
  { slug: 'interior-painting-gold', name: 'Golden Frame Art', category: 'art', zone: 'interior', coinPrice: 120, unlockLevel: 6, assetKey: 'int-art-gold', modelGlb: 'interior/paneling.fbx', emoji: '🎨', width: 1, height: 1, rarity: 'rare' },
  { slug: 'interior-painting-master', name: 'Masterpiece', category: 'art', zone: 'interior', coinPrice: 220, unlockLevel: 10, assetKey: 'int-art-master', modelGlb: 'interior/bookcaseClosedDoors.fbx', emoji: '🖌️', width: 2, height: 1, rarity: 'epic' },
  { slug: 'interior-marble-floor', name: 'Marble Floor', category: 'floor', zone: 'interior', coinPrice: 75, unlockLevel: 5, assetKey: 'int-marble', modelGlb: 'interior/floorFull.fbx', emoji: '◻️', width: 2, height: 2, rarity: 'uncommon' },
  { slug: 'interior-wood-floor', name: 'Hardwood Floor', category: 'floor', zone: 'interior', coinPrice: 55, unlockLevel: 3, assetKey: 'int-wood', modelGlb: 'interior/floorHalf.fbx', emoji: '🟤', width: 2, height: 2, rarity: 'common' },
  { slug: 'interior-bookshelf', name: 'Bookshelf', category: 'furniture', zone: 'interior', coinPrice: 60, unlockLevel: 2, assetKey: 'int-shelf', modelGlb: 'interior/bookcaseClosed.fbx', emoji: '📚', width: 1, height: 2, rarity: 'common' },
  { slug: 'interior-bookshelf-tall', name: 'Tall Library', category: 'furniture', zone: 'interior', coinPrice: 95, unlockLevel: 5, assetKey: 'int-shelf-tall', modelGlb: 'interior/bookcaseClosedWide.fbx', emoji: '📖', width: 2, height: 2, rarity: 'uncommon' },
  { slug: 'interior-plant', name: 'House Plant', category: 'decoration', zone: 'interior', coinPrice: 22, unlockLevel: 1, assetKey: 'int-plant', modelGlb: 'interior/plantSmall1.fbx', emoji: '🪴', width: 1, height: 1, rarity: 'common' },
  { slug: 'interior-plant-lux', name: 'Luxury Palm', category: 'decoration', zone: 'interior', coinPrice: 85, unlockLevel: 5, assetKey: 'int-palm', modelGlb: 'interior/pottedPlant.fbx', emoji: '🌴', width: 1, height: 1, rarity: 'uncommon' },
  { slug: 'interior-pet-cat', name: 'Cat', category: 'pet', zone: 'interior', coinPrice: 80, unlockLevel: 4, assetKey: 'int-cat', modelGlb: 'interior/bear.fbx', emoji: '🐱', width: 1, height: 1, rarity: 'uncommon' },
  { slug: 'interior-pet-dog', name: 'Dog', category: 'pet', zone: 'interior', coinPrice: 80, unlockLevel: 4, assetKey: 'int-dog', modelGlb: 'interior/bear.fbx', emoji: '🐶', width: 1, height: 1, rarity: 'uncommon' },
  { slug: 'interior-shop-counter', name: 'Shop Counter', category: 'shop', zone: 'interior', coinPrice: 110, unlockLevel: 8, assetKey: 'int-counter', modelGlb: 'interior/kitchenBar.fbx', emoji: '🛒', width: 2, height: 1, rarity: 'rare' },
  { slug: 'interior-npc-greeter', name: 'Friendly Greeter', category: 'npc', zone: 'interior', coinPrice: 130, unlockLevel: 6, assetKey: 'int-npc', modelGlb: 'interior/chairDesk.fbx', emoji: '🧑‍💼', width: 1, height: 1, rarity: 'rare' },
  { slug: 'interior-sofa', name: 'Lounge Sofa', category: 'furniture', zone: 'interior', coinPrice: 70, unlockLevel: 3, assetKey: 'int-sofa', modelGlb: 'interior/loungeSofa.fbx', emoji: '🛋️', width: 2, height: 1, rarity: 'uncommon' },
  { slug: 'interior-tv', name: 'Study Screen', category: 'furniture', zone: 'interior', coinPrice: 150, unlockLevel: 7, assetKey: 'int-tv', modelGlb: 'interior/televisionModern.fbx', emoji: '📺', width: 2, height: 1, rarity: 'rare' },
  { slug: 'interior-trophy-case', name: 'Trophy Case', category: 'trophy', zone: 'interior', coinPrice: 180, unlockLevel: 9, assetKey: 'int-trophy', modelGlb: 'interior/cabinetTelevision.fbx', emoji: '🏆', width: 2, height: 1, rarity: 'epic' },
  { slug: 'interior-chandelier', name: 'Chandelier', category: 'light', zone: 'interior', coinPrice: 200, unlockLevel: 10, assetKey: 'int-chandelier', modelGlb: 'interior/lampSquareCeiling.fbx', emoji: '💡', width: 1, height: 1, rarity: 'epic' },
];
