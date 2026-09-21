import { BLEND_NORMAL, Color, Entity, FOG_NONE, FOG_LINEAR, StandardMaterial, type Application } from 'playcanvas';

/**
 * Cozy Magical Storybook day cycle —
 * golden-hour sun, lavender shadow fill, peach/lavender haze.
 */
export class DayNight {
  private t = 0.16; // start in soft morning gold
  private readonly sun: Entity;
  private readonly fill: Entity;
  private readonly moonGlow: Entity;
  private readonly fireflies: Entity[] = [];
  private fireflyHomes: Array<[number, number, number]> = [];
  private readonly lanternLights: Entity[] = [];
  private readonly scratch = {
    // Soft orange-pink key · lavender fill · peach haze
    sunDay: new Color(1.0, 0.82, 0.58),
    sunDusk: new Color(1.0, 0.55, 0.36),
    sunNight: new Color(0.42, 0.4, 0.62),
    sunDawn: new Color(1.0, 0.86, 0.7),
    ambDay: new Color(0.5, 0.46, 0.48),
    ambDusk: new Color(0.42, 0.34, 0.36),
    ambNight: new Color(0.16, 0.15, 0.28),
    ambDawn: new Color(0.46, 0.42, 0.46),
    fogDay: new Color(0.72, 0.8, 0.86),
    fogDusk: new Color(0.7, 0.58, 0.52),
    fogNight: new Color(0.12, 0.12, 0.2),
    fogDawn: new Color(0.7, 0.78, 0.84),
    curSun: new Color(1.0, 0.82, 0.58),
    curAmb: new Color(0.5, 0.46, 0.48),
    curFog: new Color(0.72, 0.8, 0.86),
  };
  private tickAccum = 0;
  private playerX = 0;
  private playerZ = 0;
  private onMountain = false;
  private lite = false;
  private mobileQuality = false;
  private liteAccum = 0;
  private fireflyStride = 1;
  private fogStartScale = 1;
  private fogEndScale = 1;

  constructor(
    private readonly app: Application,
    parent: Entity,
  ) {
    this.sun = new Entity('WonderSun');
    this.sun.addComponent('light', {
      type: 'directional',
      color: new Color(1.0, 0.78, 0.55),
      intensity: 0.92,
      castShadows: false,
    });
    this.sun.setEulerAngles(34, -40, 0);
    this.app.root.addChild(this.sun);

    // Cool lavender fill in shadow tones — reads magical, not harsh
    this.fill = new Entity('WonderFill');
    this.fill.addComponent('light', {
      type: 'directional',
      color: new Color(0.58, 0.55, 0.78),
      intensity: 0.42,
      castShadows: false,
    });
    this.fill.setEulerAngles(18, 145, 0);
    this.app.root.addChild(this.fill);

    this.moonGlow = new Entity('MoonGlow');
    this.moonGlow.addComponent('light', {
      type: 'directional',
      color: new Color(0.55, 0.58, 0.9),
      intensity: 0,
      castShadows: false,
    });
    this.moonGlow.setEulerAngles(55, 20, 0);
    this.app.root.addChild(this.moonGlow);

    // Island-wide whimsy dots (not locked to the player)
    this.fireflyHomes = [];
    const FLY_N = 28;
    for (let i = 0; i < FLY_N; i++) {
      const f = glowMote(i % 2 === 0 ? 0.08 : 0.055, new Color(1, 0.88, 0.55), 0.85);
      parent.addChild(f);
      this.fireflies.push(f);
      const a = (i / FLY_N) * Math.PI * 2;
      const r = 8 + (i % 11) * 6.5;
      this.fireflyHomes.push([
        Math.cos(a) * r + ((i * 17) % 15) - 7,
        0.9 + (i % 6) * 0.22,
        Math.sin(a * 1.3) * r * 0.9 + ((i * 13) % 13) - 6,
      ]);
    }

    this.app.scene.ambientLight = this.scratch.ambDay.clone();
    this.app.scene.exposure = 1.18;
    if (this.app.scene.fog) {
      this.app.scene.fog.type = FOG_LINEAR;
      this.app.scene.fog.color.copy(this.scratch.fogDay);
      this.app.scene.fog.start = 55;
      this.app.scene.fog.end = 240;
    }
    void parent;
  }

