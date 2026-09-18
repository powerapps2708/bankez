import { BLEND_NORMAL, Color, Entity, StandardMaterial, type Application } from 'playcanvas';

/**
 * Light–moderate rainy atmosphere: streaks, puddles, mist, lightning flashes.
 * Keeps the scene bright/readable — cool rain + warm lanterns elsewhere.
 */
export class RainSystem {
  private readonly app: Application;
  private readonly root: Entity;
  private readonly drops: Entity[] = [];
  private readonly puddles: Entity[] = [];
  private readonly mist: Entity[] = [];
  private follow: Entity | null = null;
  private thunderTimer = 8;
  private flash = 0;
  private fillLight: Entity | null = null;
  private windPhase = 0;
  private windTargets: Entity[] = [];

  constructor(app: Application, parent: Entity) {
    this.app = app;
    this.root = new Entity('RainSystem');
    parent.addChild(this.root);
    this.buildDrops();
    this.buildPuddles();
    this.buildMist();
    this.tuneSky();
  }

  setFollow(target: Entity) {
    this.follow = target;
  }

  addWindTarget(ent: Entity) {
    this.windTargets.push(ent);
  }

  private tuneSky() {
    this.app.scene.fog.color = new Color(0.55, 0.62, 0.7);
    this.app.scene.fog.start = 22;
    this.app.scene.fog.end = 105;
    this.app.scene.ambientLight = new Color(0.38, 0.44, 0.52);
    this.app.scene.exposure = 1.05;

    this.fillLight = new Entity('RainFill');
    this.fillLight.addComponent('light', {
      type: 'directional',
      color: new Color(0.7, 0.78, 0.9),
      intensity: 0.35,
      castShadows: false,
    });
    this.fillLight.setEulerAngles(50, -20, 0);
    this.app.root.addChild(this.fillLight);
  }

  private buildDrops() {
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.7, 0.78, 0.9);
    mat.emissive = new Color(0.35, 0.42, 0.55);
    mat.opacity = 0.48;
    mat.blendType = BLEND_NORMAL;
    mat.useLighting = false;
    mat.update();

    for (let i = 0; i < 220; i++) {
      const d = new Entity(`RainDrop_${i}`);
      d.addComponent('render', { type: 'box' });
      d.setLocalScale(0.04, 0.7 + Math.random() * 0.35, 0.04);
      const mi = d.render?.meshInstances?.[0];
      if (mi) mi.material = mat;
      // stash velocity in name tag via userData-like fields on entity
      (d as Entity & { _vy?: number; _ox?: number; _oz?: number })._vy = 14 + Math.random() * 10;
      (d as Entity & { _ox?: number })._ox = (Math.random() - 0.5) * 36;
      (d as Entity & { _oz?: number })._oz = (Math.random() - 0.5) * 36;
      d.setPosition((Math.random() - 0.5) * 36, Math.random() * 18, (Math.random() - 0.5) * 36);
      this.root.addChild(d);
      this.drops.push(d);
    }
  }

  private buildPuddles() {
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.25, 0.35, 0.42);
    mat.specular = new Color(0.55, 0.6, 0.65);
    mat.shininess = 90;
    mat.opacity = 0.55;
    mat.blendType = BLEND_NORMAL;
    mat.emissive = new Color(0.08, 0.1, 0.12);
    mat.useLighting = true;
    mat.update();

    const spots: Array<[number, number, number]> = [
      [2, 0.04, 10],
      [-3, 0.04, 6],
      [1.5, 0.04, -8],
      [-5, 0.04, -12],
      [4, 0.04, -18],
      [-8, 0.04, -26],
      [0, 0.04, -32],
      [10, 0.04, 4],
      [-12, 0.04, -4],
      [6, 0.04, -40],
    ];
    spots.forEach(([x, y, z], i) => {
      const p = new Entity(`Puddle_${i}`);
      p.addComponent('render', { type: 'cylinder' });
      const s = 0.7 + (i % 3) * 0.35;
      p.setLocalScale(s, 0.02, s * 0.75);
      p.setPosition(x, y, z);
      const mi = p.render?.meshInstances?.[0];
      if (mi) mi.material = mat;
      this.root.addChild(p);
      this.puddles.push(p);
    });
  }

  private buildMist() {
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.82, 0.86, 0.9);
    mat.opacity = 0.14;
    mat.blendType = BLEND_NORMAL;
    mat.emissive = new Color(0.35, 0.4, 0.45);
    mat.useLighting = false;
    mat.update();
    for (let i = 0; i < 10; i++) {
      const m = new Entity(`RainMist_${i}`);
      m.addComponent('render', { type: 'sphere' });
      const s = 2 + (i % 4) * 0.6;
      m.setLocalScale(s, s * 0.55, s);
      m.setPosition(-4 + (i % 5) * 1.2, 2 + (i % 3) * 0.5, -48 + Math.floor(i / 5) * 2);
      const mi = m.render?.meshInstances?.[0];
      if (mi) mi.material = mat;
      this.root.addChild(m);
      this.mist.push(m);
    }
  }

  update(dt: number) {
    const origin = this.follow?.getPosition() ?? { x: 0, y: 0, z: 0 };
    for (const d of this.drops) {
      const drop = d as Entity & { _vy?: number; _ox?: number; _oz?: number };
      const pos = d.getPosition();
      let y = pos.y - (drop._vy ?? 16) * dt;
      if (y < 0.2) {
        y = 10 + Math.random() * 10;
        drop._ox = (Math.random() - 0.5) * 40;
        drop._oz = (Math.random() - 0.5) * 40;
      }
      // Wind drift
      d.setPosition(origin.x + (drop._ox ?? 0) - dt * 2.5, y, origin.z + (drop._oz ?? 0));
    }

    // Puddle ripple (scale pulse)
    const t = performance.now() * 0.001;
    this.puddles.forEach((p, i) => {
      const base = 0.7 + (i % 3) * 0.35;
      const pulse = 1 + Math.sin(t * 3 + i) * 0.04;
      p.setLocalScale(base * pulse, 0.02, base * 0.75 * pulse);
    });

    // Mist drift near falls
    this.mist.forEach((m, i) => {
      const pos = m.getPosition();
      m.setPosition(pos.x + Math.sin(t + i) * 0.01, pos.y + Math.sin(t * 0.7 + i) * 0.008, pos.z);
    });

    // Subtle vegetation wind
    this.windPhase += dt;
    for (let i = 0; i < this.windTargets.length; i++) {
      const e = this.windTargets[i];
      const sway = Math.sin(this.windPhase * 1.4 + i * 0.7) * 2.2;
      const euler = e.getEulerAngles();
      e.setEulerAngles(euler.x, euler.y, sway);
    }

    // Distant thunder / lightning
    this.thunderTimer -= dt;
    if (this.flash > 0) {
      this.flash -= dt;
      if (this.fillLight?.light) {
        this.fillLight.light.intensity = 0.35 + this.flash * 4;
      }
    } else if (this.fillLight?.light) {
      this.fillLight.light.intensity = 0.35;
    }
    if (this.thunderTimer <= 0) {
      this.flash = 0.18;
      this.thunderTimer = 9 + Math.random() * 14;
    }
  }
}
