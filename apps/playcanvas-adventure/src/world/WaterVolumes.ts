/** Walkable water regions — player can enter and get wet. */
export type WaterVolume = {
  id: string;
  /** Center XZ */
  x: number;
  z: number;
  /** Half-extents */
  hx: number;
  hz: number;
  /** Foot depth below ground (positive = sink). */
  depth: number;
  /** 0..1 speed multiplier while inside. */
  drag: number;
};

export class WaterVolumes {
  readonly volumes: WaterVolume[] = [];

  add(v: WaterVolume) {
    this.volumes.push(v);
  }

  remove(id: string) {
    const i = this.volumes.findIndex((v) => v.id === id);
    if (i >= 0) this.volumes.splice(i, 1);
  }

  /** Returns deepest containing volume, or null. */
  sample(x: number, z: number): WaterVolume | null {
    let best: WaterVolume | null = null;
    for (const v of this.volumes) {
      if (Math.abs(x - v.x) <= v.hx && Math.abs(z - v.z) <= v.hz) {
        if (!best || v.depth > best.depth) best = v;
      }
    }
    return best;
  }
}