  registerLantern(light: Entity) {
    if (this.lite && !this.mobileQuality) {
      light.enabled = false;
      return;
    }
    this.lanternLights.push(light);
  }

  /**
   * Legacy hard lite — kills atmosphere. Prefer enableMobileQuality.
   * Kept for callers that still need extreme thermal savings.
   */
  enableLiteMode() {
    this.lite = true;
    this.mobileQuality = false;
    this.fill.enabled = false;
    this.moonGlow.enabled = false;
    for (const f of this.fireflies) f.enabled = false;
    this.app.scene.fog.type = FOG_NONE;
    this.app.scene.exposure = 1.1;
    if (this.sun.light) this.sun.light.castShadows = false;
  }

  /**
   * Phone presentation: keep fog, fill, moon, particles; use soft low-res shadows.
   * Does not strip the magical look — only trims fill-rate where needed.
   */
  enableMobileQuality(opts: {
    softShadows?: boolean;
    shadowResolution?: number;
    shadowDistance?: number;
    fireflyStride?: number;
    fogStartScale?: number;
    fogEndScale?: number;
  } = {}) {
    this.lite = false;
    this.mobileQuality = true;
    this.fireflyStride = Math.max(1, opts.fireflyStride ?? 2);
    this.fogStartScale = opts.fogStartScale ?? 0.85;
    this.fogEndScale = opts.fogEndScale ?? 0.78;

    this.fill.enabled = true;
    this.moonGlow.enabled = true;
    for (let i = 0; i < this.fireflies.length; i++) {
      this.fireflies[i]!.enabled = i % this.fireflyStride === 0;
    }

    this.app.scene.fog.type = FOG_LINEAR;
    this.app.scene.fog.start = 55 * this.fogStartScale;
    this.app.scene.fog.end = 240 * this.fogEndScale;
    this.app.scene.exposure = 1.14;

    if (this.sun.light) {
      const soft = opts.softShadows !== false;
      this.sun.light.castShadows = soft;
      if (soft) {
        this.sun.light.shadowResolution = opts.shadowResolution ?? 1024;
        this.sun.light.shadowDistance = opts.shadowDistance ?? 48;
        this.sun.light.shadowBias = 0.35;
        this.sun.light.normalOffsetBias = 0.08;
      }
    }
  }

  /** Desktop soft shadows — full quality. */
  enableDesktopShadows(opts: { shadowResolution?: number; shadowDistance?: number } = {}) {
    if (!this.sun.light) return;
    this.sun.light.castShadows = true;
    this.sun.light.shadowResolution = opts.shadowResolution ?? 2048;
    this.sun.light.shadowDistance = opts.shadowDistance ?? 90;
    this.sun.light.shadowBias = 0.28;
    this.sun.light.normalOffsetBias = 0.06;
  }

  setPlayerPos(x: number, z: number, climbHeight = 0) {
    this.playerX = x;
    this.playerZ = z;
    this.onMountain = climbHeight > 4;
  }

  get phase() {
    return this.t;
  }

  get isNight() {
    return this.t > 0.62 && this.t < 0.92;
  }

  get isDusk() {
    return this.t >= 0.45 && this.t < 0.62;
  }

