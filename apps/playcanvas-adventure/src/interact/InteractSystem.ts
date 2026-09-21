import type { Entity } from 'playcanvas';

export type InteractKind = 'door' | 'inspect' | 'talk' | 'pickup' | 'use' | 'sit';

export type SitSpot = {
  x: number;
  y: number;
  z: number;
  /** Degrees — facing while seated. */
  yaw: number;
};

export type Interactable = {
  id: string;
  kind: InteractKind;
  /** Prompt verb, e.g. Open / Inspect / Talk / Sit */
  prompt: string;
  /** Optional cost / requirement line shown above the USE prompt */
  detail?: string;
  position: { x: number; y: number; z: number };
  radius: number;
  entity?: Entity;
  once?: boolean;
  consumed?: boolean;
  /** If set, main routes this to player.sitAt instead of onActivate. */
  sitSpot?: SitSpot;
  onActivate: () => void | Promise<void>;
};

const PRIORITY: Record<InteractKind, number> = {
  use: 5,
  pickup: 4,
  door: 3,
  sit: 3,
  talk: 2,
  inspect: 1,
};

function isBuyable(it: Interactable) {
  return (
    it.id.includes('_buy_') ||
    it.id.endsWith('_build') ||
    it.prompt.toLowerCase().includes('choose') ||
    it.prompt.toLowerCase().includes('build') ||
    it.prompt.toLowerCase().includes('buy')
  );
}

export class InteractSystem {
  items: Interactable[] = [];
  active: Interactable | null = null;

  add(item: Interactable) {
    this.items.push(item);
  }

  update(playerX: number, playerZ: number) {
    let best: Interactable | null = null;
    let bestScore = -Infinity;
    for (const it of this.items) {
      if (it.consumed) continue;
      const dx = it.position.x - playerX;
      const dz = it.position.z - playerZ;
      const d = Math.hypot(dx, dz);
      if (d > it.radius) continue;
      // Prefer buy/use over "read sign" when both overlap
      const score = PRIORITY[it.kind] * 100 - d;
      if (score > bestScore) {
        best = it;
        bestScore = score;
      }
    }
    this.active = best;
    return best;
  }

  /** Nearest buyable lot/shop within an expanded radius — used by B key. */
  findNearestBuyable(playerX: number, playerZ: number, maxDist = 6.5): Interactable | null {
    let best: Interactable | null = null;
    let bestDist = Infinity;
    for (const it of this.items) {
      if (it.consumed || !isBuyable(it)) continue;
      const d = Math.hypot(it.position.x - playerX, it.position.z - playerZ);
      if (d <= Math.max(it.radius, maxDist) && d < bestDist) {
        best = it;
        bestDist = d;
      }
    }
    return best;
  }

  async tryActivate(): Promise<boolean> {
    if (!this.active || this.active.consumed) return false;
    await this.active.onActivate();
    if (this.active.once) this.active.consumed = true;
    return true;
  }

  async tryActivateItem(it: Interactable): Promise<boolean> {
    if (it.consumed) return false;
    this.active = it;
    await it.onActivate();
    if (it.once) it.consumed = true;
    return true;
  }
}
