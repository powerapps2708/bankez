/**
 * Full-island walkable heightmap — rolling countryside + southern mountain range.
 * Owns the visual mesh and HeightField terrain sampler (single source of truth).
 */
import {
  Asset,
  Color,
  Entity,
  Mesh,
  MeshInstance,
  StandardMaterial,
  type Application,
  type Texture,
} from 'playcanvas';
import type { HeightField } from './HeightField';

export const COUNTRY_MIN_X = -200;
export const COUNTRY_MAX_X = 200;
export const COUNTRY_MIN_Z = -330;
export const COUNTRY_MAX_Z = 100;
export const COUNTRY_SIZE_X = COUNTRY_MAX_X - COUNTRY_MIN_X;
export const COUNTRY_SIZE_Z = COUNTRY_MAX_Z - COUNTRY_MIN_Z;

const touchLite =
  typeof document !== 'undefined' &&
  (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'));

const SEGS_X = touchLite ? 48 : 96;
const SEGS_Z = touchLite ? 56 : 96;

export type TrailPt = { x: number; z: number; y: number };

export class CountrysideTerrain {
  private data: Float32Array | null = null;
  private meshEntity: Entity | null = null;
  private pathMarks: Array<{ x: number; z: number; half: number }> = [];

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly heights: HeightField,
  ) {}

  get segsX() {
    return SEGS_X;
  }

  get segsZ() {
    return SEGS_Z;
  }

  /** Build height data (no mesh yet — carve roads/trails first). */
  prepare() {
    this.data = new Float32Array((SEGS_X + 1) * (SEGS_Z + 1));
    for (let iz = 0; iz <= SEGS_Z; iz++) {
      for (let ix = 0; ix <= SEGS_X; ix++) {
        const x = COUNTRY_MIN_X + (ix / SEGS_X) * COUNTRY_SIZE_X;
        const z = COUNTRY_MAX_Z - (iz / SEGS_Z) * COUNTRY_SIZE_Z;
        this.data[iz * (SEGS_X + 1) + ix] = this.shapeHeight(x, z);
      }
    }
  }

  /** Finish: mesh + register HeightField sampler. Call after all carves. */
  async commit() {
    if (!this.data) this.prepare();
    await this.buildTerrainMesh(this.data!);
    this.heights.setTerrainSampler((x, z) => this.sample(x, z));
  }

  sample(x: number, z: number): number {
    if (!this.data) return 0;
    if (x < COUNTRY_MIN_X || x > COUNTRY_MAX_X || z > COUNTRY_MAX_Z || z < COUNTRY_MIN_Z) {
      return 0;
    }
    return this.sampleFrom(this.data, SEGS_X, SEGS_Z, x, z);
  }

  /**
   * Designed countryside + mountain (same summit language as MountainTrail).
   * z: north coast (+100) → village (~0..40) → river (−12) → foothills (−42) → summit (−250).
   */
  shapeHeight(x: number, z: number): number {
    const nx = (x - COUNTRY_MIN_X) / COUNTRY_SIZE_X;
    const nzFromNorth = (COUNTRY_MAX_Z - z) / COUNTRY_SIZE_Z; // 0 north → 1 south

    // ── Mountain region (south of foothills) ───────────────────────
    const foothillZ = -42;
    let mountain = 0;
    if (z <= foothillZ) {
      const mMinZ = COUNTRY_MIN_Z;
      const mMaxZ = foothillZ;
      const mSizeZ = mMaxZ - mMinZ;
      const mnz = (mMaxZ - z) / mSizeZ; // 0 foothills → 1 deep south
      const mnx = (x - COUNTRY_MIN_X) / COUNTRY_SIZE_X;

      mountain += smooth(mnz, 0.0, 0.22) * 3.5;
      mountain += smooth(mnz, 0.12, 0.48) * 10;
      mountain += smooth(mnz, 0.35, 0.75) * 14;
      mountain += ridge(x, z, -32, -252, 46, 95, 72);
      mountain += ridge(x, z, 78, -205, 28, 68, 58);
      mountain += ridge(x, z, -110, -165, 18, 55, 48);
      mountain += ridge(x, z, 40, -95, 8, 55, 40);
      mountain -= ridge(x, z, 22, -230, 14, 38, 70);
      mountain -= ridge(x, z, 48, -175, 7, 22, 45) * smooth(mnz, 0.35, 0.7);
      const d =
        Math.sin(x * 0.045) * Math.cos(z * 0.038) * 1.8 + Math.sin(x * 0.11 + z * 0.07) * 0.9;
      mountain += d * smooth(mnz, 0.15, 0.85);
      mountain *= smooth(mnz, 0.0, 0.2);
      const edgeX = smooth(mnx, 0.02, 0.12) * (1 - smooth(mnx, 0.88, 0.98));
      mountain *= 0.2 + 0.8 * edgeX;
      mountain = Math.max(0, mountain);
    }

    // ── Countryside rolling land (north of deep mountain) ───────────
    let h = 0;

    // Home meadow shelf — gentle, walkable around cottage (−10, 18)
    h += ridge(x, z, -8, 20, 0.55, 28, 22) * 0.85;
    // Village plateau east
    h += ridge(x, z, 22, 4, 0.85, 32, 26);
    h += ridge(x, z, 40, -4, 0.45, 18, 16);
    // Farm rolls west
    h += ridge(x, z, -42, 12, 1.1, 26, 22);
    h += ridge(x, z, -55, 4, 0.7, 20, 18);
    h += ridge(x, z, -30, 22, 0.5, 16, 14);
    // Forested hills SW toward foothills
    h += ridge(x, z, -35, -28, 2.2, 36, 30);
    h += ridge(x, z, -18, -38, 1.6, 28, 24);
    h += ridge(x, z, 10, -48, 1.2, 30, 22);
    // East park rise
    h += ridge(x, z, 56, -18, 0.65, 22, 18);
    // North avenue gentle undulation
    h += ridge(x, z, 0, 48, 0.4, 40, 18);
    h += ridge(x, z, 18, 55, 0.35, 24, 16);

    // Soft noise detail (meadows)
    const detail =
      Math.sin(x * 0.07) * Math.cos(z * 0.055) * 0.55 +
      Math.sin(x * 0.15 + z * 0.09) * 0.28;
    h += detail * smooth01(1 - Math.max(0, (foothillZ - z) / 80));

    // River valley cut (east–west around z = -12)
    const riverDist = Math.abs(z + 12);
    const riverCut = Math.exp(-(riverDist * riverDist) / (9 * 9)) * 1.35;
    h -= riverCut;
    // Keep ford walkable — don't dig a trench under the bridge
    if (Math.abs(x - 2) < 16 && riverDist < 8) {
      h = Math.max(h, -0.05);
    }

    // Coast falloff toward north water
    const coast = smooth(z, 72, 98);
    h *= 1 - coast * 0.92;
    h -= coast * 0.8;

    // Blend into mountain: countryside fades as mountain rises
    if (z <= foothillZ + 25) {
      const blend = smooth(foothillZ + 25 - z, 0, 40);
      h = h * (1 - blend * 0.85);
    }

    h = Math.max(-0.4, h);
    return Math.max(h, mountain);
  }

  /** Stamp a polyline corridor (roads / mountain trail) onto the heightmap. */
  carveCorridor(pts: TrailPt[], halfWidth: number) {
    if (!this.data || pts.length < 2) return;
    const data = this.data;
    const segsX = SEGS_X;
    const segsZ = SEGS_Z;
    const cellX = COUNTRY_SIZE_X / segsX;
    const cellZ = COUNTRY_SIZE_Z / segsZ;
    const radCells = Math.ceil((halfWidth * 1.4) / Math.min(cellX, cellZ)) + 1;

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const samples = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / Math.min(cellX, cellZ)));
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const px = a.x + (b.x - a.x) * t;
        const pz = a.z + (b.z - a.z) * t;
        const py = a.y + (b.y - a.y) * t;
        this.pathMarks.push({ x: px, z: pz, half: halfWidth });
        const ix0 = Math.round(((px - COUNTRY_MIN_X) / COUNTRY_SIZE_X) * segsX);
        const iz0 = Math.round(((COUNTRY_MAX_Z - pz) / COUNTRY_SIZE_Z) * segsZ);
        for (let dz = -radCells; dz <= radCells; dz++) {
          for (let dx = -radCells; dx <= radCells; dx++) {
            const ix = ix0 + dx;
            const iz = iz0 + dz;
            if (ix < 0 || iz < 0 || ix > segsX || iz > segsZ) continue;
            const x = COUNTRY_MIN_X + (ix / segsX) * COUNTRY_SIZE_X;
            const z = COUNTRY_MAX_Z - (iz / segsZ) * COUNTRY_SIZE_Z;
            const dist = Math.hypot(x - px, z - pz);
            if (dist > halfWidth * 1.35) continue;
            const w = 1 - dist / (halfWidth * 1.35);
            const blend = w * w * (3 - 2 * w);
            const idx = iz * (segsX + 1) + ix;
            data[idx] = data[idx]! * (1 - blend) + py * blend;
          }
        }
      }
    }
  }

  flattenDisk(cx: number, cz: number, radius: number) {
    if (!this.data) return;
    const data = this.data;
    let sum = 0;
    let n = 0;
    for (let iz = 0; iz <= SEGS_Z; iz++) {
      for (let ix = 0; ix <= SEGS_X; ix++) {
        const x = COUNTRY_MIN_X + (ix / SEGS_X) * COUNTRY_SIZE_X;
        const z = COUNTRY_MAX_Z - (iz / SEGS_Z) * COUNTRY_SIZE_Z;
        if (Math.hypot(x - cx, z - cz) < radius) {
          sum += data[iz * (SEGS_X + 1) + ix]!;
          n++;
        }
      }
    }
    const avg = n > 0 ? sum / n : this.sample(cx, cz);
    for (let iz = 0; iz <= SEGS_Z; iz++) {
      for (let ix = 0; ix <= SEGS_X; ix++) {
        const x = COUNTRY_MIN_X + (ix / SEGS_X) * COUNTRY_SIZE_X;
        const z = COUNTRY_MAX_Z - (iz / SEGS_Z) * COUNTRY_SIZE_Z;
        const d = Math.hypot(x - cx, z - cz);
        if (d > radius * 1.4) continue;
        const w = 1 - d / (radius * 1.4);
        const blend = w * w;
        const idx = iz * (SEGS_X + 1) + ix;
        data[idx] = data[idx]! * (1 - blend) + avg * blend;
      }
    }
  }

  /** Flatten a building pad so cottages sit level. */
  flattenPad(cx: number, cz: number, hx: number, hz: number, y?: number) {
    if (!this.data) return;
    const target = y ?? this.sample(cx, cz);
    for (let iz = 0; iz <= SEGS_Z; iz++) {
      for (let ix = 0; ix <= SEGS_X; ix++) {
        const x = COUNTRY_MIN_X + (ix / SEGS_X) * COUNTRY_SIZE_X;
        const z = COUNTRY_MAX_Z - (iz / SEGS_Z) * COUNTRY_SIZE_Z;
        if (Math.abs(x - cx) > hx || Math.abs(z - cz) > hz) continue;
        const edge = Math.max(Math.abs(x - cx) / hx, Math.abs(z - cz) / hz);
        const blend = edge > 0.75 ? (1 - edge) / 0.25 : 1;
        if (blend <= 0) continue;
        const idx = iz * (SEGS_X + 1) + ix;
        const b = blend * blend;
        this.data[idx] = this.data[idx]! * (1 - b) + target * b;
      }
    }
  }

  private sampleFrom(data: Float32Array, segsX: number, segsZ: number, x: number, z: number): number {
    const fx = ((x - COUNTRY_MIN_X) / COUNTRY_SIZE_X) * segsX;
    const fz = ((COUNTRY_MAX_Z - z) / COUNTRY_SIZE_Z) * segsZ;
    const x0 = Math.floor(fx);
    const z0 = Math.floor(fz);
    const x1 = Math.min(segsX, x0 + 1);
    const z1 = Math.min(segsZ, z0 + 1);
    const tx = fx - x0;
    const tz = fz - z0;
    const i = (zz: number, xx: number) => data[zz * (segsX + 1) + xx]!;
    const h00 = i(clampi(z0, 0, segsZ), clampi(x0, 0, segsX));
    const h10 = i(clampi(z0, 0, segsZ), clampi(x1, 0, segsX));
    const h01 = i(clampi(z1, 0, segsZ), clampi(x0, 0, segsX));
    const h11 = i(clampi(z1, 0, segsZ), clampi(x1, 0, segsX));
    const a = h00 + (h10 - h00) * tx;
    const b = h01 + (h11 - h01) * tx;
    return a + (b - a) * tz;
  }

  private async buildTerrainMesh(data: Float32Array) {
    if (this.meshEntity) {
      this.meshEntity.destroy();
      this.meshEntity = null;
    }

    const segsX = SEGS_X;
    const segsZ = SEGS_Z;
    const device = this.app.graphicsDevice;
    const cols = segsX + 1;
    const rows = segsZ + 1;
    const vertCount = cols * rows;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 4);

    const uvScale = 28;
    for (let iz = 0; iz < rows; iz++) {
      for (let ix = 0; ix < cols; ix++) {
        const vi = iz * cols + ix;
        const x = COUNTRY_MIN_X + (ix / segsX) * COUNTRY_SIZE_X;
        const z = COUNTRY_MAX_Z - (iz / segsZ) * COUNTRY_SIZE_Z;
        const y = data[vi]!;
        positions[vi * 3] = x;
        positions[vi * 3 + 1] = y;
        positions[vi * 3 + 2] = z;
        uvs[vi * 2] = (ix / segsX) * uvScale;
        uvs[vi * 2 + 1] = (iz / segsZ) * uvScale;

        // Mild tint over grass texture: paths brown, high rock pale, meadows green
        let r = 0.78;
        let g = 0.86;
        let b = 0.72;
        const t = Math.min(1, Math.max(0, y / 48));
        if (t > 0.45) {
          const k = (t - 0.45) / 0.55;
          r = 0.78 + k * 0.12;
          g = 0.86 - k * 0.2;
          b = 0.72 - k * 0.1;
        }
        const nearPath = nearestPath(this.pathMarks, x, z);
        if (nearPath && nearPath.dist < nearPath.half) {
          const w = 1 - nearPath.dist / nearPath.half;
          r = r * (1 - w * 0.45) + 0.55 * w;
          g = g * (1 - w * 0.45) + 0.44 * w;
          b = b * (1 - w * 0.45) + 0.3 * w;
        }
        if (Math.abs(z + 12) < 7 && y < 0.5) {
          r = r * 0.85 + 0.28 * 0.15;
          g = g * 0.85 + 0.38 * 0.15;
          b = b * 0.85 + 0.32 * 0.15;
        }
        colors[vi * 4] = r;
        colors[vi * 4 + 1] = g;
        colors[vi * 4 + 2] = b;
        colors[vi * 4 + 3] = 1;
      }
    }

    for (let iz = 0; iz < rows; iz++) {
      for (let ix = 0; ix < cols; ix++) {
        const vi = iz * cols + ix;
        const iL = iz * cols + Math.max(0, ix - 1);
        const iR = iz * cols + Math.min(cols - 1, ix + 1);
        const iD = Math.max(0, iz - 1) * cols + ix;
        const iU = Math.min(rows - 1, iz + 1) * cols + ix;
        const ax = positions[iR * 3]! - positions[iL * 3]!;
        const ay = positions[iR * 3 + 1]! - positions[iL * 3 + 1]!;
        const az = positions[iR * 3 + 2]! - positions[iL * 3 + 2]!;
        const bx = positions[iU * 3]! - positions[iD * 3]!;
        const by = positions[iU * 3 + 1]! - positions[iD * 3 + 1]!;
        const bz = positions[iU * 3 + 2]! - positions[iD * 3 + 2]!;
        let nx = ay * bz - az * by;
        let ny = az * bx - ax * bz;
        let nz = ax * by - ay * bx;
        const len = Math.hypot(nx, ny, nz) || 1;
        normals[vi * 3] = nx / len;
        normals[vi * 3 + 1] = ny / len;
        normals[vi * 3 + 2] = nz / len;
      }
    }

    const indices = new Uint32Array(segsX * segsZ * 6);
    let ii = 0;
    for (let iz = 0; iz < segsZ; iz++) {
      for (let ix = 0; ix < segsX; ix++) {
        const a = iz * cols + ix;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        indices[ii++] = a;
        indices[ii++] = c;
        indices[ii++] = b;
        indices[ii++] = b;
        indices[ii++] = c;
        indices[ii++] = d;
      }
    }

    const mesh = new Mesh(device);
    mesh.setPositions(positions);
    mesh.setNormals(normals);
    mesh.setUvs(0, uvs);
    mesh.setColors(colors);
    mesh.setIndices(indices);
    mesh.update();

    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.78, 0.86, 0.72);
    mat.diffuseVertexColor = true;
    mat.specular = new Color(0.05, 0.06, 0.05);
    mat.shininess = 12;
    try {
      const tex = await loadTerrainTexture(this.app, 'assets/bellwater/nature/GroundGrass.png');
      mat.diffuseMap = tex;
      // Tile across the island so grass reads as a surface, not one stretched stamp
      mat.diffuseMapTiling.set(42, 48);
      mat.diffuse = new Color(0.85, 0.9, 0.78);
    } catch {
      /* solid + vertex tint still readable */
    }
    mat.update();

    const mi = new MeshInstance(mesh, mat);
    mi.castShadow = false;
    mi.receiveShadow = true;

    const ent = new Entity('CountrysideTerrain');
    ent.addComponent('render', { meshInstances: [mi] });
    this.root.addChild(ent);
    this.meshEntity = ent;
  }
}

