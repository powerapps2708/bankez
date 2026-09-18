export type Aabb = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  id: string;
  /** Soft blockers (bushes) can be walked through slowly later — for now solid. */
  solid?: boolean;
};

const CELL = 8;

function cellKey(cx: number, cz: number) {
  return `${cx},${cz}`;
}

/**
 * Lightweight kinematic AABB world — no Ammo required (MX570-friendly).
 * Spatial hash keeps sprint collision cheap near dense town walls.
 */
export class CollisionWorld {
  private boxes: Aabb[] = [];
  private grid = new Map<string, Aabb[]>();

  clear() {
    this.boxes = [];
    this.grid.clear();
  }

  addBox(id: string, cx: number, cz: number, halfX: number, halfZ: number, opts?: { minY?: number; maxY?: number }) {
    this.addAabb(id, cx - halfX, cx + halfX, cz - halfZ, cz + halfZ);
    const b = this.boxes[this.boxes.length - 1];
    if (b && opts) {
      b.minY = opts.minY ?? 0;
      b.maxY = opts.maxY ?? 4;
    }
  }

  /** World-space AABB from corners. */
  addAabb(id: string, minX: number, maxX: number, minZ: number, maxZ: number) {
    const box: Aabb = { id, minX, maxX, minZ, maxZ, solid: true, minY: 0, maxY: 4 };
    this.boxes.push(box);
    this.indexBox(box);
  }

  removeById(id: string) {
    this.boxes = this.boxes.filter((b) => b.id !== id);
    this.rebuildGrid();
  }

  removeByPrefix(prefix: string) {
    this.boxes = this.boxes.filter((b) => !b.id.startsWith(prefix));
    this.rebuildGrid();
  }

