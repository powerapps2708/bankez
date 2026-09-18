import { Color, Entity, StandardMaterial, Vec3, type Application } from 'playcanvas';
import { instantiateGlb, loadContainer } from '../world/loadGlb';
import { isLitePlay } from '../perf/litePlay';

type PetKind =
  | 'fox'
  | 'bear'
  | 'dog'
  | 'cat'
  | 'lion'
  | 'elephant'
  | 'rabbit'
  | 'bird'
  | 'deer'
  | 'wolf';

type PetDef = {
  kind: PetKind;
  /** Prefer glb when set */
  url?: string;
  scale?: number;
  color: [number, number, number];
  size: [number, number, number];
  home: [number, number];
  roam: number;
};

/** Free-roaming wildlife across the whole island — not for sale. */
const HERD: PetDef[] = [
  { kind: 'fox', url: 'assets/bellwater/pets/fox.glb', scale: 0.015, color: [0.75, 0.4, 0.2], size: [0.35, 0.25, 0.5], home: [-14, -36], roam: 14 },
  { kind: 'fox', url: 'assets/bellwater/pets/fox.glb', scale: 0.012, color: [0.7, 0.35, 0.18], size: [0.3, 0.22, 0.42], home: [20, -40], roam: 12 },
  { kind: 'bear', url: 'assets/bellwater/furniture/bear.glb', scale: 0.2, color: [0.45, 0.3, 0.2], size: [0.5, 0.4, 0.55], home: [-40, -20], roam: 10 },
  { kind: 'dog', color: [0.55, 0.38, 0.22], size: [0.35, 0.28, 0.55], home: [8, 18], roam: 16 },
  { kind: 'dog', color: [0.25, 0.22, 0.2], size: [0.32, 0.26, 0.5], home: [-25, 20], roam: 14 },
  { kind: 'dog', color: [0.7, 0.65, 0.55], size: [0.3, 0.24, 0.48], home: [40, -8], roam: 12 },
  { kind: 'cat', color: [0.9, 0.55, 0.25], size: [0.22, 0.18, 0.35], home: [-6, 22], roam: 10 },
  { kind: 'cat', color: [0.35, 0.35, 0.38], size: [0.2, 0.16, 0.32], home: [16, 6], roam: 9 },
  { kind: 'cat', color: [0.95, 0.92, 0.88], size: [0.2, 0.16, 0.3], home: [32, 18], roam: 11 },
  { kind: 'lion', color: [0.85, 0.62, 0.25], size: [0.55, 0.4, 0.75], home: [-50, -45], roam: 18 },
  { kind: 'elephant', color: [0.55, 0.55, 0.58], size: [0.85, 0.7, 1.1], home: [45, -48], roam: 16 },
  { kind: 'rabbit', color: [0.85, 0.8, 0.75], size: [0.18, 0.16, 0.28], home: [4, 28], roam: 8 },
  { kind: 'rabbit', color: [0.55, 0.4, 0.3], size: [0.17, 0.15, 0.26], home: [-30, 12], roam: 9 },
  { kind: 'deer', color: [0.65, 0.45, 0.28], size: [0.4, 0.45, 0.65], home: [-22, -55], roam: 20 },
  { kind: 'deer', color: [0.55, 0.4, 0.25], size: [0.38, 0.42, 0.6], home: [28, -55], roam: 18 },
  { kind: 'wolf', color: [0.4, 0.42, 0.48], size: [0.38, 0.32, 0.6], home: [-55, -60], roam: 22 },
  // Mountain trail wildlife
  { kind: 'deer', color: [0.62, 0.44, 0.3], size: [0.4, 0.45, 0.65], home: [-12, -90], roam: 16 },
  { kind: 'deer', color: [0.58, 0.4, 0.26], size: [0.38, 0.42, 0.6], home: [20, -120], roam: 14 },
  { kind: 'fox', url: 'assets/bellwater/pets/fox.glb', scale: 0.013, color: [0.72, 0.38, 0.2], size: [0.32, 0.22, 0.45], home: [-25, -150], roam: 12 },
  { kind: 'rabbit', color: [0.88, 0.84, 0.8], size: [0.17, 0.15, 0.26], home: [8, -100], roam: 8 },
  { kind: 'rabbit', color: [0.5, 0.38, 0.28], size: [0.16, 0.14, 0.24], home: [-8, -170], roam: 9 },
  { kind: 'wolf', color: [0.42, 0.44, 0.5], size: [0.36, 0.3, 0.55], home: [-30, -200], roam: 18 },
  { kind: 'bird', color: [0.3, 0.6, 0.75], size: [0.14, 0.11, 0.22], home: [5, -140], roam: 20 },
  { kind: 'cat', color: [0.85, 0.6, 0.35], size: [0.2, 0.16, 0.32], home: [15, -75], roam: 10 },
  { kind: 'bird', color: [0.25, 0.55, 0.85], size: [0.15, 0.12, 0.25], home: [12, 12], roam: 25 },
  { kind: 'bird', color: [0.9, 0.35, 0.2], size: [0.14, 0.11, 0.22], home: [-35, 5], roam: 22 },
];

