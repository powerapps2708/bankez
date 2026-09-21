import {
  Color,
  Entity,
  Mesh,
  MeshInstance,
  StandardMaterial,
  BLEND_NORMAL,
  type Application,
} from 'playcanvas';
import type { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import type { InteractSystem } from '../interact/InteractSystem';
import type { IslandProgress } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { N, P } from '../world/AssetLibrary';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { CountrysideTerrain } from './CountrysideTerrain';
import type { HeightField } from './HeightField';
import { whisper } from './Whisper';

type TrailPt = { x: number; z: number; y: number };

/** Terrain domain — south of village/forest. */
const MIN_X = -210;
const MAX_X = 210;
const MIN_Z = -330; // far south (high mountain)
const MAX_Z = -42; // foothills meet countryside
const SIZE_X = MAX_X - MIN_X;
const SIZE_Z = MAX_Z - MIN_Z; // positive? MAX_Z > MIN_Z? -42 > -330 yes. SIZE_Z = 288

const VIS_SEGS_X =
  typeof document !== 'undefined' &&
  (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'))
    ? 24
    : 48;
const VIS_SEGS_Z =
  typeof document !== 'undefined' &&
  (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'))
    ? 20
    : 40;
const COL_SEGS_X = VIS_SEGS_X;
const COL_SEGS_Z = VIS_SEGS_Z;

const PATH_HALF = 3.6;
const SUMMIT_FLAT = 9;

/**
 * Heightmap-based mountain — real walkable terrain (not rock props).
 * Public API matches the old MountainTrail for wiring.
 */
export class MountainTrail {
  private distant: Entity | null = null;
  private revealing = false;
  private revealT = 0;
  private camera: ThirdPersonCamera | null = null;
  private t = 0;
  private summitPos = { x: -28, z: -248, y: 0 };
  private summitY = 0;
  private heightsCol: Float32Array | null = null;
  private trail: TrailPt[] = [];
  private fallsMat: StandardMaterial | null = null;
  private mist: Entity[] = [];
  /** When set, mountain shares the island heightmap (no separate mesh / sampler). */
  private countryside: CountrysideTerrain | null = null;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly lib: AssetLibrary,
    private readonly collisions: CollisionWorld,
    private readonly heights: HeightField,
    private readonly interacts: InteractSystem,
    private readonly progress: IslandProgress,
  ) {
  }

  setCamera(camera: ThirdPersonCamera) {
    this.camera = camera;
  }

  get isRevealing() {
    return this.revealing;
  }

  getClimbHeight(x: number, z: number) {
    return this.sampleTerrain(x, z);
  }

  /**
   * @param countryside When provided, trail is carved into the island heightmap
   * and no separate mountain mesh is created (Phase 1 single-sampler world).
   */
  async build(countryside?: CountrysideTerrain) {
    this.countryside = countryside ?? null;
    this.trail = this.buildSwitchbackTrail();

    if (countryside) {
      // Carve into shared countryside map, then sample carved Y (single sampler)
      countryside.carveCorridor(
        this.trail.map((p) => ({
          x: p.x,
          z: p.z,
          y: countryside.shapeHeight(p.x, p.z) + 0.05,
        })),
        PATH_HALF,
      );
      countryside.flattenDisk(this.summitPos.x, this.summitPos.z, SUMMIT_FLAT);
      for (const p of this.trail) {
        p.y = countryside.sample(p.x, p.z) + 0.05;
      }
      this.summitY = countryside.sample(this.summitPos.x, this.summitPos.z);
      this.summitPos.y = this.summitY;
    } else {
      // Legacy standalone mountain mesh (tests / fallback)
      this.heightsCol = this.buildHeightmap(COL_SEGS_X, COL_SEGS_Z);
      this.carveTrailFast(this.heightsCol, COL_SEGS_X, COL_SEGS_Z);
      this.flattenSummit(this.heightsCol, COL_SEGS_X, COL_SEGS_Z);
      this.summitY = this.sampleFrom(
        this.heightsCol,
        COL_SEGS_X,
        COL_SEGS_Z,
        this.summitPos.x,
        this.summitPos.z,
      );
      this.summitPos.y = this.summitY;
      this.heights.setTerrainSampler((x, z) => this.sampleTerrain(x, z));
      this.buildTerrainMesh(this.heightsCol, COL_SEGS_X, COL_SEGS_Z);
    }

    this.registerInteracts();

    const lite =
      typeof document !== 'undefined' &&
      (document.body.classList.contains('touch-play') ||
        document.body.classList.contains('embedded'));
    if (lite) void this.dressMountainLite();
    else void this.dressMountainDeferred();
  }

  update(dt: number) {
    this.t += dt;
    // Intentionally no per-frame material.update / mist moves (caused freezes)
    if (!this.revealing) return;
    this.revealT += dt;
    if (this.camera) {
      const k = Math.min(1, this.revealT / 4.5);
      this.camera.distance = 10 + k * 18;
      this.camera.height = 3 + k * 6;
      this.camera.pitch = 8 + k * 10;
    }
    if (this.revealT > 1.2 && !this.distant) this.spawnDistantIsland();
    if (this.revealT > 6.5) {
      this.revealing = false;
      if (this.camera) {
        this.camera.distance = 9.4;
        this.camera.height = 2.15;
        this.camera.pitch = 12;
      }
    }
  }

  // ─── Heightmap shaping ───────────────────────────────────────────

  private buildHeightmap(segsX: number, segsZ: number): Float32Array {
    const data = new Float32Array((segsX + 1) * (segsZ + 1));
    for (let iz = 0; iz <= segsZ; iz++) {
      for (let ix = 0; ix <= segsX; ix++) {
        const x = MIN_X + (ix / segsX) * SIZE_X;
        const z = MAX_Z - (iz / segsZ) * SIZE_Z; // iz=0 → foothills (north), iz=max → deep south
        data[iz * (segsX + 1) + ix] = this.shapeHeight(x, z);
      }
    }
    return data;
  }

  /** Designed landscape — ridges, valleys, shoulders (not raw noise). */
  private shapeHeight(x: number, z: number): number {
    const nz = (MAX_Z - z) / SIZE_Z; // 0 foothills → 1 deep south
    const nx = (x - MIN_X) / SIZE_X;

    if (nz <= 0) return 0;

    // Broad rising base (gentle foothills → highland)
    let h = 0;
    h += smooth(nz, 0.0, 0.22) * 3.5;
    h += smooth(nz, 0.12, 0.48) * 10;
    h += smooth(nz, 0.35, 0.75) * 14;

    // Main summit — offset west of center, not dead-center
    h += ridge(x, z, -32, -252, 46, 95, 72);
    // Secondary peak (east ridge)
    h += ridge(x, z, 78, -205, 28, 68, 58);
    // West shoulder / foothill ridge
    h += ridge(x, z, -110, -165, 18, 55, 48);
    // North-east rolling hill
    h += ridge(x, z, 40, -95, 8, 55, 40);

    // Valley between main & secondary ridges
    h -= ridge(x, z, 22, -230, 14, 38, 70);
    // Soft ravine for waterfall line
    h -= ridge(x, z, 48, -175, 7, 22, 45) * smooth(nz, 0.35, 0.7);

    // Local detail (gentle)
    const d =
      Math.sin(x * 0.045) * Math.cos(z * 0.038) * 1.8 +
      Math.sin(x * 0.11 + z * 0.07) * 0.9;
    h += d * smooth(nz, 0.15, 0.85);

    // Soft foothill ramp — zero at village edge, full inland
    h *= smooth(nz, 0.0, 0.2);

    // Soft falloff at east/west borders so mountain sits in the island
    const edgeX = smooth(nx, 0.02, 0.12) * (1 - smooth(nx, 0.88, 0.98));
    h *= 0.2 + 0.8 * edgeX;

    return Math.max(0, h);
  }

  private buildSwitchbackTrail(): TrailPt[] {
    // Long switchback from foothills → summit (comfortable slope)
    const ctrl: Array<[number, number]> = [
      [2, -48], // trailhead / foothills
      [22, -58],
      [40, -70],
      [28, -85],
      [8, -98],
      [-18, -108],
      [-40, -120],
      [-22, -132],
      [5, -142],
      [30, -152],
      [52, -162], // waterfall approach (east)
      [42, -175],
      [20, -186],
      [-5, -196],
      [-28, -206],
      [-48, -216], // cave approach (west)
      [-62, -228],
      [-48, -238],
      [-32, -246],
      [-28, -252], // summit
    ];

    const densified: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      const [x0, z0] = ctrl[i];
      const [x1, z1] = ctrl[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(3, Math.ceil(dist / 5.5));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        densified.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t });
      }
    }
    densified.push({ x: ctrl[ctrl.length - 1][0], z: ctrl[ctrl.length - 1][1] });

    // Assign walkable elevations along path (gradual climb)
    const pts: TrailPt[] = [];
    let y = 0.4;
    for (let i = 0; i < densified.length; i++) {
      const p = densified[i];
      const natural = this.shapeHeight(p.x, p.z);
      // Path height tracks terrain but never steeper than ~0.18 rise per meter of path
      if (i > 0) {
        const prev = densified[i - 1];
        const step = Math.hypot(p.x - prev.x, p.z - prev.z);
        const target = Math.max(y, Math.min(natural, y + step * 0.18));
        // Also never drop below previous much
        y = Math.max(y - step * 0.02, target);
      } else {
        y = Math.max(0.3, Math.min(natural, 1.2));
      }
      // Prefer sitting slightly into the hillside
      y = Math.min(y, natural + 0.15);
      y = Math.max(y, natural * 0.55);
      pts.push({ x: p.x, z: p.z, y });
    }

    // Final stretch: gently reach near summit natural height
    const last = pts[pts.length - 1];
    const summitH = this.shapeHeight(this.summitPos.x, this.summitPos.z);
    last.y = Math.min(summitH, last.y + 2);
    this.summitY = last.y;
    return pts;
  }

  /** Stamp trail corridor onto nearby cells only — O(trail × corridor) not O(verts × trail). */
  private carveTrailFast(data: Float32Array, segsX: number, segsZ: number) {
    if (this.trail.length < 2) return;
    const cellX = SIZE_X / segsX;
    const cellZ = SIZE_Z / segsZ;
    const radCells = Math.ceil((PATH_HALF * 1.4) / Math.min(cellX, cellZ)) + 1;

    for (let i = 0; i < this.trail.length - 1; i++) {
      const a = this.trail[i];
      const b = this.trail[i + 1];
      const samples = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / Math.min(cellX, cellZ)));
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const px = a.x + (b.x - a.x) * t;
        const pz = a.z + (b.z - a.z) * t;
        const py = a.y + (b.y - a.y) * t;
        const ix0 = Math.round(((px - MIN_X) / SIZE_X) * segsX);
        const iz0 = Math.round(((MAX_Z - pz) / SIZE_Z) * segsZ);
        for (let dz = -radCells; dz <= radCells; dz++) {
          for (let dx = -radCells; dx <= radCells; dx++) {
            const ix = ix0 + dx;
            const iz = iz0 + dz;
            if (ix < 0 || iz < 0 || ix > segsX || iz > segsZ) continue;
            const x = MIN_X + (ix / segsX) * SIZE_X;
            const z = MAX_Z - (iz / segsZ) * SIZE_Z;
            const dist = Math.hypot(x - px, z - pz);
            if (dist > PATH_HALF * 1.35) continue;
            const w = 1 - dist / (PATH_HALF * 1.35);
            const blend = w * w * (3 - 2 * w);
            const idx = iz * (segsX + 1) + ix;
            data[idx] = data[idx] * (1 - blend) + py * blend;
          }
        }
      }
    }
  }

  private carveTrailIntoMap(data: Float32Array, segsX: number, segsZ: number) {
    // Kept for compatibility — redirect to fast carver
    this.carveTrailFast(data, segsX, segsZ);
  }

  private flattenSummit(data: Float32Array, segsX: number, segsZ: number) {
    const cx = this.summitPos.x;
    const cz = this.summitPos.z;
    let sum = 0;
    let n = 0;
    for (let iz = 0; iz <= segsZ; iz++) {
      for (let ix = 0; ix <= segsX; ix++) {
        const x = MIN_X + (ix / segsX) * SIZE_X;
        const z = MAX_Z - (iz / segsZ) * SIZE_Z;
        if (Math.hypot(x - cx, z - cz) < SUMMIT_FLAT) {
          sum += data[iz * (segsX + 1) + ix];
          n++;
        }
      }
    }
    const avg = n > 0 ? sum / n : this.summitY;
    this.summitY = avg;
    for (let iz = 0; iz <= segsZ; iz++) {
      for (let ix = 0; ix <= segsX; ix++) {
        const x = MIN_X + (ix / segsX) * SIZE_X;
        const z = MAX_Z - (iz / segsZ) * SIZE_Z;
        const d = Math.hypot(x - cx, z - cz);
        if (d > SUMMIT_FLAT * 1.4) continue;
        const w = 1 - d / (SUMMIT_FLAT * 1.4);
        const blend = w * w;
        const idx = iz * (segsX + 1) + ix;
        data[idx] = data[idx] * (1 - blend) + avg * blend;
      }
    }
  }

  sampleTerrain(x: number, z: number): number {
    if (this.countryside) return this.countryside.sample(x, z);
    if (!this.heightsCol) return this.heights.sample(x, z);
    if (x < MIN_X || x > MAX_X || z > MAX_Z || z < MIN_Z) return 0;
    return this.sampleFrom(this.heightsCol, COL_SEGS_X, COL_SEGS_Z, x, z);
  }

  private sampleFrom(data: Float32Array, segsX: number, segsZ: number, x: number, z: number): number {
    const fx = ((x - MIN_X) / SIZE_X) * segsX;
    const fz = ((MAX_Z - z) / SIZE_Z) * segsZ;
    const x0 = Math.floor(fx);
    const z0 = Math.floor(fz);
    const x1 = Math.min(segsX, x0 + 1);
    const z1 = Math.min(segsZ, z0 + 1);
    const tx = fx - x0;
    const tz = fz - z0;
    const i = (zz: number, xx: number) => data[zz * (segsX + 1) + xx];
    const h00 = i(clampi(z0, 0, segsZ), clampi(x0, 0, segsX));
    const h10 = i(clampi(z0, 0, segsZ), clampi(x1, 0, segsX));
    const h01 = i(clampi(z1, 0, segsZ), clampi(x0, 0, segsX));
    const h11 = i(clampi(z1, 0, segsZ), clampi(x1, 0, segsX));
    const a = h00 + (h10 - h00) * tx;
    const b = h01 + (h11 - h01) * tx;
    return a + (b - a) * tz;
  }

  // ─── Visual mesh ─────────────────────────────────────────────────

  private buildTerrainMesh(data: Float32Array, segsX: number, segsZ: number) {
    const device = this.app.graphicsDevice;
    const cols = segsX + 1;
    const rows = segsZ + 1;
    const vertCount = cols * rows;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 4);

    for (let iz = 0; iz < rows; iz++) {
      for (let ix = 0; ix < cols; ix++) {
        const vi = iz * cols + ix;
        const x = MIN_X + (ix / segsX) * SIZE_X;
        const z = MAX_Z - (iz / segsZ) * SIZE_Z;
        const y = data[vi];
        positions[vi * 3] = x;
        positions[vi * 3 + 1] = y;
        positions[vi * 3 + 2] = z;
        uvs[vi * 2] = ix / segsX;
        uvs[vi * 2 + 1] = iz / segsZ;

        // Altitude tint: grass → soil → rock → summit pale
        const t = Math.min(1, y / 48);
        let r: number;
        let g: number;
        let b: number;
        if (t < 0.25) {
          const k = t / 0.25;
          r = 0.32 + k * 0.1;
          g = 0.48 + k * 0.05;
          b = 0.26;
        } else if (t < 0.55) {
          const k = (t - 0.25) / 0.3;
          r = 0.42 + k * 0.15;
          g = 0.4 - k * 0.08;
          b = 0.28 + k * 0.05;
        } else if (t < 0.8) {
          const k = (t - 0.55) / 0.25;
          r = 0.5 + k * 0.08;
          g = 0.42 + k * 0.05;
          b = 0.36 + k * 0.08;
        } else {
          const k = (t - 0.8) / 0.2;
          r = 0.62 + k * 0.2;
          g = 0.58 + k * 0.22;
          b = 0.55 + k * 0.25;
        }
        // Path corridor slightly browner
        const near = nearestOnTrail(this.trail, x, z);
        if (near && near.dist < PATH_HALF) {
          const w = 1 - near.dist / PATH_HALF;
          r = r * (1 - w * 0.35) + 0.45 * w;
          g = g * (1 - w * 0.35) + 0.36 * w;
          b = b * (1 - w * 0.35) + 0.26 * w;
        }
        colors[vi * 4] = r;
        colors[vi * 4 + 1] = g;
        colors[vi * 4 + 2] = b;
        colors[vi * 4 + 3] = 1;
      }
    }

    // Normals from neighbors
    for (let iz = 0; iz < rows; iz++) {
      for (let ix = 0; ix < cols; ix++) {
        const vi = iz * cols + ix;
        const iL = iz * cols + Math.max(0, ix - 1);
        const iR = iz * cols + Math.min(cols - 1, ix + 1);
        const iD = Math.max(0, iz - 1) * cols + ix;
        const iU = Math.min(rows - 1, iz + 1) * cols + ix;
        const ax = positions[iR * 3] - positions[iL * 3];
        const ay = positions[iR * 3 + 1] - positions[iL * 3 + 1];
        const az = positions[iR * 3 + 2] - positions[iL * 3 + 2];
        const bx = positions[iU * 3] - positions[iD * 3];
        const by = positions[iU * 3 + 1] - positions[iD * 3 + 1];
        const bz = positions[iU * 3 + 2] - positions[iD * 3 + 2];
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
    mat.diffuse = new Color(0.85, 0.85, 0.8);
    mat.diffuseVertexColor = true;
    mat.specular = new Color(0.08, 0.08, 0.07);
    mat.shininess = 18;
    mat.update();

    const mi = new MeshInstance(mesh, mat);
    mi.castShadow = false;
    mi.receiveShadow = false;

    const ent = new Entity('TerrainMountain');
    ent.addComponent('render', { meshInstances: [mi] });
    this.root.addChild(ent);
  }

  // ─── Dressing (only after terrain exists) ────────────────────────

  private async dressMountainDeferred() {
    // Wait until the game is running smoothly, then dress slowly
    await waitMs(2500);
    await yieldFrame();
    await this.placePathMarkers();
    await waitMs(400);
    await yieldFrame();
    await this.placeWaterfall();
    await waitMs(400);
    await yieldFrame();
    await this.placeCave();
    await waitMs(300);
    await this.placeSummitDress();
    await waitMs(200);
    await this.placeMountainFlora(false);
  }

  /** Phone-safe: path markers + flowers/grass only (no waterfall point lights). */
  private async dressMountainLite() {
    await waitMs(1800);
    await yieldFrame();
    await this.placePathMarkers();
    await waitMs(250);
    await this.placeMountainFlora(true);
  }

  private async placeMountainFlora(lite: boolean) {
    const spots: Array<[number, number]> = [
      [-10, -70],
      [8, -85],
      [-22, -100],
      [18, -110],
      [-5, -130],
      [25, -145],
      [-35, -155],
      [12, -175],
      [-18, -190],
      [0, -210],
      [-40, -125],
      [32, -95],
      [-15, -160],
      [6, -200],
    ];
    const limit = lite ? 9 : spots.length;
    for (let i = 0; i < limit; i++) {
      const [x, z] = spots[i];
      const y = this.sampleTerrain(x, z);
      if (y < 0.8) continue;
      const grass = i % 3 !== 1;
      const url = grass
        ? i % 2 === 0
          ? N('Grass_Wispy_Tall')
          : N('Grass_Common_Tall')
        : i % 2 === 0
          ? N('Flower_3_Group')
          : N('Flower_4_Group');
      const ent = await this.lib.spawn(url, `MtFlora_${i}`, [x, y, z], {
        parent: this.root,
        scale: grass ? 1.35 : 1.25,
        rotationY: (i * 47) % 360,
      });
      disableShadows(ent);
      if (i % 3 === 0) await yieldFrame();
    }
  }

  private async placePathMarkers() {
    // Very sparse — only enough to read the trail
    for (let i = 0; i < this.trail.length; i += 12) {
      const p = this.trail[i];
      const y = this.sampleTerrain(p.x, p.z);
      const ent = await this.lib.spawn(N('RockPath_Round_Wide'), `TPath_${i}`, [p.x, y + 0.03, p.z], {
        parent: this.root,
        scale: 1.35,
        rotationY: (i * 37) % 360,
      });
      disableShadows(ent);
      await yieldFrame();
      await waitMs(40);
    }
  }

  private async placeElevationTrees() {
    const spots: Array<[number, number, number]> = [];
    for (let i = 0; i < 36; i++) {
      const x = MIN_X + 40 + ((i * 97) % (SIZE_X - 80));
      const z = MAX_Z - 30 - ((i * 53) % (SIZE_Z - 70));
      const y = this.sampleTerrain(x, z);
      if (y < 2 || y > 32) continue;
      const near = nearestOnTrail(this.trail, x, z);
      if (near && near.dist < PATH_HALF + 3) continue;
      spots.push([x, z, y]);
      if (spots.length >= 18) break;
    }
    let i = 0;
    for (const [x, z, y] of spots) {
      const url = y < 14 ? N('Pine_2') : N('Pine_4');
      const ent = await this.lib.spawn(url, `MtTree_${i}`, [x, y, z], {
        parent: this.root,
        scale: y < 14 ? 1.25 : 1.1,
        rotationY: (i * 41) % 360,
      });
      disableShadows(ent);
      i++;
      if (i % 4 === 0) await yieldFrame();
    }
  }

  private async placeWaterfall() {
    // Waterfall on eastern slope mid-mountain — flows from higher terrain down
    const topX = 52;
    const topZ = -168;
    const topY = this.sampleTerrain(topX, topZ);
    const botX = 58;
    const botZ = -152;
    const botY = this.sampleTerrain(botX, botZ);
    const drop = Math.max(6, topY - botY);

    this.fallsMat = waterMat();
    const sheet = new Entity('TerrainFalls');
    sheet.addComponent('render', { type: 'box' });
    sheet.setLocalScale(3.2, drop, 0.45);
    sheet.setPosition((topX + botX) * 0.5, botY + drop * 0.5, (topZ + botZ) * 0.5);
    sheet.setEulerAngles(8, -25, 0);
    applyMat(sheet, this.fallsMat);
    this.root.addChild(sheet);

    // Upper / lower pools
    const upper = new Entity('FallsPoolUpper');
    upper.addComponent('render', { type: 'cylinder' });
    upper.setLocalScale(4, 0.15, 3);
    upper.setPosition(topX - 2, topY + 0.05, topZ - 2);
    applyMat(upper, waterMat());
    this.root.addChild(upper);

    const lower = new Entity('FallsPoolLower');
    lower.addComponent('render', { type: 'cylinder' });
    lower.setLocalScale(5, 0.12, 4);
    lower.setPosition(botX + 1, botY + 0.04, botZ + 2);
    applyMat(lower, waterMat());
    this.root.addChild(lower);

    await this.lib.spawn(P('cliff_waterfall_rock'), 'FallsRockA', [topX - 3, topY - 1, topZ], {
      parent: this.root,
      scale: 1.6,
      rotationY: 20,
    });
    await this.lib.spawn(N('Fern_1'), 'FallsFern', [botX - 2, botY, botZ + 3], {
      parent: this.root,
      scale: 1.3,
    });

    for (let i = 0; i < 4; i++) {
      const mist = new Entity(`FallsMist_${i}`);
      mist.addComponent('render', { type: 'sphere' });
      mist.setLocalScale(1.8, 1.2, 1.8);
      mist.setPosition(botX + (i - 1.5) * 0.8, botY + 1.5 + i * 0.4, botZ);
      applyMat(mist, mistMat());
      this.root.addChild(mist);
      this.mist.push(mist);
    }

    this.interacts.add({
      id: 'mt_falls',
      kind: 'inspect',
      prompt: 'Listen',
      position: { x: botX - 2, y: botY + 1, z: botZ + 2 },
      radius: 3.2,
      onActivate: () => whisper('Waterfall mist on the mountain. The trail climbs past it.'),
    });
  }

  private async placeCave() {
    // Cave entrance west of trail mid-high — walkable notch + rock frame
    const cx = -42;
    const cz = -218;
    const cy = this.sampleTerrain(cx, cz);

    await this.lib.spawn(P('cliff_corner_stone'), 'CaveRockL', [cx - 4, cy - 0.5, cz], {
      parent: this.root,
      scale: 2.2,
      rotationY: 40,
    });
    await this.lib.spawn(P('cliff_corner_stone'), 'CaveRockR', [cx + 4, cy - 0.5, cz - 1], {
      parent: this.root,
      scale: 2.1,
      rotationY: -50,
    });
    await this.lib.spawn(P('rock_tallE'), 'CaveArch', [cx, cy + 1.5, cz - 2], {
      parent: this.root,
      scale: 2.4,
      rotationY: 10,
    });

    // Interior darkness + luminous plants
    const dark = new Entity('CaveDark');
    dark.addComponent('render', { type: 'box' });
    dark.setLocalScale(7, 3.2, 10);
    dark.setPosition(cx, cy + 1.4, cz - 7);
    applyMat(dark, caveMat());
    this.root.addChild(dark);

    const glow = new Entity('CaveGlow');
    glow.addComponent('light', {
      type: 'point',
      color: new Color(0.45, 0.85, 1),
      intensity: 0.9,
      range: 10,
      castShadows: false,
    });
    glow.setPosition(cx, cy + 1.5, cz - 6);
    this.root.addChild(glow);

    await this.lib.spawn(N('Mushroom_Common'), 'CaveShroom', [cx - 1.5, cy + 0.1, cz - 5], {
      parent: this.root,
      scale: 1.8,
    });

    // Walkable pads through cave (shortcut upward)
    this.heights.addPad({ id: 'cave_floor', x: cx, z: cz - 5, hx: 3.2, hz: 5, y: cy + 0.15 });
    this.heights.addPad({ id: 'cave_exit', x: cx - 6, z: cz - 12, hx: 3, hz: 3, y: cy + 4.5 });

    this.interacts.add({
      id: 'mt_cave',
      kind: 'inspect',
      prompt: 'Enter',
      position: { x: cx, y: cy + 1, z: cz },
      radius: 3,
      onActivate: () => whisper('A mountain cave. Cool air. Soft blue light deeper inside.'),
    });
  }

  private async placeSummitDress() {
    const x = this.summitPos.x;
    const z = this.summitPos.z;
    const y = this.summitY;

    const crown = new Entity('SummitLight');
    crown.addComponent('light', {
      type: 'point',
      color: new Color(0.85, 0.95, 1),
      intensity: 1.2,
      range: 24,
      castShadows: false,
    });
    crown.setPosition(x, y + 7, z);
    this.root.addChild(crown);

    // Cairn lookout marker
    for (let i = 0; i < 3; i++) {
      const rock = new Entity(`SummitCairn_${i}`);
      rock.addComponent('render', { type: 'sphere' });
      const s = 0.55 - i * 0.1;
      rock.setLocalScale(s, s * 0.7, s);
      rock.setPosition(x + 0.2, y + 0.35 + i * 0.45, z - 1.2);
      applyMat(rock, solid(0.55, 0.52, 0.48));
      this.root.addChild(rock);
    }

    const pad = new Entity('SummitPad');
    pad.addComponent('render', { type: 'cylinder' });
    pad.setLocalScale(7.5, 0.08, 7.5);
    pad.setPosition(x, y + 0.04, z);
    applyMat(pad, solid(0.42, 0.4, 0.36));
    this.root.addChild(pad);

    await this.lib.spawn(N('Rock_Medium_1'), 'SummitRockA', [x + 5, y, z - 3], {
      parent: this.root,
      scale: 2.2,
    });
    await this.lib.spawn(N('Pine_2'), 'SummitPine', [x - 6, y, z + 2], {
      parent: this.root,
      scale: 0.95,
    });

    for (let i = 0; i < 3; i++) {
      const mist = new Entity(`SummitMist_${i}`);
      mist.addComponent('render', { type: 'box' });
      mist.setLocalScale(10, 0.5, 6);
      mist.setPosition(x + (i - 1) * 4, y + 3 + i * 0.3, z - 4);
      applyMat(mist, mistMat());
      this.root.addChild(mist);
      this.mist.push(mist);
    }
  }

  private async placeAccentRocks() {
    // Details only — reinforce cliffs / ridges, not invent the mountain
    const accents: Array<[number, number, number, number]> = [
      [-90, -160, 2.0, 20],
      [95, -190, 2.2, -30],
      [-60, -260, 2.4, 45],
      [30, -270, 2.1, -15],
      [70, -140, 1.8, 60],
    ];
    let i = 0;
    for (const [x, z, s, r] of accents) {
      const y = this.sampleTerrain(x, z);
      await this.lib.spawn(N('Rock_Medium_2'), `MtAccent_${i++}`, [x, y, z], {
        parent: this.root,
        scale: s,
        rotationY: r,
      });
    }
  }

  private registerInteracts() {
    const head = this.trail[0];
    this.interacts.add({
      id: 'mt_trailhead',
      kind: 'inspect',
      prompt: 'Look',
      position: { x: head.x, y: head.y + 1, z: head.z },
      radius: 3.5,
      onActivate: () =>
        whisper('The mountain rises as real land. Follow the winding trail — foothills to summit.'),
    });

    const mid = this.trail[Math.floor(this.trail.length * 0.45)];
    this.interacts.add({
      id: 'mt_mid',
      kind: 'inspect',
      prompt: 'Look out',
      position: { x: mid.x, y: mid.y + 1, z: mid.z },
      radius: 3.2,
      onActivate: () => whisper('Ridges and valleys below. Keep climbing the switchbacks.'),
    });

    this.interacts.add({
      id: 'summit_lookout',
      kind: 'inspect',
      prompt: 'Look out',
      position: { x: this.summitPos.x, y: this.summitY + 1, z: this.summitPos.z },
      radius: 5,
      onActivate: () => this.triggerReveal(),
    });

    // Far shore — locked until purchased for a lot of resources
    this.spawnFarShoreGate();
  }

  private farGate: Entity | null = null;
  private onFarUnlocked: (() => void) | null = null;

  setOnFarUnlocked(fn: () => void) {
    this.onFarUnlocked = fn;
  }

  private spawnFarShoreGate() {
    const gx = this.summitPos.x - 18;
    const gz = this.summitPos.z - 28;
    const gy = this.sampleTerrain(gx, gz);

    if (this.progress.data.mountainFarUnlocked) {
      this.heights.addPad({ id: 'far_shore_pad', x: gx - 8, z: gz - 12, hx: 18, hz: 16, y: gy + 0.05 });
      return;
    }

    // Invisible wall so you can't walk into the locked far shore
    this.collisions.addBox('far_shore_lock', gx - 6, gz - 8, 22, 14);

    const gate = new Entity('FarShoreGate');
    gate.setPosition(gx, gy, gz);
    this.root.addChild(gate);
    const wall = new Entity('LockWall');
    wall.addComponent('render', { type: 'box' });
    wall.setLocalScale(14, 6, 1.2);
    wall.setLocalPosition(0, 3, 0);
    applyMat(wall, solid(0.18, 0.16, 0.28));
    gate.addChild(wall);
    const banner = new Entity('LockBanner');
    banner.addComponent('render', { type: 'box' });
    banner.setLocalScale(8, 2.2, 0.3);
    banner.setLocalPosition(0, 5.5, 0.8);
    applyMat(banner, solid(0.35, 0.22, 0.45));
    gate.addChild(banner);
    this.farGate = gate;

    const FAR_COST = { coins: 120, wood: 45, stone: 40, flowers: 35 };

    this.interacts.add({
      id: 'far_shore_unlock',
      kind: 'use',
      prompt: 'Unlock far shore (expensive)',
      position: { x: gx, y: gy + 1.5, z: gz + 2 },
      radius: 5,
      once: false,
      onActivate: () => {
        if (this.progress.data.mountainFarUnlocked) return;
        if (!this.progress.canAffordLand(FAR_COST)) {
          whisper(
            `LOCKED FAR SHORE — need ${FAR_COST.coins} coins · ${FAR_COST.wood} wood · ${FAR_COST.stone} stone · ${FAR_COST.flowers} flowers.`,
          );
          return;
        }
        this.progress.spend({
          wood: FAR_COST.wood,
          stone: FAR_COST.stone,
          flowers: FAR_COST.flowers,
        });
        this.progress.addCoins(-FAR_COST.coins);
        this.progress.unlockMountainFar();
        this.collisions.removeById('far_shore_lock');
        if (this.farGate) {
          this.farGate.destroy();
          this.farGate = null;
        }
        const item = this.interacts.items.find((x) => x.id === 'far_shore_unlock');
        if (item) item.consumed = true;
        this.heights.addPad({ id: 'far_shore_pad', x: gx - 8, z: gz - 12, hx: 18, hz: 16, y: gy + 0.05 });
        whisper('The far shore opens! Build shops, gardens, and a new town beyond the mountain.');
        this.onFarUnlocked?.();
      },
    });

    this.interacts.add({
      id: 'far_shore_look',
      kind: 'inspect',
      prompt: 'Read locked gate',
      position: { x: gx, y: gy + 2, z: gz + 1 },
      radius: 4,
      onActivate: () =>
        whisper(
          'Beyond this ridge — a LOCKED FAR SHORE. Buy it with a fortune of coins, wood, stone & flowers to found a second town.',
        ),
    });
  }

  private triggerReveal() {
    if (this.progress.data.summitSeen) {
      whisper('Your island. Your town. And beyond the horizon — another shore.');
      return;
    }
    this.progress.markSummitSeen();
    this.revealing = true;
    this.revealT = 0;
    whisper('The whole island opens beneath you…');
  }

  private spawnDistantIsland() {
    if (this.distant) return;
    const g = new Entity('DistantIsland');
    g.setPosition(this.summitPos.x - 40, this.summitY + 2, this.summitPos.z - 90);
    this.root.addChild(g);
    const land = new Entity('DI_Land');
    land.addComponent('render', { type: 'sphere' });
    land.setLocalScale(18, 5, 12);
    land.setLocalPosition(0, 0, 0);
    applyMat(land, solid(0.35, 0.48, 0.32));
    g.addChild(land);
    const haze = new Entity('DI_Haze');
    haze.addComponent('render', { type: 'sphere' });
    haze.setLocalScale(22, 8, 16);
    haze.setLocalPosition(0, 2, 0);
    applyMat(haze, mistMat());
    g.addChild(haze);
    this.distant = g;
    whisper('A distant island waits beyond the mist.');
  }
}

