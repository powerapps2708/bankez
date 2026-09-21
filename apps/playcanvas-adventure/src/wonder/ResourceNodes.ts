import { Color, Entity } from 'playcanvas';
import { getAudio } from '../audio/AudioManager';
import type { InteractSystem } from '../interact/InteractSystem';
import type { IslandProgress } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { N, V } from '../world/AssetLibrary';
import type { CollisionWorld } from '../world/CollisionWorld';
import { floatGatherPopup, sparkBurst } from './Juice';
import { flashResource, whisper } from './Whisper';

export type ResourceKind = 'wood' | 'stone' | 'flowers';

export type NodeSpec = {
  id: string;
  kind: ResourceKind;
  amount: number;
  position: [number, number, number];
  prompt: string;
  respawn?: number;
};

type LiveNode = {
  spec: NodeSpec;
  group: Entity;
  depleted: boolean;
  respawnIn: number;
  /** Optional existing world mesh to hide/show on gather (decorative props). */
  worldMeshName?: string;
};

const DEFAULT_RESPAWN: Record<ResourceKind, number> = {
  wood: 38,
  stone: 48,
  flowers: 22,
};

/**
 * Gatherable world resources that hide on pickup and regrow over time.
 * Also hooks decorative flower / rock / crate meshes already in the scene.
 */
export class ResourceField {