/**
 * Many animals wander the island freely — no purchase, no adopt gate.
 */
export class IslandPets {
  private readonly pets: Array<{
    ent: Entity;
    home: Vec3;
    roam: number;
    target: Vec3;
    wait: number;
    speed: number;
  }> = [];
  private groundSampler: ((x: number, z: number) => number) | null = null;

  constructor(
    private readonly app: Application,
    parent: Entity,
  ) {
    const lite = isLitePlay();
    // Keep a full lively herd on phone too (was half — felt empty)
    const list = lite ? HERD.filter((_, i) => i % 3 !== 2) : HERD;
    for (const def of list) {
      void this.spawn(def, parent);
    }
  }

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSampler = fn;
  }

  private async spawn(def: PetDef, parent: Entity) {
    const ent = new Entity(`Wildlife_${def.kind}_${Math.floor(Math.random() * 999)}`);
    ent.setPosition(def.home[0], 0, def.home[1]);
    parent.addChild(ent);

    let loaded = false;
    if (def.url) {
      try {
        const asset = await loadContainer(this.app, def.url, `wild_${def.kind}_${def.home[0]}`);
        const mesh = instantiateGlb(asset, `WildMesh_${def.kind}`);
        const s = def.scale ?? 0.02;
        mesh.setLocalScale(s, s, s);
        mesh.setLocalEulerAngles(0, 140 + Math.random() * 40, 0);
        ent.addChild(mesh);
        loaded = true;
      } catch {
        loaded = false;
      }
    }
    if (!loaded) {
      this.buildPrimitive(ent, def);
    }

    const home = new Vec3(def.home[0], 0, def.home[1]);
    this.pets.push({
      ent,
      home,
      roam: def.roam,
      target: home.clone(),
      wait: Math.random() * 3,
      speed: def.kind === 'elephant' ? 1.1 : def.kind === 'bird' ? 2.8 : def.kind === 'cat' ? 2.2 : 1.6,
    });
  }

  private buildPrimitive(ent: Entity, def: PetDef) {
    const body = new Entity('Body');
    body.addComponent('render', { type: def.kind === 'bird' ? 'sphere' : 'capsule' });
    const [sx, sy, sz] = def.size;
    body.setLocalScale(sx, sy, sz);
    body.setLocalPosition(0, sy * 0.55, 0);
    applyColor(body, def.color);

    if (def.kind === 'elephant') {
      const trunk = new Entity('Trunk');
      trunk.addComponent('render', { type: 'cylinder' });
      trunk.setLocalScale(0.12, 0.55, 0.12);
      trunk.setLocalPosition(0, 0.55, 0.55);
      trunk.setLocalEulerAngles(55, 0, 0);
      applyColor(trunk, def.color);
      ent.addChild(trunk);
    }
    if (def.kind === 'lion') {
      const mane = new Entity('Mane');
      mane.addComponent('render', { type: 'sphere' });
      mane.setLocalScale(0.55, 0.45, 0.5);
      mane.setLocalPosition(0, 0.55, 0.25);
      applyColor(mane, [0.75, 0.5, 0.15]);
      ent.addChild(mane);
    }
    if (def.kind === 'rabbit' || def.kind === 'cat') {
      const ear = new Entity('Ear');
      ear.addComponent('render', { type: 'cylinder' });
      ear.setLocalScale(0.06, 0.22, 0.06);
      ear.setLocalPosition(0.06, sy + 0.15, -0.05);
      applyColor(ear, def.color);
      ent.addChild(ear);
    }
    if (def.kind === 'bird') {
      body.setLocalPosition(0, 1.2 + Math.random(), 0);
    }
    ent.addChild(body);
  }

  update(dt: number, _playerPos?: { x: number; y: number; z: number }) {
    const step = Math.min(dt, 0.05);
    for (const p of this.pets) {
      p.wait -= step;
      const pos = p.ent.getPosition();
      if (p.wait <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 2 + Math.random() * p.roam;
        p.target.set(
          p.home.x + Math.cos(ang) * dist,
          0,
          p.home.z + Math.sin(ang) * dist,
        );
        // Keep wildlife on the island bounds
        p.target.x = Math.max(-70, Math.min(70, p.target.x));
        p.target.z = Math.max(-80, Math.min(45, p.target.z));
        p.wait = 4 + Math.random() * 6;
      }
      const dx = p.target.x - pos.x;
      const dz = p.target.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.4) continue;
      const move = Math.min(d, p.speed * step);
      const nx = pos.x + (dx / d) * move;
      const nz = pos.z + (dz / d) * move;
      const y = this.groundSampler?.(nx, nz) ?? 0;
      p.ent.setPosition(nx, Math.max(0, y), nz);
      p.ent.setEulerAngles(0, (Math.atan2(dx, dz) * 180) / Math.PI, 0);
    }
  }
}

function applyColor(ent: Entity, rgb: [number, number, number]) {
  const mat = new StandardMaterial();
  mat.diffuse = new Color(rgb[0], rgb[1], rgb[2]);
  mat.useLighting = true;
  mat.update();
  if (ent.render?.meshInstances[0]) ent.render.meshInstances[0].material = mat;
}