function loadTerrainTexture(app: Application, url: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    const asset = new Asset(url, 'texture', { url });
    asset.once('load', () => resolve(asset.resource as Texture));
    asset.once('error', (err: unknown) => reject(err));
    app.assets.add(asset);
    app.assets.load(asset);
  });
}

function ridge(
  x: number,
  z: number,
  cx: number,
  cz: number,
  peak: number,
  rx: number,
  rz: number,
): number {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  const d2 = dx * dx + dz * dz;
  if (d2 > 1) return 0;
  return peak * (1 - d2) * (1 - d2);
}

function smooth(t: number, a: number, b: number): number {
  if (t <= a) return 0;
  if (t >= b) return 1;
  const x = (t - a) / (b - a);
  return x * x * (3 - 2 * x);
}

function smooth01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function clampi(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function nearestPath(
  marks: Array<{ x: number; z: number; half: number }>,
  x: number,
  z: number,
): { dist: number; half: number } | null {
  let best: { dist: number; half: number } | null = null;
  // Sparse check — every Nth mark is enough for vertex color
  const step = Math.max(1, Math.floor(marks.length / 400));
  for (let i = 0; i < marks.length; i += step) {
    const m = marks[i]!;
    const d = Math.hypot(x - m.x, z - m.z);
    if (!best || d < best.dist) best = { dist: d, half: m.half };
  }
  return best;
}

/** Densify a 2D polyline into TrailPts with y from a height sampler. */
export function polylineToTrail(
  ctrl: Array<[number, number]>,
  sampleY: (x: number, z: number) => number,
  step = 4.5,
): TrailPt[] {
  const densified: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const [x0, z0] = ctrl[i]!;
    const [x1, z1] = ctrl[i + 1]!;
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(dist / step));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      densified.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t });
    }
  }
  const last = ctrl[ctrl.length - 1]!;
  densified.push({ x: last[0], z: last[1] });

  return densified.map((p) => ({
    x: p.x,
    z: p.z,
    y: sampleY(p.x, p.z) + 0.04,
  }));
}