  private indexBox(b: Aabb) {
    const x0 = Math.floor(b.minX / CELL);
    const x1 = Math.floor(b.maxX / CELL);
    const z0 = Math.floor(b.minZ / CELL);
    const z1 = Math.floor(b.maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = cellKey(cx, cz);
        let list = this.grid.get(k);
        if (!list) {
          list = [];
          this.grid.set(k, list);
        }
        list.push(b);
      }
    }
  }

  private rebuildGrid() {
    this.grid.clear();
    for (const b of this.boxes) this.indexBox(b);
  }

  private query(x: number, z: number, radius: number): Aabb[] {
    const x0 = Math.floor((x - radius) / CELL);
    const x1 = Math.floor((x + radius) / CELL);
    const z0 = Math.floor((z - radius) / CELL);
    const z1 = Math.floor((z + radius) / CELL);
    const out: Aabb[] = [];
    const seen = new Set<Aabb>();
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const list = this.grid.get(cellKey(cx, cz));
        if (!list) continue;
        for (const b of list) {
          if (seen.has(b)) continue;
          seen.add(b);
          out.push(b);
        }
      }
    }
    return out;
  }

  /**
   * Move a circular agent (radius) with axis separation for wall-slide.
   * Substeps on long strides (sprint) so we don't tunnel into walls and jam.
   */
  moveCircle(x: number, z: number, dx: number, dz: number, radius: number): { x: number; z: number } {
    // If already embedded in a collider, free first — otherwise every step fails and the player “dies”
    if (this.hits(x, z, radius)) {
      const freed = this.pushOut(x, z, radius);
      x = freed.x;
      z = freed.z;
    }

    const dist = Math.hypot(dx, dz);
    const maxStep = Math.max(0.12, radius * 0.75);
    const steps = Math.max(1, Math.min(6, Math.ceil(dist / maxStep)));
    const sx = dx / steps;
    const sz = dz / steps;
    let cx = x;
    let cz = z;

    for (let i = 0; i < steps; i++) {
      let nx = cx + sx;
      let nz = cz;
      if (this.hits(nx, nz, radius)) nx = cx;
      nz = cz + sz;
      if (this.hits(nx, nz, radius)) nz = cz;
      if (this.hits(nx, nz, radius)) {
        const push = this.pushOut(nx, nz, radius);
        nx = push.x;
        nz = push.z;
      }
      cx = nx;
      cz = nz;
    }

    if (this.hits(cx, cz, radius)) {
      const push = this.pushOut(cx, cz, radius);
      cx = push.x;
      cz = push.z;
    }
    return { x: cx, z: cz };
  }

  /** Force player out of overlapping solids (call when movement looks jammed). */
  unstick(x: number, z: number, radius: number): { x: number; z: number } {
    let px = x;
    let pz = z;
    if (this.hits(px, pz, radius)) {
      const p = this.pushOut(px, pz, radius);
      px = p.x;
      pz = p.z;
    }
    if (!this.hits(px, pz, radius)) return { x: px, z: pz };

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ];
    // Steps large enough to escape oversized AABBs if any remain
    for (const step of [0.4, 0.9, 1.6, 2.5, 4, 6, 9]) {
      for (const [dx, dz] of dirs) {
        const tx = x + dx * step;
        const tz = z + dz * step;
        if (!this.hits(tx, tz, radius)) return { x: tx, z: tz };
        const p = this.pushOut(tx, tz, radius);
        if (!this.hits(p.x, p.z, radius)) return { x: p.x, z: p.z };
      }
    }

    // Eject past every face of every nearby solid — only accept free poses
    const nearby = this.query(x, z, radius + 8);
    for (const b of nearby) {
      if (b.solid === false) continue;
      const candidates = [
        { x: b.minX - radius - 0.15, z },
        { x: b.maxX + radius + 0.15, z },
        { x, z: b.minZ - radius - 0.15 },
        { x, z: b.maxZ + radius + 0.15 },
        { x: b.minX - radius - 0.15, z: b.minZ - radius - 0.15 },
        { x: b.maxX + radius + 0.15, z: b.maxZ + radius + 0.15 },
      ];
      for (const c of candidates) {
        if (!this.hits(c.x, c.z, radius)) return c;
        const p = this.pushOut(c.x, c.z, radius);
        if (!this.hits(p.x, p.z, radius)) return p;
      }
    }
    return { x: px, z: pz };
  }

  /** Nudge a point just outside overlapping boxes (multi-pass for corners). */
  private pushOut(x: number, z: number, radius: number): { x: number; z: number } {
    let px = x;
    let pz = z;
    for (let iter = 0; iter < 4; iter++) {
      let moved = false;
      const nearby = this.query(px, pz, radius + 0.5);
      for (const b of nearby) {
        if (b.solid === false) continue;
        const cx = clamp(px, b.minX, b.maxX);
        const cz = clamp(pz, b.minZ, b.maxZ);
        let ddx = px - cx;
        let ddz = pz - cz;
        const dist = Math.hypot(ddx, ddz);
        if (dist < radius && dist > 1e-5) {
          const need = radius - dist + 0.03;
          px += (ddx / dist) * need;
          pz += (ddz / dist) * need;
          moved = true;
        } else if (dist <= 1e-5) {
          const left = px - b.minX;
          const right = b.maxX - px;
          const up = pz - b.minZ;
          const down = b.maxZ - pz;
          const m = Math.min(left, right, up, down);
          if (m === left) px = b.minX - radius - 0.03;
          else if (m === right) px = b.maxX + radius + 0.03;
          else if (m === up) pz = b.minZ - radius - 0.03;
          else pz = b.maxZ + radius + 0.03;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return { x: px, z: pz };
  }

  /** Debug: how many solid boxes are registered. */
  get count() {
    return this.boxes.length;
  }

  hits(x: number, z: number, radius: number): boolean {
    const nearby = this.query(x, z, radius);
    for (const b of nearby) {
      if (b.solid === false) continue;
      const cx = clamp(x, b.minX, b.maxX);
      const cz = clamp(z, b.minZ, b.maxZ);
      const ddx = x - cx;
      const ddz = z - cz;
      if (ddx * ddx + ddz * ddz < radius * radius) return true;
    }
    return false;
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
