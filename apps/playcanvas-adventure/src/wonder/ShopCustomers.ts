import {
  ADDRESS_CLAMP_TO_EDGE,
  BLEND_NORMAL,
  Color,
  Entity,
  FILTER_LINEAR,
  PIXELFORMAT_RGBA8,
  StandardMaterial,
  Texture,
  Vec3,
  type Application,
} from 'playcanvas';
import type { IslandProgress, ShopStyle } from '../progress/IslandProgress';
import { ALL_SHOP_STYLES } from '../progress/IslandProgress';
import { createVillager } from './Villagers';
import { isLitePlay } from '../perf/litePlay';
import { BAG_LOOK } from './ShopCatalog';
import { npcSay } from './SpeechBubbles';

type ShopDoor = { style: ShopStyle; x: number; z: number };

type Shopper = {
  ent: Entity;
  bag: Entity;
  style: ShopStyle;
  waypoints: Vec3[];
  wp: number;
  wait: number;
  carrying: boolean;
  animState: 'idle' | 'walk';
  chatCd: number;
  speed: number;
  home: Vec3;
  id: number;
};

const SHOPPER_CHAT = [
  'This bag is perfect!',
  'Want to share a pastry?',
  'The shopkeeper was so kind.',
  'Shall we try the florist next?',
  'I got the last loaf!',
];

/** Roam points across the island between shop visits. */
const ROAM_SPOTS: Array<[number, number]> = [
  [6, 8],
  [24, 6],
  [10, 0],
  [28, -6],
  [4, 12],
  [20, 12],
  [32, 2],
  [8, -8],
  [14, 16],
  [22, -10],
  [-12, 20],
  [40, 20],
  [0, 36],
  [-30, 8],
  [50, -4],
  [5, -22],
  [-20, -18],
  [35, -24],
  [18, 40],
  [-8, 48],
];

/**
 * Town shoppers who walk to open shops, buy, and roam with labeled bags.
 */
