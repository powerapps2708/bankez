/** Wonderland ownership — home, town shop, pet, mountain, land. Per-user when scoped. */

export type GardenStyle = 'cottage' | 'vegetable' | 'magical';
export type ShopStyle =
  | 'bakery'
  | 'flower'
  | 'bookshop'
  | 'restaurant'
  | 'cafe'
  | 'toystore'
  | 'general';

export const ALL_SHOP_STYLES: ShopStyle[] = [
  'bakery',
  'flower',
  'bookshop',
  'restaurant',
  'cafe',
  'toystore',
  'general',
];

export function isShopStyle(v: unknown): v is ShopStyle {
  return typeof v === 'string' && (ALL_SHOP_STYLES as string[]).includes(v);
}
export type LandPlotId =
  | 'home'
  | 'backyard'
  | 'field'
  | 'shop_extension'
  | 'forest_edge'
  | 'riverfront'
  | 'town_expansion'
  | 'outskirts_west'
  | 'outskirts_east'
  | 'mountain_far_shore';

export type ExtraLotKind = 'shop' | 'garden';
export type ExtraLotSave = {
  id: string;
  kind: ExtraLotKind;
  style: string;
};

export type IslandSaveData = {
  version: number;
  coins: number;
  wood: number;
  stone: number;
  flowers: number;
  collected: string[];
  gardenStyle: GardenStyle | null;
  shopStyle: ShopStyle | null;
  ownedLand: LandPlotId[];
  extraLots: ExtraLotSave[];
  petsAdopted: string[];
  foxTrust: number;
  foxAdopted: boolean;
  summitSeen: boolean;
  distantIslandSeen: boolean;
  mountainFarUnlocked: boolean;
};

const KEY_BASE = 'wonderrank.wonderland.v3';
const KEY_V2 = 'wonderrank.wonderland.v2';

let scopedUserId: string | null = null;

const DEFAULT: IslandSaveData = {
  version: 3,
  coins: 0,
  wood: 0,
  stone: 0,
  flowers: 0,
  collected: [],
  gardenStyle: null,
  shopStyle: null,
  ownedLand: ['home'],
  extraLots: [],
  petsAdopted: [],
  foxTrust: 0,
  foxAdopted: false,
  summitSeen: false,
  distantIslandSeen: false,
  mountainFarUnlocked: false,
};

function storageKey(userId = scopedUserId) {
  return userId ? `${KEY_BASE}.${userId}` : KEY_BASE;
}

/** Call before constructing IslandProgress so each WonderRank user gets a private island. */
export function setIslandSaveUser(userId: string | null | undefined) {
  scopedUserId = userId?.trim() ? userId.trim() : null;
}

export function getIslandSaveUser() {
  return scopedUserId;
}

function normalizeSave(p: Partial<IslandSaveData>): IslandSaveData {
  const owned: LandPlotId[] = Array.isArray(p.ownedLand)
    ? ([...p.ownedLand] as LandPlotId[])
    : ['home'];
  if (!owned.includes('home')) owned.unshift('home');
  return {
    ...DEFAULT,
    ...p,
    collected: Array.isArray(p.collected) ? [...p.collected] : [],
    ownedLand: owned,
    extraLots: Array.isArray(p.extraLots) ? [...p.extraLots] : [],
    petsAdopted: Array.isArray(p.petsAdopted) ? [...p.petsAdopted] : [],
    shopStyle: isShopStyle(p.shopStyle) ? p.shopStyle : null,
    mountainFarUnlocked: !!p.mountainFarUnlocked,
    version: 3,
  };
}

export function loadIslandSave(): IslandSaveData {
  try {
    const raw3 = localStorage.getItem(storageKey());
    if (raw3) {
      return normalizeSave(JSON.parse(raw3) as Partial<IslandSaveData>);
    }
    if (scopedUserId) {
      const legacy = localStorage.getItem(KEY_BASE);
      if (legacy) {
        const data = normalizeSave(JSON.parse(legacy) as Partial<IslandSaveData>);
        writeIslandSave(data);
        return data;
      }
    }
    const raw2 = localStorage.getItem(KEY_V2);
    if (raw2) {
      return normalizeSave(JSON.parse(raw2) as Partial<IslandSaveData>);
    }
    const raw1 = localStorage.getItem('wonderrank.wonderland.v1');
    if (raw1) {
      const p = JSON.parse(raw1) as Record<string, unknown>;
      return normalizeSave({
        wood: typeof p.wood === 'number' ? p.wood : 0,
        stone: typeof p.stone === 'number' ? p.stone : 0,
        flowers: typeof p.flowers === 'number' ? p.flowers : 0,
        gardenStyle: (p.gardenStyle as GardenStyle) ?? null,
        foxTrust: typeof p.foxTrust === 'number' ? p.foxTrust : 0,
        foxAdopted: !!p.foxAdopted,
        summitSeen: !!p.summitSeen,
        distantIslandSeen: !!p.distantIslandSeen,
        collected: Array.isArray(p.collected) ? (p.collected as string[]) : [],
        shopStyle: null,
        ownedLand: ['home'],
      });
    }
    return { ...DEFAULT, collected: [], ownedLand: ['home'], extraLots: [], petsAdopted: [] };
  } catch {
    return { ...DEFAULT, collected: [], ownedLand: ['home'], extraLots: [], petsAdopted: [] };
  }
}