  private groundSample: ((x: number, z: number) => number) | null = null;

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSample = fn;
  }

  private gy(x: number, z: number, lift = 0) {
    return (this.groundSample ? this.groundSample(x, z) : 0) + lift;
  }
  private readonly nodes: LiveNode[] = [];
  private whisperCool = 0;
  private boundNames = new Set<string>();

  constructor(
    private readonly lib: AssetLibrary,
    private readonly root: Entity,
    private readonly collisions: CollisionWorld,
    private readonly interacts: InteractSystem,
    private readonly progress: IslandProgress,
  ) {}

  async init(specs: NodeSpec[]) {
    for (let i = 0; i < specs.length; i++) {
      await this.spawnOne(specs[i]!);
      if (i % 5 === 4) await yieldFrame();
    }
  }

  /** Walk the island and make every flower / stone / wood prop collectable. */
  bindWorldDressing(root: Entity = this.root) {
    const stack: Entity[] = [root];
    while (stack.length) {
      const ent = stack.pop()!;
      for (const c of ent.children) stack.push(c as Entity);
      const kind = classifyDressing(ent.name);
      if (!kind) continue;
      if (this.boundNames.has(ent.name)) continue;
      const p = ent.getPosition();
      this.registerWorldProp(`dress_${ent.name}`, kind, p.x, p.z, kind === 'flowers' ? 1 : 2, ent.name);
    }
  }

  /** @deprecated use registerWorldProp */
  registerWorldFlower(id: string, x: number, z: number, amount = 1) {
    const mesh = id.startsWith('pluck_') ? id.slice(6) : id;
    this.registerWorldProp(id, 'flowers', x, z, amount, mesh);
  }

  /** Make an already-spawned decorative mesh gatherable. */
  registerWorldProp(
    id: string,
    kind: ResourceKind,
    x: number,
    z: number,
    amount = 1,
    worldMeshName?: string,
  ) {
    if (this.nodes.some((n) => n.spec.id === id)) return;
    if (worldMeshName) {
      if (this.boundNames.has(worldMeshName)) return;
      this.boundNames.add(worldMeshName);
    }

    const group = new Entity(`DressRes_${id}`);
    group.setPosition(x, this.gy(x, z), z);
    this.root.addChild(group);

    const prompt =
      kind === 'wood' ? 'Gather wood' : kind === 'stone' ? 'Gather stone' : 'Pick flowers';
    const live: LiveNode = {
      spec: {
        id,
        kind,
        amount,
        position: [x, 0, z],
        prompt,
        respawn: DEFAULT_RESPAWN[kind],
      },
      group,
      depleted: false,
      respawnIn: 0,
      worldMeshName,
    };
    this.nodes.push(live);

    this.interacts.add({
      id,
      kind: 'pickup',
      prompt,
      position: { x, y: 0.55, z },
      radius: 2.7,
      once: false,
      onActivate: () => this.gather(live),
    });
  }

  update(dt: number) {
    this.whisperCool = Math.max(0, this.whisperCool - dt);
    for (const n of this.nodes) {
      if (!n.depleted) continue;
      n.respawnIn -= dt;
      if (n.respawnIn > 0) continue;
      this.restore(n);
    }
  }

  private async spawnOne(spec: NodeSpec) {
    const group = new Entity(`ResGroup_${spec.id}`);
    group.setPosition(spec.position[0], this.gy(spec.position[0], spec.position[2]), spec.position[2]);
    this.root.addChild(group);

    if (spec.kind === 'wood') {
      await this.lib.spawn(V('Prop_Crate'), `Res_${spec.id}`, [0, 0, 0], {
        parent: group,
        scale: 0.55,
        rotationY: (spec.position[0] * 17) % 360,
      });
      await this.lib.spawn(V('Prop_Crate'), `Res_${spec.id}_b`, [0.35, 0, 0.2], {
        parent: group,
        scale: 0.45,
        rotationY: 40,
      });
    } else if (spec.kind === 'stone') {
      await this.lib.spawn(N('Rock_Medium_1'), `Res_${spec.id}`, [0, 0, 0], {
        parent: group,
        scale: 0.85,
        rotationY: 25,
      });
      this.collisions.addBox(`rescol_${spec.id}`, spec.position[0], spec.position[2], 0.4, 0.4);
    } else {
      const flower =
        (spec.position[0] + spec.position[2]) % 2 === 0 ? N('Flower_3_Group') : N('Flower_4_Group');
      await this.lib.spawn(flower, `Res_${spec.id}`, [0, 0, 0], {
        parent: group,
        scale: 1.35,
      });
    }

    const live: LiveNode = { spec, group, depleted: false, respawnIn: 0 };
    this.nodes.push(live);

    this.interacts.add({
      id: spec.id,
      kind: 'pickup',
      prompt: spec.prompt,
      position: { x: spec.position[0], y: 0.6, z: spec.position[2] },
      radius: 2.4,
      once: false,
      onActivate: () => this.gather(live),
    });
  }

  private worldMesh(n: LiveNode): Entity | null {
    if (!n.worldMeshName) return null;
    return (this.root.findByName(n.worldMeshName) as Entity | null) ?? null;
  }

  private gather(n: LiveNode) {
    if (n.depleted) return;
    n.depleted = true;
    n.respawnIn = n.spec.respawn ?? DEFAULT_RESPAWN[n.spec.kind];
    n.group.enabled = false;
    const mesh = this.worldMesh(n);
    if (mesh) mesh.enabled = false;
    this.collisions.removeById(`rescol_${n.spec.id}`);

    const it = this.interacts.items.find((x) => x.id === n.spec.id);
    if (it) it.consumed = true;

    this.progress.addResource(n.spec.kind, n.spec.amount);
    const label = n.spec.kind === 'wood' ? 'wood' : n.spec.kind === 'stone' ? 'stone' : 'flowers';
    getAudio()?.playGather();
    floatGatherPopup(label, n.spec.amount);
    flashResource(label);
    sparkBurst(
      this.lib.app,
      this.root,
      n.spec.position[0],
      1.1,
      n.spec.position[2],
      n.spec.kind === 'flowers'
        ? new Color(1, 0.7, 0.85)
        : n.spec.kind === 'wood'
          ? new Color(0.85, 0.7, 0.4)
          : new Color(0.75, 0.78, 0.85),
    );
    whisper(`Gathered ${n.spec.amount} ${label}.`, 2200);
  }

  private restore(n: LiveNode) {
    n.depleted = false;
    n.respawnIn = 0;
    n.group.enabled = true;
    const mesh = this.worldMesh(n);
    if (mesh) mesh.enabled = true;
    if (n.spec.kind === 'stone' && !n.worldMeshName) {
      this.collisions.addBox(`rescol_${n.spec.id}`, n.spec.position[0], n.spec.position[2], 0.4, 0.4);
    }
    const it = this.interacts.items.find((x) => x.id === n.spec.id);
    if (it) it.consumed = false;

    if (this.whisperCool <= 0) {
      this.whisperCool = 8;
      const label = n.spec.kind === 'wood' ? 'Wood' : n.spec.kind === 'stone' ? 'Stone' : 'Flowers';
      whisper(`${label} grew back somewhere on the island.`);
    }
  }
}

/**
 * Classify decorative entity names into gather kinds.
 * Skips path pebbles, shop interiors, and already-spawned Res_ nodes.
 */
