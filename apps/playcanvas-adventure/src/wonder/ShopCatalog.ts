import type { ShopStyle } from '../progress/IslandProgress';

export type ShopChoice = { id: ShopStyle; title: string; blurb: string; tag: string };

/** All shops the player can open on a plot. */
export const SHOP_CHOICES: ShopChoice[] = [
  { id: 'bakery', title: 'Bakery', blurb: 'Pink & blue cake shop with a glass sweets shed.', tag: 'Cute' },
  { id: 'flower', title: 'Florist', blurb: 'Sage walls, glass greenhouse, hanging baskets.', tag: 'Cute' },
  { id: 'bookshop', title: 'Bookshop', blurb: 'A giant open-book roof and a full library.', tag: 'Quiet' },
  { id: 'restaurant', title: 'Restaurant', blurb: 'Warm terracotta walls, striped awning, outdoor tables.', tag: 'Cozy' },
  { id: 'cafe', title: 'Café', blurb: 'Mint cream walls, coffee steam, a tiny patio.', tag: 'Soft' },
  { id: 'toystore', title: 'Toy Shop', blurb: 'Bright blocks, hanging toys, a playful storefront.', tag: 'Fun' },
  { id: 'general', title: 'General Store', blurb: 'Market crates, green awning, everyday supplies.', tag: 'Handy' },
];

export function shopFootprint(style: ShopStyle): { w: number; d: number } {
  switch (style) {
    case 'flower':
      return { w: 8, d: 9 };
    case 'bookshop':
      return { w: 7, d: 8 };
    case 'restaurant':
      return { w: 7, d: 7 };
    case 'cafe':
      return { w: 5, d: 5 };
    case 'toystore':
      return { w: 5, d: 5 };
    case 'general':
      return { w: 6, d: 5 };
    default:
      return { w: 4, d: 4 };
  }
}

export function shopOpenWhisper(style: ShopStyle): string {
  switch (style) {
    case 'bakery':
      return 'Your bakery opens. Warm light fills the square.';
    case 'flower':
      return 'Your flower shop blooms. The town smells of spring.';
    case 'bookshop':
      return 'Your bookshop settles in. Quiet lamps, quiet stories.';
    case 'restaurant':
      return 'Your restaurant opens. Lanterns glow over the tables.';
    case 'cafe':
      return 'Your café opens. Soft steam curls into the street.';
    case 'toystore':
      return 'Your toy shop opens. Bright colors spill onto the path.';
    case 'general':
      return 'Your general store opens. Crates stacked, ready for town.';
  }
}

export const BAG_LOOK: Record<ShopStyle, { rgb: [number, number, number]; label: string }> = {
  bakery: { rgb: [0.95, 0.55, 0.72], label: 'BAKERY' },
  flower: { rgb: [0.4, 0.65, 0.95], label: 'FLORIST' },
  bookshop: { rgb: [0.55, 0.38, 0.22], label: 'BOOKSHOP' },
  restaurant: { rgb: [0.85, 0.35, 0.28], label: 'EATERY' },
  cafe: { rgb: [0.55, 0.72, 0.62], label: 'CAFÉ' },
  toystore: { rgb: [0.95, 0.7, 0.25], label: 'TOYS' },
  general: { rgb: [0.35, 0.55, 0.38], label: 'STORE' },
};

export type ShopSignMeta = {
  title: string;
  sub: string;
  wood: string;
  ink: string;
  theme: 'plain' | 'bakery' | 'florist' | 'restaurant' | 'cafe' | 'toy' | 'general';
  board: [number, number, number];
  post: [number, number, number];
};

export function shopSignMeta(style: ShopStyle): ShopSignMeta {
  switch (style) {
    case 'bakery':
      return {
        title: 'BAKERY',
        sub: 'Cakes · cupcakes · sweet treats',
        wood: '#c45a8a',
        ink: '#fff8fc',
        theme: 'bakery',
        board: [0.95, 0.7, 0.82],
        post: [0.65, 0.8, 0.95],
      };
    case 'flower':
      return {
        title: 'FLORIST',
        sub: 'Bouquets · baskets · blooms',
        wood: '#3d6b45',
        ink: '#fff8f0',
        theme: 'florist',
        board: [0.45, 0.72, 0.95],
        post: [0.45, 0.7, 0.95],
      };
    case 'bookshop':
      return {
        title: 'BOOK SHOP',
        sub: 'Stories & quiet corners',
        wood: '#2a2430',
        ink: '#fff8fc',
        theme: 'plain',
        board: [0.32, 0.2, 0.1],
        post: [0.38, 0.26, 0.14],
      };
    case 'restaurant':
      return {
        title: 'RESTAURANT',
        sub: 'Warm plates · evening lanterns',
        wood: '#8a3428',
        ink: '#fff8f0',
        theme: 'restaurant',
        board: [0.72, 0.32, 0.24],
        post: [0.42, 0.28, 0.18],
      };
    case 'cafe':
      return {
        title: 'CAFÉ',
        sub: 'Coffee · tea · quiet mornings',
        wood: '#4a6b58',
        ink: '#fffaf5',
        theme: 'cafe',
        board: [0.72, 0.86, 0.78],
        post: [0.55, 0.7, 0.6],
      };
    case 'toystore':
      return {
        title: 'TOY SHOP',
        sub: 'Blocks · balls · tiny wonders',
        wood: '#c45a28',
        ink: '#fff8f0',
        theme: 'toy',
        board: [0.95, 0.72, 0.28],
        post: [0.35, 0.55, 0.9],
      };
    case 'general':
      return {
        title: 'GENERAL',
        sub: 'Crates · tools · daily goods',
        wood: '#2f5a38',
        ink: '#fff8f0',
        theme: 'general',
        board: [0.38, 0.55, 0.4],
        post: [0.45, 0.35, 0.22],
      };
  }
}

export function yardPadColor(style: ShopStyle): [number, number, number] {
  switch (style) {
    case 'bakery':
      return [0.95, 0.82, 0.9];
    case 'flower':
      return [0.78, 0.9, 0.72];
    case 'bookshop':
      return [0.48, 0.36, 0.24];
    case 'restaurant':
      return [0.55, 0.38, 0.28];
    case 'cafe':
      return [0.82, 0.9, 0.84];
    case 'toystore':
      return [0.95, 0.88, 0.7];
    case 'general':
      return [0.45, 0.5, 0.38];
  }
}

export function previewShellColor(style: ShopStyle): [number, number, number] {
  switch (style) {
    case 'bakery':
      return [0.98, 0.9, 0.94];
    case 'flower':
      return [0.9, 0.95, 0.86];
    case 'bookshop':
      return [0.9, 0.85, 0.75];
    case 'restaurant':
      return [0.88, 0.55, 0.42];
    case 'cafe':
      return [0.86, 0.94, 0.88];
    case 'toystore':
      return [0.98, 0.85, 0.45];
    case 'general':
      return [0.7, 0.82, 0.68];
  }
}

export function yardGlowColor(style: ShopStyle): [number, number, number] {
  switch (style) {
    case 'bakery':
      return [1, 0.75, 0.88];
    case 'flower':
      return [0.75, 1, 0.7];
    case 'bookshop':
      return [1, 0.78, 0.5];
    case 'restaurant':
      return [1, 0.55, 0.35];
    case 'cafe':
      return [0.75, 0.95, 0.8];
    case 'toystore':
      return [1, 0.85, 0.4];
    case 'general':
      return [0.7, 0.9, 0.55];
  }
}
