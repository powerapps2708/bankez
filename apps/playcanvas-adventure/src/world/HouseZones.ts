import type { Entity } from 'playcanvas';

export type HouseZone = {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Ceiling height — camera stays below this indoors. */
  ceilingY: number;
  /** Roof / dormer / chimney group — hidden while player is inside. */
  exterior: Entity;
};

/**
 * Tracks enterable house volumes. Hides exterior roof shells while indoors
 * so the third-person camera doesn't show the house top mixed with the view.
 */
export class HouseZones {
  readonly zones: HouseZone[] = [];
  private activeId: string | null = null;

  add(zone: HouseZone) {
    this.zones.push(zone);
  }

  /** Returns the zone containing the player, or null. */
  update(px: number, pz: number): HouseZone | null {
    // Hysteresis: stay "inside" a bit past the door so sprint exits don't thrash camera/FOV.
    const enterPad = 0;
    const exitPad = 0.85;
    let inside: HouseZone | null = null;

    if (this.activeId) {
      const cur = this.zones.find((z) => z.id === this.activeId);
      if (
        cur &&
        px >= cur.minX - exitPad &&
        px <= cur.maxX + exitPad &&
        pz >= cur.minZ - exitPad &&
        pz <= cur.maxZ + exitPad
      ) {
        inside = cur;
      }
    }

    if (!inside) {
      for (const z of this.zones) {
        if (
          px >= z.minX + enterPad &&
          px <= z.maxX - enterPad &&
          pz >= z.minZ + enterPad &&
          pz <= z.maxZ - enterPad
        ) {
          inside = z;
          break;
        }
      }
    }

    const nextId = inside?.id ?? null;
    if (nextId !== this.activeId) {
      for (const z of this.zones) {
        z.exterior.enabled = z.id !== nextId;
      }
      this.activeId = nextId;
    }
    return inside;
  }

  get active() {
    return this.zones.find((z) => z.id === this.activeId) ?? null;
  }
}
