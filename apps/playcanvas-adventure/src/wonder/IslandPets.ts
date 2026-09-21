import { Entity, Vec3, type Application, type Asset } from 'playcanvas';
import { instantiateGlb, loadContainer } from '../world/loadGlb';
import { isLitePlay } from '../perf/litePlay';

type AnimalKind = 'fox' | 'sheep' | 'cow' | 'horse' | 'pig' | 'pug';

type AnimalDef = {
  kind: AnimalKind;
  url: string;
  scale: number;
  home: [number, number];
  roam: number;
  speed: number;
};

/**
 * Countryside wildlife — GLB meshes only.
 * No capsules / spheres / furniture-toy animals.
 */
const HERD: AnimalDef[] = [
  // Pasture flock (west meadow) — sheep with shepherd nearby
  { kind: 'sheep', url: 'assets/bellwater/pets/sheep.glb', scale: 0.55, home: [-36, 14], roam: 7, speed: 1.1 },
  { kind: 'sheep', url: 'assets/bellwater/pets/sheep.glb', scale: 0.52, home: [-32, 12], roam: 6, speed: 1.0 },
  { kind: 'sheep', url: 'assets/bellwater/pets/sheep.glb', scale: 0.58, home: [-40, 16], roam: 7, speed: 1.05 },
  { kind: 'sheep', url: 'assets/bellwater/pets/sheep.glb', scale: 0.5, home: [-34, 18], roam: 5, speed: 0.95 },
  { kind: 'sheep', url: 'assets/bellwater/pets/sheep.glb', scale: 0.54, home: [-38, 10], roam: 6, speed: 1.0 },
  // Cows in the lower paddock
  { kind: 'cow', url: 'assets/bellwater/pets/cow.glb', scale: 0.48, home: [-28, 6], roam: 5, speed: 0.85 },
  { kind: 'cow', url: 'assets/bellwater/pets/cow.glb', scale: 0.46, home: [-24, 8], roam: 4.5, speed: 0.8 },
  // Horse near the orchard edge
  { kind: 'horse', url: 'assets/bellwater/pets/horse.glb', scale: 0.5, home: [-44, 4], roam: 8, speed: 1.6 },
  { kind: 'horse', url: 'assets/bellwater/pets/horse.glb', scale: 0.48, home: [-48, 8], roam: 7, speed: 1.5 },
  // Pig sty corner
  { kind: 'pig', url: 'assets/bellwater/pets/pig.glb', scale: 0.55, home: [-30, 2], roam: 3.5, speed: 1.2 },
  { kind: 'pig', url: 'assets/bellwater/pets/pig.glb', scale: 0.52, home: [-32, 0], roam: 3, speed: 1.1 },
  // Village dogs (real pug mesh)
  { kind: 'pug', url: 'assets/bellwater/pets/pug.glb', scale: 0.45, home: [10, 16], roam: 10, speed: 2.0 },
  { kind: 'pug', url: 'assets/bellwater/pets/pug.glb', scale: 0.42, home: [22, 4], roam: 9, speed: 1.9 },
  // Forest foxes
  { kind: 'fox', url: 'assets/bellwater/pets/fox.glb', scale: 0.014, home: [-14, -36], roam: 12, speed: 1.8 },
  { kind: 'fox', url: 'assets/bellwater/pets/fox.glb', scale: 0.012, home: [20, -40], roam: 10, speed: 1.7 },
];

type PetRuntime = {
  ent: Entity;
  home: Vec3;
  roam: number;
  target: Vec3;
  wait: number;
  speed: number;
  kind: AnimalKind;
};

export class IslandPets {
  private readonly pets: PetRuntime[] = [];
  private groundSampler: ((x: number, z: number) => number) | null = null;

