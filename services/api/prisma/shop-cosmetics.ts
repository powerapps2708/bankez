/** Expanded locker cosmetics — dresses, accessories, effects. */

export type CosmeticSeed = {
  category: string;
  name: string;
  rarity: string;
  unlockType: string;
  assetKey: string;
  coinPrice?: number;
};

export const STARTER_COSMETICS: CosmeticSeed[] = [
  { category: 'hair', name: 'Short Classic', rarity: 'common', unlockType: 'starter', assetKey: 'hair-01' },
  { category: 'outfit', name: 'Starter Student', rarity: 'common', unlockType: 'starter', assetKey: 'outfit-starter' },
  { category: 'face', name: 'Face 01', rarity: 'common', unlockType: 'starter', assetKey: 'face-01' },
];

export const SHOP_COSMETICS: CosmeticSeed[] = [
  // Hair
  { category: 'hair', name: 'Neon Spike', rarity: 'rare', unlockType: 'coin', coinPrice: 120, assetKey: 'hair-neon' },
  { category: 'hair', name: 'Banker Fade', rarity: 'uncommon', unlockType: 'coin', coinPrice: 80, assetKey: 'hair-fade' },
  { category: 'hair', name: 'Long Waves', rarity: 'uncommon', unlockType: 'coin', coinPrice: 90, assetKey: 'hair-waves' },
  { category: 'hair', name: 'Braided Crown', rarity: 'rare', unlockType: 'coin', coinPrice: 140, assetKey: 'hair-braid' },
  { category: 'hair', name: 'Platinum Buzz', rarity: 'common', unlockType: 'coin', coinPrice: 55, assetKey: 'hair-buzz' },
  { category: 'hair', name: 'Rose Bun', rarity: 'uncommon', unlockType: 'coin', coinPrice: 100, assetKey: 'hair-bun' },
  // Outfits / dresses
  { category: 'outfit', name: 'Quant Jacket', rarity: 'rare', unlockType: 'coin', coinPrice: 200, assetKey: 'outfit-quant' },
  { category: 'outfit', name: 'Exam Warrior', rarity: 'uncommon', unlockType: 'coin', coinPrice: 150, assetKey: 'outfit-warrior' },
  { category: 'outfit', name: 'Formal Blazer', rarity: 'uncommon', unlockType: 'coin', coinPrice: 180, assetKey: 'outfit-blazer' },
  { category: 'outfit', name: 'SBI Officer', rarity: 'rare', unlockType: 'coin', coinPrice: 260, assetKey: 'outfit-officer' },
  { category: 'outfit', name: 'Street Hoodie', rarity: 'common', unlockType: 'coin', coinPrice: 110, assetKey: 'outfit-hoodie' },
  { category: 'outfit', name: 'Festive Kurta', rarity: 'rare', unlockType: 'coin', coinPrice: 220, assetKey: 'outfit-kurta' },
  { category: 'outfit', name: 'Champion Tracksuit', rarity: 'epic', unlockType: 'coin', coinPrice: 320, assetKey: 'outfit-track' },
  { category: 'outfit', name: 'Royal Gown', rarity: 'legendary', unlockType: 'coin', coinPrice: 500, assetKey: 'outfit-gown' },
  // Armor
  { category: 'armor', name: 'Bronze Guard', rarity: 'uncommon', unlockType: 'coin', coinPrice: 180, assetKey: 'armor-bronze' },
  { category: 'armor', name: 'Vault Plate', rarity: 'epic', unlockType: 'coin', coinPrice: 350, assetKey: 'armor-vault' },
  { category: 'armor', name: 'Silver Shield', rarity: 'rare', unlockType: 'coin', coinPrice: 240, assetKey: 'armor-silver' },
  { category: 'armor', name: 'Gold Champion', rarity: 'legendary', unlockType: 'coin', coinPrice: 480, assetKey: 'armor-gold' },
  // Face
  { category: 'face', name: 'Cool Smile', rarity: 'uncommon', unlockType: 'coin', coinPrice: 50, assetKey: 'face-02' },
  { category: 'face', name: 'Warm Glow', rarity: 'common', unlockType: 'coin', coinPrice: 50, assetKey: 'face-03' },
  { category: 'face', name: 'Focused', rarity: 'uncommon', unlockType: 'coin', coinPrice: 60, assetKey: 'face-04' },
  { category: 'face', name: 'Champion Grin', rarity: 'rare', unlockType: 'coin', coinPrice: 85, assetKey: 'face-05' },
  // Accessories
  { category: 'accessory', name: 'Scholar Glasses', rarity: 'common', unlockType: 'coin', coinPrice: 60, assetKey: 'acc-glasses' },
  { category: 'accessory', name: 'Gold Watch', rarity: 'uncommon', unlockType: 'coin', coinPrice: 95, assetKey: 'acc-watch' },
  { category: 'accessory', name: 'Backpack', rarity: 'common', unlockType: 'coin', coinPrice: 70, assetKey: 'acc-backpack' },
  { category: 'accessory', name: 'Headphones', rarity: 'uncommon', unlockType: 'coin', coinPrice: 85, assetKey: 'acc-headphones' },
  { category: 'accessory', name: 'Crown', rarity: 'epic', unlockType: 'coin', coinPrice: 280, assetKey: 'acc-crown' },
  { category: 'accessory', name: 'Scarf', rarity: 'common', unlockType: 'coin', coinPrice: 45, assetKey: 'acc-scarf' },
  { category: 'accessory', name: 'Bow Tie', rarity: 'uncommon', unlockType: 'coin', coinPrice: 55, assetKey: 'acc-bowtie' },
  // Effects
  { category: 'effect', name: 'Coin Sparkle', rarity: 'rare', unlockType: 'coin', coinPrice: 250, assetKey: 'effect-sparkle' },
  { category: 'effect', name: 'Fire Trail', rarity: 'epic', unlockType: 'coin', coinPrice: 320, assetKey: 'effect-fire' },
  { category: 'effect', name: 'Star Aura', rarity: 'rare', unlockType: 'coin', coinPrice: 280, assetKey: 'effect-stars' },
  { category: 'effect', name: 'Lightning', rarity: 'legendary', unlockType: 'coin', coinPrice: 450, assetKey: 'effect-lightning' },
  // Frames
  { category: 'frame', name: 'Champion Ring', rarity: 'epic', unlockType: 'coin', coinPrice: 300, assetKey: 'frame-champion' },
  { category: 'frame', name: 'Gold Halo', rarity: 'legendary', unlockType: 'coin', coinPrice: 400, assetKey: 'frame-gold' },
];