export class ShopCustomers {
  private shoppers: Shopper[] = [];
  private doors: ShopDoor[] = [];
  private ready = false;
  private buyTimer = 0;
  private chatCd = 0;
  private groundSample: ((x: number, z: number) => number) | null = null;

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSample = fn;
  }

  private gy(x: number, z: number) {
    return this.groundSample ? this.groundSample(x, z) : 0;
  }

  constructor(
    private readonly app: Application,
    private readonly parent: Entity,
    private readonly progress?: IslandProgress,
  ) {}

  /** Register / update a shop door the locals can visit. */
  registerShop(style: ShopStyle, x: number, z: number) {
    const hit = this.doors.find((d) => d.style === style);
    if (hit) {
      hit.x = x;
      hit.z = z;
    } else {
      this.doors.push({ style, x, z });
    }
  }

  /** @deprecated use registerShop */
  setShopDoor(x: number, z: number) {
    const style = this.progress?.data.shopStyle ?? 'bakery';
    this.registerShop(style, x, z);
  }

  async start(count = 8) {
    if (this.ready || this.shoppers.length > 0) return;
    if (isLitePlay()) count = Math.min(count, 4);
    for (let i = 0; i < count; i++) {
      await this.spawnOne(i);
    }
    this.ready = true;
  }

  private async spawnOne(i: number) {
    const styles: ShopStyle[] = this.doors.length
      ? this.doors.map((d) => d.style)
      : ALL_SHOP_STYLES;
    const style = styles[i % styles.length]!;

    const ent = await createVillager(this.app, `Shopper_${i}`, i % 2);
    const start = this.spawnPoint(i);
    ent.setPosition(start.x, this.gy(start.x, start.z), start.z);
    this.parent.addChild(ent);

    const bag = this.makeBag(i, style);
    bag.enabled = false;
    ent.addChild(bag);

    const door = this.doorFor(style, i);
    const home = start.clone();
    this.shoppers.push({
      ent,
      bag,
      style,
      waypoints: this.buildRoute(i, home, door),
      wp: 0,
      wait: i * 1.1,
      carrying: false,
      animState: 'idle',
      chatCd: 3 + i,
      speed: 1.9 + (i % 4) * 0.1,
      home,
      id: i,
    });
  }

  private buildRoute(i: number, home: Vec3, door: { x: number; z: number }): Vec3[] {
    const a = ROAM_SPOTS[(i * 3) % ROAM_SPOTS.length]!;
    const b = ROAM_SPOTS[(i * 3 + 7) % ROAM_SPOTS.length]!;
    const c = ROAM_SPOTS[(i * 5 + 11) % ROAM_SPOTS.length]!;
    const pts = [
      home.clone(),
      new Vec3(a[0], 0, a[1]),
      new Vec3(door.x + (i % 2 === 0 ? -2.4 : 2.4), 0, door.z + 5),
      new Vec3(door.x, 0, door.z + 1.0),
      new Vec3(door.x + (i % 2 === 0 ? 3 : -3), 0, door.z + 6),
      new Vec3(b[0], 0, b[1]),
      new Vec3(c[0], 0, c[1]),
      new Vec3(home.x + (i % 2 === 0 ? 10 : -10), 0, home.z - 6),
      home.clone(),
    ];
    for (const p of pts) p.y = this.gy(p.x, p.z);
    return pts;
  }

  private doorFor(style: ShopStyle, i: number) {
    const hit = this.doors.find((d) => d.style === style);
    if (hit) return hit;
    return { style, x: 18 + (i % 3) * 2, z: -4 };
  }

  private makeBag(i: number, style: ShopStyle) {
    const look = BAG_LOOK[style];
    const bag = new Entity(`Bag_${style}_${i}`);
    bag.setLocalPosition(0.32, 0.72, 0.08);

    const body = new Entity('BagBody');
    body.addComponent('render', { type: 'box' });
    body.setLocalScale(0.28, 0.34, 0.14);
    applyMat(body, softBag(...look.rgb));
    bag.addChild(body);

    const handle = new Entity('Handle');
    handle.addComponent('render', { type: 'box' });
    handle.setLocalScale(0.18, 0.04, 0.04);
    handle.setLocalPosition(0, 0.22, 0);
    applyMat(handle, softBag(look.rgb[0] * 0.85, look.rgb[1] * 0.85, look.rgb[2] * 0.85));
    bag.addChild(handle);

    const face = new Entity('Label');
    face.addComponent('render', { type: 'box' });
    face.setLocalScale(0.24, 0.16, 0.02);
    face.setLocalPosition(0, 0.02, -0.08);
    applyMat(face, makeBagLabel(this.app, look.label, look.rgb));
    bag.addChild(face);

    return bag;
  }

  private spawnPoint(i: number) {
    const s = ROAM_SPOTS[i % ROAM_SPOTS.length]!;
    return new Vec3(s[0], this.gy(s[0], s[1]), s[1]);
  }

  update(dt: number) {
    if (!this.ready) return;
    const stepDt = Math.min(dt, 0.05);
    this.chatCd = Math.max(0, this.chatCd - stepDt);

    this.buyTimer += stepDt;
    if (this.buyTimer > 18 && this.doors.length && this.progress) {
      this.buyTimer = 0;
      this.progress.addCoins(2);
    }

    for (const s of this.shoppers) {
      s.chatCd -= stepDt;
      const door = this.doors.find((d) => d.style === s.style);
      // Keep shop approach waypoints (indices 2–3) pointed at the live door
      if (door && s.waypoints[3] && s.waypoints[2]) {
        s.waypoints[3].x = door.x;
        s.waypoints[3].z = door.z + 1.0;
        s.waypoints[2].x = door.x + (s.id % 2 === 0 ? -2.4 : 2.4);
        s.waypoints[2].z = door.z + 5;
      }

      s.wait -= stepDt;
      if (s.wait > 0) {
        this.setAnim(s, 'idle');
        continue;
      }
      const target = s.waypoints[(s.wp + 1) % s.waypoints.length]!;
      const pos = s.ent.getPosition();
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.5) {
        s.wp = (s.wp + 1) % s.waypoints.length;
        if (s.wp === 4) {
          s.carrying = true;
          s.bag.enabled = true;
          if (this.progress) this.progress.addCoins(1);
          if (Math.random() < 0.55) {
            npcSay(s.ent, `Got something from the ${BAG_LOOK[s.style].label.toLowerCase()}!`, 2400);
          }
        }
        if (s.wp === 0) {
          s.carrying = false;
          s.bag.enabled = false;
          const nextDoor = this.doorFor(s.style, s.id);
          s.waypoints = this.buildRoute(s.id + ((Math.random() * 9) | 0), s.home, nextDoor);
        }
        s.wait = s.wp === 4 ? 1.5 : 0.7 + Math.random() * 1.6;
        this.setAnim(s, 'idle');
        continue;
      }
      const step = Math.min(d, s.speed * stepDt);
      const nx = pos.x + (dx / d) * step;
      const nz = pos.z + (dz / d) * step;
      s.ent.setPosition(nx, this.gy(nx, nz), nz);
      s.ent.setEulerAngles(0, (Math.atan2(dx, dz) * 180) / Math.PI, 0);
      this.setAnim(s, 'walk');
    }

    if (this.chatCd <= 0) this.tryShopperChat();
  }

  private tryShopperChat() {
    for (let i = 0; i < this.shoppers.length; i++) {
      const a = this.shoppers[i]!;
      if (a.chatCd > 0 || a.wait <= 0) continue;
      const ap = a.ent.getPosition();
      for (let j = i + 1; j < this.shoppers.length; j++) {
        const b = this.shoppers[j]!;
        if (b.chatCd > 0 || b.wait <= 0) continue;
        const bp = b.ent.getPosition();
        if (Math.hypot(ap.x - bp.x, ap.z - bp.z) > 2.4) continue;
        a.ent.setEulerAngles(0, (Math.atan2(bp.x - ap.x, bp.z - ap.z) * 180) / Math.PI, 0);
        b.ent.setEulerAngles(0, (Math.atan2(ap.x - bp.x, ap.z - bp.z) * 180) / Math.PI, 0);
        a.wait = Math.max(a.wait, 2.2);
        b.wait = Math.max(b.wait, 2.2);
        a.chatCd = 14;
        b.chatCd = 14;
        this.chatCd = 5;
        npcSay(a.ent, SHOPPER_CHAT[(i + j) % SHOPPER_CHAT.length]!, 2800);
        return;
      }
    }
  }

  private setAnim(s: Shopper, name: 'idle' | 'walk') {
    if (s.animState === name) return;
    s.animState = name;
    const mesh = (s.ent as Entity & { _npcMesh?: Entity })._npcMesh;
    if (!mesh?.anim?.baseLayer) return;
    try {
      mesh.anim.baseLayer.transition(name, 0.15);
    } catch {
      /* ignore */
    }
  }
}

function softBag(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.emissive = new Color(r * 0.25, g * 0.25, b * 0.25);
  m.emissiveIntensity = 0.35;
  m.useLighting = false;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}

function makeBagLabel(app: Application, label: string, rgb: [number, number, number]) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = `rgb(${Math.floor(rgb[0] * 255)},${Math.floor(rgb[1] * 255)},${Math.floor(rgb[2] * 255)})`;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#fffef8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(label, 128, 64);

  const tex = new Texture(app.graphicsDevice, {
    width: 256,
    height: 128,
    format: PIXELFORMAT_RGBA8,
    magFilter: FILTER_LINEAR,
    minFilter: FILTER_LINEAR,
    addressU: ADDRESS_CLAMP_TO_EDGE,
    addressV: ADDRESS_CLAMP_TO_EDGE,
  });
  tex.setSource(c);
  const mat = new StandardMaterial();
  mat.diffuseMap = tex;
  mat.emissiveMap = tex;
  mat.emissive = new Color(0.45, 0.4, 0.35);
  mat.useLighting = false;
  mat.blendType = BLEND_NORMAL;
  mat.update();
  return mat;
}
