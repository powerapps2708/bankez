import { BLEND_NORMAL, Color, Entity, StandardMaterial, type Application } from 'playcanvas';

type Floater = {
  e: Entity;
  hx: number;
  hz: number;
  hy: number;
  phase: number;
  radius: number;
  speed: number;
};

/** Soft ambient life — birds + petals + golden motes scattered across the whole island. */
export class LifeAmbient {
  private readonly birds: Entity[] = [];
  private readonly petals: Floater[] = [];
  private readonly motes: Floater[] = [];
  private t = 0;
  private accum = 0;
  private px = 8;
  private pz = 6;
  private swayRoots: Entity[] = [];
  private swayPhase: number[] = [];

  constructor(
    private readonly app: Application,
    parent: Entity,
  ) {
    for (let i = 0; i < 2; i++) {
      const b = makeMote(0.12, new Color(0.22, 0.2, 0.24), 0.12);
      parent.addChild(b);
      this.birds.push(b);
    }

    // Petals across the island (kept moderate for WebGL boot)
    const petalHomes = scatterHomes(24, 0x91a2);
    for (let i = 0; i < petalHomes.length; i++) {
      const [hx, hz] = petalHomes[i]!;
      const e = makeMote(0.07, petalColor(i), 0.4);
      parent.addChild(e);
      this.petals.push({
        e,
        hx,
        hz,
        hy: 1.1 + (i % 5) * 0.15,
        phase: i * 1.37,
        radius: 2.2 + (i % 4) * 0.6,
        speed: 0.28 + (i % 3) * 0.08,
      });
    }

    // Golden whimsy dots — island-wide (moderate count so boot stays snappy)
    const moteHomes = scatterHomes(40, 0x33c1);
    for (let i = 0; i < moteHomes.length; i++) {
      const [hx, hz] = moteHomes[i]!;
      const e = makeMote(0.045 + (i % 3) * 0.012, new Color(1, 0.9, 0.65), 0.75);
      parent.addChild(e);
      this.motes.push({
        e,
        hx,
        hz,
        hy: 0.9 + (i % 6) * 0.22,
        phase: i * 0.91,
        radius: 1.4 + (i % 5) * 0.5,
        speed: 0.45 + (i % 4) * 0.12,
      });
    }
    void this.app;
  }

  registerSway(ents: Entity[]) {
    this.swayRoots = ents.slice(0, 24);
    this.swayPhase = this.swayRoots.map((_, i) => i * 0.7);
  }

  setPlayerPos(x: number, z: number) {
    this.px = x;
    this.pz = z;
  }

  update(dt: number) {
    this.t += dt;
    this.accum += dt;
    if (this.accum < 0.08) return;
    this.accum = 0;

    this.birds.forEach((b, i) => {
      b.setPosition(
        this.px + Math.sin(this.t * 0.28 + i) * 28,
        9 + Math.sin(this.t * 0.9 + i) * 1.8,
        this.pz + Math.cos(this.t * 0.22 + i * 0.7) * 24 - 8,
      );
    });

    for (const p of this.petals) {
      const ang = this.t * p.speed + p.phase;
      const drift = (this.t * 0.2 + p.phase) % 8;
      p.e.setPosition(
        p.hx + Math.sin(ang) * p.radius,
        p.hy + Math.sin(this.t * 1.1 + p.phase) * 0.35 + drift * 0.04,
        p.hz + Math.cos(ang * 0.9) * p.radius - drift * 0.15,
      );
      p.e.setLocalEulerAngles(18, this.t * 35 + p.phase * 20, 8);
    }

    for (const m of this.motes) {
      const ang = this.t * m.speed + m.phase;
      m.e.setPosition(
        m.hx + Math.sin(ang) * m.radius,
        m.hy + Math.sin(this.t * 1.5 + m.phase) * 0.4,
        m.hz + Math.cos(ang * 1.1) * m.radius,
      );
    }

    for (let i = 0; i < this.swayRoots.length; i++) {
      const e = this.swayRoots[i]!;
      const ang = Math.sin(this.t * 0.7 + this.swayPhase[i]!) * 1.8;
      const cur = e.getLocalEulerAngles();
      e.setLocalEulerAngles(ang * 0.3, cur.y, ang);
    }
  }
}

/** Deterministic scatter across the playable island. */
function scatterHomes(count: number, seed: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let s = seed >>> 0;
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const x = ((s % 1000) / 1000) * 120 - 55;
    s = (s * 1664525 + 1013904223) >>> 0;
    const z = ((s % 1000) / 1000) * 110 - 50;
    out.push([x, z]);
  }
  return out;
}

function petalColor(i: number) {
  const palette = [
    new Color(0.95, 0.7, 0.78),
    new Color(0.92, 0.82, 0.9),
    new Color(0.85, 0.72, 0.55),
    new Color(0.78, 0.85, 0.72),
  ];
  return palette[i % palette.length]!;
}

function makeMote(size: number, color: Color, emissive = 0.35) {
  const e = new Entity('Mote');
  e.addComponent('render', { type: 'sphere' });
  e.setLocalScale(size, size * 0.55, size);
  const m = new StandardMaterial();
  m.diffuse = color;
  m.emissive = color;
  m.emissiveIntensity = emissive;
  m.opacity = 0.75;
  m.blendType = BLEND_NORMAL;
  m.useLighting = false;
  m.update();
  if (e.render?.meshInstances[0]) e.render.meshInstances[0].material = m;
  return e;
}
