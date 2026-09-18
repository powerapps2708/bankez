import { Entity, Vec3, type Application, type Asset } from 'playcanvas';
import { instantiateGlb, loadContainer } from '../world/loadGlb';
import { npcSay } from './SpeechBubbles';

/**
 * Only cozy human NPCs — same silhouette & height (no boxy / oversized mix).
 */
const NPC_MODELS = [
  { url: 'assets/bellwater/npc/cozy_man.glb', name: 'man', scale: 0.58 },
  { url: 'assets/bellwater/npc/cozy_woman.glb', name: 'woman', scale: 0.58 },
];

/**
 * Hubs spread across the whole island — NPCs travel between distant spots
 * instead of looping one town corner.
 */
const ISLAND_HUBS: Array<[number, number]> = [
  // Town / square
  [14, 2],
  [18, -2],
  [12, 8],
  [8, 14],
  // East pastures & shore cottages
  [28, 6],
  [36, -8],
  [42, 12],
  [55, 18],
  [60, 0],
  [48, -8],
  [70, 14],
  // West meadow / forest edge
  [-8, 16],
  [-18, 8],
  [-28, 10],
  [-45, -8],
  [-12, 6],
  [-55, 18],
  [-38, 28],
  // South paths / lower shore
  [22, -16],
  [5, -28],
  [-18, -32],
  [20, -18],
  [8, -8],
  [40, -36],
  [-30, -40],
  // North avenue / foothills
  [2, 30],
  [0, 42],
  [-2, 44],
  [18, 36],
  [-18, 36],
  [0, 56],
  [28, 28],
  [12, 48],
  [-24, 52],
];

const CHAT_LINES = [
  'Nice day for a stroll!',
  'Did you see the new shop?',
  'The bread smells wonderful…',
  'I heard the fox is friendly now.',
  'Shall we walk to the square?',
  'These flowers are lovely.',
  'Meet you by the lanterns!',
  'I need a few more coins…',
  'The mountain looks misty today.',
  'Come on — race you to the bridge!',
];

const assetCache = new Map<string, Promise<Asset>>();

function loadNpcAsset(app: Application, url: string, name: string) {
  let p = assetCache.get(url);
  if (!p) {
    p = loadContainer(app, url, `npc_shared_${name}`);
    assetCache.set(url, p);
  }
  return p;
}

type Folk = {
  ent: Entity;
  mesh: Entity | null;
  waypoints: Vec3[];
  wp: number;
  wait: number;
  animState: 'idle' | 'walk';
  chatCd: number;
  id: number;
  speed: number;
};

export async function createVillager(
  app: Application,
  name: string,
  paletteIndex = 0,
): Promise<Entity> {
  const root = new Entity(name);
  const model = NPC_MODELS[paletteIndex % NPC_MODELS.length]!;
  try {
    const asset = await loadNpcAsset(app, model.url, model.name);
    const mesh = instantiateGlb(asset, `${name}_Mesh`);
    mesh.setLocalScale(model.scale, model.scale, model.scale);
    mesh.setLocalPosition(0, 0, 0);
    mesh.setLocalEulerAngles(0, 0, 0);
    mesh.findComponents('render').forEach((comp) => {
      const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
      for (const mi of render.meshInstances ?? []) {
        mi.castShadow = false;
        mi.receiveShadow = false;
      }
    });
    root.addChild(mesh);
    setupNpcAnims(mesh, asset);
    (root as Entity & { _npcMesh?: Entity })._npcMesh = mesh;
  } catch (err) {
    console.warn('[Villager] glb failed', model.url, err);
  }
  return root;
}

function setupNpcAnims(mesh: Entity, containerAsset: Asset) {
  const resource = containerAsset.resource as { animations?: Asset[] };
  const animAssets = resource.animations ?? [];
  if (animAssets.length === 0) return;

  const byName = new Map<string, unknown>();
  for (const a of animAssets) {
    const track = a.resource as { name?: string } | undefined;
    const name = track?.name ?? a.name;
    if (!name || !track) continue;
    byName.set(name, track);
    const bare = name.split('|').pop()!;
    if (bare) byName.set(bare, track);
  }

  const pick = (...names: string[]) => {
    for (const n of names) {
      if (byName.has(n)) return byName.get(n);
      const lower = n.toLowerCase();
      for (const [k, v] of byName) {
        if (k.toLowerCase() === lower || k.toLowerCase().endsWith(`|${lower}`)) return v;
      }
    }
    return null;
  };

  const idle = pick('Idle', 'Idle_Neutral', 'Man_Idle', 'Man_Standing', 'Woman_Idle');
  const walk = pick('Walk', 'Walking', 'Man_Walk', 'Woman_Walk');

  mesh.addComponent('anim', { activate: true });
  const anim = mesh.anim;
  if (!anim || !idle) return;
  anim.assignAnimation('idle', idle as never, 'Base', 1, true);
  if (walk) anim.assignAnimation('walk', walk as never, 'Base', 1, true);
  anim.rebind?.();
  anim.baseLayer?.transition('idle', 0);
  (mesh as Entity & { _animOk?: boolean })._animOk = true;
}

function setNpcAnim(mesh: Entity | null, folk: Folk, name: 'idle' | 'walk') {
  if (folk.animState === name) return;
  folk.animState = name;
  if (!mesh?.anim?.baseLayer) return;
  if (!(mesh as Entity & { _animOk?: boolean })._animOk) return;
  try {
    mesh.anim.baseLayer.transition(name, 0.18);
  } catch {
    /* ignore */
  }
}

