/** Walkable height — pads, ramps, and optional heightmap terrain. */

export type HeightPad = {
  id: string;
  x: number;
  z: number;
  hx: number;
  hz: number;
  y: number;
};

export type HeightRamp = {
  id: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y0: number;
  y1: number;
  halfWidth: number;
};

export type TerrainSampler = (x: number, z: number) => number;

export class HeightField {
  private pads: HeightPad[] = [];
  private ramps: HeightRamp[] = [];
  private terrain: TerrainSampler | null = null;

  setTerrainSampler(fn: TerrainSampler | null) {
    this.terrain = fn;
  }

  addPad(pad: HeightPad) {
    this.pads.push(pad);
  }

  addRamp(ramp: HeightRamp) {
    this.ramps.push(ramp);
  }

  removeById(id: string) {
    this.pads = this.pads.filter((p) => p.id !== id);
    this.ramps = this.ramps.filter((r) => r.id !== id);
  }

  sample(x: number, z: number): number {
    let bestY = -Infinity;

    if (this.terrain) {
      const ty = this.terrain(x, z);
      if (ty > bestY) bestY = ty;
    }

    for (const p of this.pads) {
      if (x >= p.x - p.hx && x <= p.x + p.hx && z >= p.z - p.hz && z <= p.z + p.hz) {
        if (p.y > bestY) bestY = p.y;
      }
    }

    for (const r of this.ramps) {
      const y = sampleRamp(r, x, z);
      if (y !== null && y > bestY) bestY = y;
    }

    return bestY === -Infinity ? 0 : bestY;
  }
}

function sampleRamp(r: HeightRamp, x: number, z: number): number | null {
  const dx = r.x1 - r.x0;
  const dz = r.z1 - r.z0;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return null;
  let t = ((x - r.x0) * dx + (z - r.z0) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = r.x0 + dx * t;
  const pz = r.z0 + dz * t;
  const dist = Math.hypot(x - px, z - pz);
  if (dist > r.halfWidth) return null;
  return r.y0 + (r.y1 - r.y0) * t;
}