  constructor(
    private readonly app: Application,
    parent: Entity,
  ) {
    const lite = isLitePlay();
    const list = lite ? HERD.filter((_, i) => i % 2 === 0) : HERD;
    for (const def of list) {
      void this.spawn(def, parent);
    }
  }

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSampler = fn;
  }

  private async spawn(def: AnimalDef, parent: Entity) {
    const ent = new Entity(`Wildlife_${def.kind}_${Math.floor(Math.random() * 999)}`);
    ent.setPosition(def.home[0], 0, def.home[1]);
    parent.addChild(ent);

    try {
      const asset = await loadContainer(this.app, def.url, `wild_${def.kind}_${def.home[0]}`);
      const mesh = instantiateGlb(asset, `WildMesh_${def.kind}`);
      mesh.setLocalScale(def.scale, def.scale, def.scale);
      mesh.setLocalEulerAngles(0, 120 + Math.random() * 80, 0);
      mesh.findComponents('render').forEach((comp) => {
        const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
        for (const mi of render.meshInstances ?? []) {
          mi.castShadow = true;
          mi.receiveShadow = true;
        }
      });
      ent.addChild(mesh);
      // Play idle/walk if clips exist
      setupAnimalAnims(mesh, asset);
    } catch (err) {
      console.warn('[IslandPets] missing mesh — skipping (no primitives)', def.url, err);
      ent.destroy();
      return;
    }

    const home = new Vec3(def.home[0], 0, def.home[1]);
    this.pets.push({
      ent,
      home,
      roam: def.roam,
      target: home.clone(),
      wait: Math.random() * 4,
      speed: def.speed,
      kind: def.kind,
    });
  }

  update(dt: number, _playerPos?: { x: number; y: number; z: number }) {
    const step = Math.min(dt, 0.05);
    for (const p of this.pets) {
      p.wait -= step;
      const pos = p.ent.getPosition();
      if (p.wait <= 0) {
        // Weighted behaviours: graze (short move) vs wander (longer)
        const graze = Math.random() < (p.kind === 'sheep' || p.kind === 'cow' ? 0.65 : 0.4);
        const ang = Math.random() * Math.PI * 2;
        const dist = graze ? 0.8 + Math.random() * 2.2 : 2 + Math.random() * p.roam;
        p.target.set(
          p.home.x + Math.cos(ang) * dist,
          0,
          p.home.z + Math.sin(ang) * dist,
        );
        p.target.x = Math.max(-70, Math.min(70, p.target.x));
        p.target.z = Math.max(-80, Math.min(45, p.target.z));
        p.wait = graze ? 2.5 + Math.random() * 4 : 4 + Math.random() * 7;
      }
      const dx = p.target.x - pos.x;
      const dz = p.target.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.35) continue;
      const move = Math.min(d, p.speed * step);
      const nx = pos.x + (dx / d) * move;
      const nz = pos.z + (dz / d) * move;
      const y = this.groundSampler?.(nx, nz) ?? 0;
      p.ent.setPosition(nx, Math.max(0, y), nz);
      p.ent.setEulerAngles(0, (Math.atan2(dx, dz) * 180) / Math.PI, 0);
    }
  }
}

function setupAnimalAnims(mesh: Entity, containerAsset: Asset) {
  const resource = containerAsset.resource as { animations?: Asset[] };
  const animAssets = resource.animations ?? [];
  if (animAssets.length === 0) return;
  const byName = new Map<string, unknown>();
  for (const a of animAssets) {
    const track = a.resource as { name?: string } | undefined;
    const name = track?.name ?? a.name;
    if (!name || !track) continue;
    byName.set(name.toLowerCase(), track);
  }
  const pick = (...names: string[]) => {
    for (const n of names) {
      const hit = byName.get(n.toLowerCase());
      if (hit) return hit;
      for (const [k, v] of byName) {
        if (k.includes(n.toLowerCase())) return v;
      }
    }
    return null;
  };
  const idle = pick('idle', 'Idle');
  const walk = pick('walk', 'Walk', 'run', 'Run');
  if (!idle && !walk) return;
  mesh.addComponent('anim', { activate: true });
  const anim = mesh.anim;
  if (!anim) return;
  if (idle) anim.assignAnimation('idle', idle as never, 'Base', 1, true);
  if (walk) anim.assignAnimation('walk', walk as never, 'Base', 1, true);
  anim.rebind?.();
  anim.baseLayer?.transition(idle ? 'idle' : 'walk', 0);
}