export function writeIslandSave(data: IslandSaveData) {
  localStorage.setItem(storageKey(), JSON.stringify(data));
}

export function seedIslandSave(save: Partial<IslandSaveData> | null | undefined) {
  if (!save || typeof save !== 'object') return;
  writeIslandSave(normalizeSave(save));
}

export function clearIslandSave() {
  localStorage.removeItem(storageKey());
  if (!scopedUserId) {
    localStorage.removeItem(KEY_V2);
    localStorage.removeItem('wonderrank.wonderland.v1');
  }
}

export class IslandProgress {
  data: IslandSaveData;
  onChange: (() => void) | null = null;
  onPersist: ((data: IslandSaveData) => void) | null = null;

  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;

  constructor() {
    this.data = loadIslandSave();
  }

  private persist() {
    this.dirty = true;
    this.onChange?.();
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      if (!this.dirty) return;
      this.dirty = false;
      writeIslandSave(this.data);
      this.onPersist?.(this.data);
    }, typeof document !== 'undefined' &&
      (document.body.classList.contains('touch-play') ||
        document.body.classList.contains('embedded'))
      ? 2500
      : 400);
  }

  flush() {
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    if (this.dirty) {
      this.dirty = false;
      writeIslandSave(this.data);
      this.onPersist?.(this.data);
    }
  }

  get coins() {
    return this.data.coins;
  }

  addCoins(n: number) {
    this.data.coins = Math.max(0, this.data.coins + n);
    this.persist();
  }

  hasCollected(id: string) {
    return this.data.collected.includes(id);
  }

  markCollected(id: string) {
    if (this.hasCollected(id)) return;
    this.data.collected.push(id);
    this.persist();
  }

  addResource(kind: 'wood' | 'stone' | 'flowers', n: number) {
    this.data[kind] = Math.max(0, this.data[kind] + n);
    this.persist();
  }

  canAfford(cost: { wood?: number; stone?: number; flowers?: number }) {
    return (
      this.data.wood >= (cost.wood ?? 0) &&
      this.data.stone >= (cost.stone ?? 0) &&
      this.data.flowers >= (cost.flowers ?? 0)
    );
  }

  spend(cost: { wood?: number; stone?: number; flowers?: number }) {
    if (!this.canAfford(cost)) return false;
    this.data.wood -= cost.wood ?? 0;
    this.data.stone -= cost.stone ?? 0;
    this.data.flowers -= cost.flowers ?? 0;
    this.persist();
    return true;
  }

  ownsLand(id: LandPlotId) {
    return this.data.ownedLand.includes(id);
  }

  canAffordLand(cost: { wood?: number; stone?: number; flowers?: number; coins?: number }) {
    return this.canAfford(cost) && this.data.coins >= (cost.coins ?? 0);
  }

  buyLand(id: LandPlotId, cost: { wood?: number; stone?: number; flowers?: number; coins?: number }) {
    if (this.ownsLand(id)) return false;
    if (!this.canAffordLand(cost)) return false;
    this.data.wood -= cost.wood ?? 0;
    this.data.stone -= cost.stone ?? 0;
    this.data.flowers -= cost.flowers ?? 0;
    this.data.coins -= cost.coins ?? 0;
    this.data.ownedLand.push(id);
    this.persist();
    return true;
  }

  hasExtraLot(id: string) {
    return this.data.extraLots.some((l) => l.id === id);
  }

  addExtraLot(lot: ExtraLotSave) {
    if (this.hasExtraLot(lot.id)) return false;
    this.data.extraLots.push(lot);
    this.persist();
    return true;
  }

  hasPet(id: string) {
    return this.data.petsAdopted.includes(id) || (id === 'fox' && this.data.foxAdopted);
  }

  adoptPet(id: string) {
    if (this.hasPet(id)) return false;
    this.data.petsAdopted.push(id);
    this.persist();
    return true;
  }

  unlockMountainFar() {
    if (this.data.mountainFarUnlocked) return false;
    this.data.mountainFarUnlocked = true;
    if (!this.ownsLand('mountain_far_shore')) {
      this.data.ownedLand.push('mountain_far_shore');
    }
    this.persist();
    return true;
  }

  setGarden(style: GardenStyle) {
    this.data.gardenStyle = style;
    this.persist();
  }

  setShop(style: ShopStyle) {
    this.data.shopStyle = style;
    this.persist();
  }

  bumpFoxTrust() {
    this.data.foxTrust = Math.min(3, this.data.foxTrust + 1);
    this.persist();
  }

  adoptFox() {
    this.data.foxAdopted = true;
    this.data.foxTrust = 3;
    if (!this.data.petsAdopted.includes('fox')) this.data.petsAdopted.push('fox');
    this.persist();
  }

  markSummitSeen() {
    this.data.summitSeen = true;
    this.data.distantIslandSeen = true;
    this.persist();
  }
}