/** Build a long island circuit unique to this villager (home + spaced hubs). */
function routeFor(id: number, homeX: number, homeZ: number): Vec3[] {
  const ranked = ISLAND_HUBS.map(([x, z], i) => ({
    x,
    z,
    i,
    d: Math.hypot(x - homeX, z - homeZ),
  }));
  // Prefer a mix of nearby + far — skip hubs sitting on the spawn
  const near = ranked.filter((h) => h.d > 8 && h.d < 36).sort((a, b) => a.d - b.d);
  const far = ranked.filter((h) => h.d >= 36).sort((a, b) => a.d - b.d);
  const pick = (list: typeof ranked, count: number, offset: number) => {
    const out: Vec3[] = [];
    if (list.length === 0) return out;
    for (let k = 0; k < count; k++) {
      const h = list[(offset + k * (2 + (id % 3))) % list.length]!;
      out.push(new Vec3(h.x, 0, h.z));
    }
    return out;
  };
  const path: Vec3[] = [new Vec3(homeX, 0, homeZ)];
  path.push(...pick(near, 2, id));
  path.push(...pick(far, 3, id * 5));
  path.push(...pick(near, 1, id + 7));
  path.push(new Vec3(homeX, 0, homeZ));
  // Deduplicate consecutive identical points
  const clean: Vec3[] = [];
  for (const p of path) {
    const prev = clean[clean.length - 1];
    if (prev && Math.hypot(prev.x - p.x, prev.z - p.z) < 1.5) continue;
    clean.push(p);
  }
  return clean.length >= 3 ? clean : [new Vec3(homeX, 0, homeZ), new Vec3(homeX + 12, 0, homeZ + 8), new Vec3(homeX, 0, homeZ)];
}

export class AmbientVillagers {
  private readonly folks: Folk[] = [];
  private ready = false;
  private chatGlobalCd = 0;

  static empty() {
    const v = new AmbientVillagers();
    v.ready = true;
    return v;
  }

  static async create(
    app: Application,
    parent: Entity,
    spots: Array<{ x: number; z: number; palette?: number }>,
  ) {
    const v = new AmbientVillagers();
    const limited = spots.slice(0, 26);
    for (let i = 0; i < limited.length; i++) {
      const s = limited[i]!;
      const ent = await createVillager(app, `Villager_${i}`, i % 2);
      ent.setPosition(s.x, 0, s.z);
      parent.addChild(ent);
      const mesh = (ent as Entity & { _npcMesh?: Entity })._npcMesh ?? null;
      const path = routeFor(i + 3, s.x, s.z);
      v.folks.push({
        ent,
        mesh,
        waypoints: path,
        wp: 0,
        wait: i * 0.55,
        animState: 'idle',
        chatCd: 4 + (i % 7),
        id: i,
        speed: 1.85 + (i % 5) * 0.12,
      });
    }
    v.ready = true;
    return v;
  }

  update(dt: number) {
    if (!this.ready) return;
    const stepDt = Math.min(dt, 0.05);
    this.chatGlobalCd = Math.max(0, this.chatGlobalCd - stepDt);

    for (const f of this.folks) {
      f.chatCd -= stepDt;
      f.wait -= stepDt;
      if (f.wait > 0) {
        setNpcAnim(f.mesh, f, 'idle');
        continue;
      }
      const target = f.waypoints[(f.wp + 1) % f.waypoints.length]!;
      const pos = f.ent.getPosition();
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.55) {
        f.wp = (f.wp + 1) % f.waypoints.length;
        // Brief pause at each hub, then keep roaming
        f.wait = 0.8 + Math.random() * 1.8;
        setNpcAnim(f.mesh, f, 'idle');
        if (f.wp === 0) {
          const home = f.waypoints[0]!;
          f.waypoints = routeFor(f.id + ((Math.random() * 40) | 0), home.x, home.z);
        }
        continue;
      }
      const step = Math.min(d, f.speed * stepDt);
      f.ent.setPosition(pos.x + (dx / d) * step, 0, pos.z + (dz / d) * step);
      f.ent.setEulerAngles(0, (Math.atan2(dx, dz) * 180) / Math.PI, 0);
      setNpcAnim(f.mesh, f, 'walk');
    }

    if (this.chatGlobalCd <= 0) {
      this.tryTownChat();
    }
  }

  private tryTownChat() {
    for (let i = 0; i < this.folks.length; i++) {
      const a = this.folks[i]!;
      if (a.chatCd > 0 || a.wait <= 0) continue;
      const ap = a.ent.getPosition();
      for (let j = i + 1; j < this.folks.length; j++) {
        const b = this.folks[j]!;
        if (b.chatCd > 0 || b.wait <= 0) continue;
        const bp = b.ent.getPosition();
        const dist = Math.hypot(ap.x - bp.x, ap.z - bp.z);
        if (dist > 2.6) continue;
        a.ent.setEulerAngles(0, (Math.atan2(bp.x - ap.x, bp.z - ap.z) * 180) / Math.PI, 0);
        b.ent.setEulerAngles(0, (Math.atan2(ap.x - bp.x, ap.z - bp.z) * 180) / Math.PI, 0);
        a.wait = Math.max(a.wait, 2.4);
        b.wait = Math.max(b.wait, 2.4);
        a.chatCd = 16 + Math.random() * 12;
        b.chatCd = 16 + Math.random() * 12;
        this.chatGlobalCd = 5;
        const line = CHAT_LINES[(a.id + b.id) % CHAT_LINES.length]!;
        npcSay(a.ent, line, 3000);
        if (Math.random() < 0.55) {
          const reply = CHAT_LINES[(a.id + b.id + 3) % CHAT_LINES.length]!;
          window.setTimeout(() => npcSay(b.ent, reply, 2600), 700);
        }
        return;
      }
    }
  }
}