  update(dt: number) {
    this.t = (this.t + dt / 480) % 1; // ~8 min day — calm
    this.tickAccum += dt;

    if (this.lite) {
      this.liteAccum += dt;
      if (this.liteAccum < 0.25) return;
      this.liteAccum = 0;
    } else if (this.mobileQuality) {
      this.liteAccum += dt;
      if (this.liteAccum < 0.05) return;
      this.liteAccum = 0;
    }

    const day = this.t < 0.45;
    const dusk = this.t >= 0.45 && this.t < 0.62;
    const night = this.t >= 0.62 && this.t < 0.92;

    const sunT = day
      ? this.scratch.sunDay
      : dusk
        ? this.scratch.sunDusk
        : night
          ? this.scratch.sunNight
          : this.scratch.sunDawn;
    const ambT = day
      ? this.scratch.ambDay
      : dusk
        ? this.scratch.ambDusk
        : night
          ? this.scratch.ambNight
          : this.scratch.ambDawn;
    const fogT = day
      ? this.scratch.fogDay
      : dusk
        ? this.scratch.fogDusk
        : night
          ? this.scratch.fogNight
          : this.scratch.fogDawn;

    const blend = this.lite ? 1 : Math.min(1, dt * (this.mobileQuality ? 2.2 : 1.6));
    lerpColor(this.scratch.curSun, sunT, blend);
    lerpColor(this.scratch.curAmb, ambT, blend);
    lerpColor(this.scratch.curFog, fogT, blend);

    if (this.sun.light) {
      this.sun.light.color.copy(this.scratch.curSun);
      if (day) {
        this.sun.light.intensity = this.lite ? 1.05 : 0.92;
        if (!this.lite) this.sun.setEulerAngles(30 + this.t * 28, -40, 0);
      } else if (dusk) {
        const k = (this.t - 0.45) / 0.17;
        this.sun.light.intensity = 0.92 * (1 - k) + 0.2 * k;
        if (!this.lite) this.sun.setEulerAngles(58 + k * 18, -52, 0);
      } else if (night) {
        this.sun.light.intensity = this.lite ? 0.32 : 0.06;
      } else {
        const k = (this.t - 0.92) / 0.08;
        this.sun.light.intensity = 0.1 + k * 0.82;
      }
    }

    if (!this.lite) {
      if (this.fill.light) this.fill.light.intensity = night ? 0.18 : dusk ? 0.28 : 0.42;
      if (this.moonGlow.light) this.moonGlow.light.intensity = night ? 0.55 : dusk ? 0.2 : 0.04;
    }
    this.app.scene.ambientLight.copy(this.scratch.curAmb);
    this.app.scene.exposure = this.lite
      ? night
        ? 1.02
        : 1.1
      : this.mobileQuality
        ? night
          ? 1.0
          : dusk
            ? 1.08
            : 1.14
        : night
          ? 0.98
          : dusk
            ? 1.08
            : 1.18;

    if (!this.lite) {
      const fog = this.app.scene.fog;
      if (fog) {
        fog.color.copy(this.scratch.curFog);
        const startBase = night ? 36 : dusk ? 48 : this.onMountain ? 70 : 55;
        const endBase = night ? 180 : dusk ? 220 : this.onMountain ? 280 : 240;
        fog.start = startBase * this.fogStartScale;
        fog.end = endBase * this.fogEndScale;
      }
    }

    if (this.lite) return;
    if (this.tickAccum < (this.mobileQuality ? 0.12 : 0.08)) return;
    this.tickAccum = 0;

    // Fireflies / sparkles all over the island
    const fly = night || dusk;
    for (let i = 0; i < this.fireflies.length; i++) {
      if (this.mobileQuality && i % this.fireflyStride !== 0) {
        this.fireflies[i]!.enabled = false;
        continue;
      }
      const f = this.fireflies[i]!;
      const home = this.fireflyHomes[i]!;
      // Keep a few daytime sparkles island-wide too
      const daySparkle = !fly && i % 3 === 0;
      f.enabled = fly || daySparkle;
      if (!f.enabled) continue;
      const ox = Math.sin(this.t * 14 + i * 1.7) * (fly ? 3.2 : 2.0);
      const oz = Math.cos(this.t * 11 + i * 1.3) * (fly ? 3.2 : 2.0);
      f.setPosition(
        home[0] + ox,
        home[1] + Math.sin(this.t * 32 + i) * 0.35,
        home[2] + oz,
      );
    }

    const lanternBoost = night ? 1.2 : dusk ? 0.9 : 0.35;
    for (let i = 0; i < this.lanternLights.length; i++) {
      const l = this.lanternLights[i]!;
      if (!l.light) continue;
      l.light.intensity = lanternBoost * 0.7;
      if (l.light.color) l.light.color.set(1, 0.75, 0.45);
    }
  }
}

function glowMote(size: number, color: Color, emissive: number) {
  const e = new Entity('Firefly');
  e.addComponent('render', { type: 'sphere' });
  e.setLocalScale(size, size, size);
  const m = new StandardMaterial();
  m.diffuse = color;
  m.emissive = color;
  m.emissiveIntensity = emissive;
  m.opacity = 0.85;
  m.blendType = BLEND_NORMAL;
  m.useLighting = false;
  m.update();
  if (e.render?.meshInstances[0]) e.render.meshInstances[0].material = m;
  return e;
}

function lerpColor(a: Color, b: Color, t: number) {
  a.r += (b.r - a.r) * t;
  a.g += (b.g - a.g) * t;
  a.b += (b.b - a.b) * t;
}