function classifyDressing(name: string): ResourceKind | null {
  if (!name) return null;
  if (
    name.startsWith('Res_') ||
    name.startsWith('ResGroup_') ||
    name.startsWith('DressRes_') ||
    name.startsWith('PluckFlower_')
  ) {
    return null;
  }
  // Paths / cliffs / water rocks — not pickups
  if (
    /RockPath|PathPebble|TPath_|Cliff|Cave|Falls|Shore_|RiverRock|Bridge|Gate|Hedge|Lantern|Bench|Stall|Fountain|Tree|Pine|Bush|Grass|Fern|Mushroom|Wagon|Fence/i.test(
      name,
    )
  ) {
    return null;
  }
  // Shop / lot / garden interior props (short or themed names)
  if (
    /^(c\d+|m\d+|gp\d+|g\d+|gv\d+|v\d+|fy\d+|A|B|C\d*|Toys\d*|Bloom[A-Z]?|Cakes|Bread|LoafA|Pastries|Goods[A-C]|YardFl|RivFl|OutFl|LotFl|veg_crate_[ab]|crate)$/i.test(
      name,
    )
  ) {
    return null;
  }
  if (/^MarketCrate_\d/.test(name)) return null;

  if (
    /Flower|AveFl|EastFl|HomeFlower|FoxClearing|ClearingFlower|FarmFlower|MtFlora/i.test(name)
  ) {
    if (name.startsWith('MtFlora_')) {
      const idx = Number(name.split('_')[1]);
      // placeMountainFlora: flowers only when i % 3 === 1
      if (!Number.isFinite(idx) || idx % 3 !== 1) return null;
    }
    return 'flowers';
  }

  if (/CountryRock|SummitRock|MtAccent|ClearingRock/i.test(name)) return 'stone';

  if (name === 'MarketCrate') return 'wood';

  return null;
}

/** Spacious resource map — plenty to gather across the whole island. */
export function buildIslandResourceSpecs(): NodeSpec[] {
  const out: NodeSpec[] = [];
  let i = 0;

  const add = (kind: ResourceKind, x: number, z: number, amount = 2) => {
    const prompt = kind === 'wood' ? 'Gather wood' : kind === 'stone' ? 'Gather stone' : 'Pick flowers';
    out.push({
      id: `${kind}_${i++}`,
      kind,
      amount,
      position: [x, 0, z],
      prompt,
    });
  };

  const woods: Array<[number, number]> = [
    [-22, -6],
    [-12, -24],
    [-26, -40],
    [-36, 12],
    [-40, -18],
    [-30, 20],
    [-48, 6],
    [-32, -34],
    [-44, -42],
    [14, -36],
    [8, -48],
    [20, -28],
    [36, -36],
    [5, -55],
    [-15, -52],
    [30, -50],
    [24, -16],
    [-4, -32],
    [40, -12],
    [48, -4],
    // Extra piles around town edges + north / east
    [26, 18],
    [-16, 24],
    [50, 14],
    [-52, -12],
    [62, -20],
    [8, 50],
    [-24, 48],
    [34, 40],
    [-8, -58],
    [44, -44],
  ];
  for (const [x, z] of woods) add('wood', x, z, 2);

  const stones: Array<[number, number]> = [
    [8, -18],
    [-10, -46],
    [16, -44],
    [30, -22],
    [4, -52],
    [-42, 2],
    [12, -30],
    [-34, -28],
    [-20, -50],
    [44, -6],
    [58, -32],
    [-50, 22],
    [22, 52],
    [-30, 44],
    [66, 8],
    [0, -60],
    [38, -48],
    [-18, -14],
  ];
  for (const [x, z] of stones) add('stone', x, z, 2);

  const flowers: Array<[number, number]> = [
    [-20, 18],
    [-32, 16],
    [-14, -8],
    [-8, -34],
    [10, -40],
    [-24, -32],
    [28, -30],
    [-38, 8],
    [34, -18],
    [0, -20],
    [-28, -10],
    [18, -24],
    [40, -30],
    [6, -38],
    [-36, -22],
    [48, -22],
    [-6, 34],
    [10, 44],
    [-22, 38],
    [30, 30],
    [64, -16],
    [-46, 14],
    [16, -56],
    [-12, 52],
  ];
  for (const [x, z] of flowers) add('flowers', x, z, 2);

  return out;
}

function yieldFrame() {
  return new Promise<void>((r) => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => r());
    else setTimeout(r, 0);
  });
}