// ─── helpers ───────────────────────────────────────────────────────

function ridge(x: number, z: number, cx: number, cz: number, amp: number, rx: number, rz: number) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return amp * Math.exp(-(dx * dx + dz * dz));
}

function smooth(t: number, a: number, b: number) {
  if (a === b) return t >= b ? 1 : 0;
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

function nearestOnTrail(trail: TrailPt[], x: number, z: number) {
  let best: { dist: number; y: number } | null = null;
  for (let i = 0; i < trail.length - 1; i++) {
    const a = trail[i];
    const b = trail[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz || 1;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const dist = Math.hypot(x - px, z - pz);
    const y = a.y + (b.y - a.y) * t;
    if (!best || dist < best.dist) best = { dist, y };
  }
  return best;
}

function clampi(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.shininess = 16;
  m.update();
  return m;
}

function waterMat() {
  const m = new StandardMaterial();
  m.diffuse = new Color(0.35, 0.65, 0.75);
  m.emissive = new Color(0.12, 0.28, 0.35);
  m.opacity = 0.72;
  m.blendType = BLEND_NORMAL;
  m.shininess = 80;
  m.update();
  return m;
}

function mistMat() {
  const m = new StandardMaterial();
  m.diffuse = new Color(0.85, 0.9, 0.95);
  m.emissive = new Color(0.25, 0.3, 0.35);
  m.opacity = 0.22;
  m.blendType = BLEND_NORMAL;
  m.useLighting = false;
  m.update();
  return m;
}

function caveMat() {
  const m = new StandardMaterial();
  m.diffuse = new Color(0.12, 0.14, 0.18);
  m.emissive = new Color(0.02, 0.04, 0.06);
  m.opacity = 0.92;
  m.blendType = BLEND_NORMAL;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}

function disableShadows(ent: Entity | null) {
  if (!ent) return;
  ent.findComponents('render').forEach((comp) => {
    const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
    for (const mi of render.meshInstances ?? []) {
      mi.castShadow = false;
      mi.receiveShadow = false;
    }
  });
}

function yieldFrame() {
  return new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function waitMs(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
