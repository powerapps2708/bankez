import { BLEND_NORMAL, Color, Entity, StandardMaterial, Vec3, type Application, type Asset } from 'playcanvas';
import type { AdventureInput } from '../input/AdventureInput';
import { instantiateGlb, loadContainer } from '../world/loadGlb';
import type { SitSpot } from '../interact/InteractSystem';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { WaterVolumes } from '../world/WaterVolumes';

const DESIRED = new Vec3();
const VEL = new Vec3();

export type PlayerControllerOptions = {
  walkSpeed?: number;
  runSpeed?: number;
  sprintSpeed?: number;
  jumpSpeed?: number;
  radius?: number;
  /** Degrees per second turn rate. */
  turnSpeed?: number;
  accel?: number;
  decel?: number;
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Uniform scale so character fits doors (~2m opening) and matches houses. */
  scale?: number;
  /** Scale multiplier while indoors (slightly smaller for room proportion). */
  indoorScale?: number;
};

type LocoState = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'land' | 'sit';

/**
 * Modern camera-relative third-person controller with accel, smooth facing, and loco anims.
 */
export class PlayerController {
  readonly entity: Entity;
  private readonly app: Application;
  private readonly opts: Required<PlayerControllerOptions>;
  private velocityY = 0;
  private jumpCooldown = 0;
  /** Remember jump press briefly so touch taps still fire if a frame wasn't grounded. */
  private jumpBuffer = 0;
  private ready = false;
  private collisions: CollisionWorld | null = null;
  private meshRoot: Entity | null = null;
  /** Scale applied here so anim tracks can't overwrite character size. */
  private scaleRig: Entity | null = null;
  private facingYaw = 180; // degrees — spawn facing village (-Z)
  private horizontalSpeed = 0;
  private grounded = true;
  private loco: LocoState = 'idle';
  private landTimer = 0;
  private animReady = false;
  private water: WaterVolumes | null = null;
  private wetAmount = 0;
  private inWater = false;
  private dryColors: Array<{ mi: { material: unknown }; diffuse: Color; emissive: Color }> = [];
  private drips: Entity[] = [];
  private indoor = false;
  private currentScale: number;
  private targetScale: number;
  private frozen = false;
  private sitting = false;
  private hasSitAnim = false;
  private groundSampler: ((x: number, z: number) => number) | null = null;
  private stepAccum = 0;
  private lastWetApplied = -1;
  private stuckFrames = 0;
  onFootstep: (() => void) | null = null;

  readonly flags = {
    canDodge: false,
    canClimb: false,
    inCombat: false,
    wet: false,
  };

  private constructor(app: Application, opts: PlayerControllerOptions) {
    this.app = app;
    this.opts = {
      sprintSpeed: opts.sprintSpeed ?? 7.8,
      runSpeed: opts.runSpeed ?? 4.8,
      walkSpeed: opts.walkSpeed ?? 3.2,
      jumpSpeed: opts.jumpSpeed ?? 7.2,
      radius: opts.radius ?? 0.32,
      turnSpeed: opts.turnSpeed ?? 720,
      accel: opts.accel ?? 18,
      decel: opts.decel ?? 22,
      bounds: opts.bounds ?? { minX: -70, maxX: 70, minZ: -95, maxZ: 55 },
      scale: opts.scale ?? 1.28,
      indoorScale: opts.indoorScale ?? 0.72,
    };
    this.currentScale = this.opts.scale;
    this.targetScale = this.opts.scale;
    this.entity = new Entity('Player');
  }

  static async create(app: Application, spawn: Vec3, opts: PlayerControllerOptions = {}) {
    const player = new PlayerController(app, opts);
    try {
      // Quaternius Farmer — stylized humanoid (face, hair, clothes, loco anims). CC0.
      const asset = await loadContainer(app, 'assets/bellwater/character/islander.glb', 'islander');
      const mesh = instantiateGlb(asset, 'IslanderMesh');
      const rig = new Entity('ScaleRig');
      mesh.setLocalScale(1, 1, 1);
      mesh.setLocalPosition(0, 0, 0);
      mesh.setLocalEulerAngles(0, 0, 0);
      rig.addChild(mesh);
      rig.setLocalScale(player.opts.scale, player.opts.scale, player.opts.scale);
      player.entity.addChild(rig);
      player.scaleRig = rig;
      player.meshRoot = mesh;
      mesh.findComponents('render').forEach((comp) => {
        const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
        for (const mi of render.meshInstances ?? []) {
          mi.castShadow = false;
          mi.receiveShadow = false;
        }
      });
      player.setupAnimations(asset);
      player.cacheDryColors();
      player.buildDrips();
    } catch (err) {
      console.warn('[Player] character mesh failed', err);
      const body = new Entity('FallbackBody');
      body.addComponent('render', { type: 'capsule' });
      body.setLocalScale(0.7, 0.9, 0.7);
      body.setLocalPosition(0, 0.9, 0);
      player.entity.addChild(body);
    }

    player.entity.setPosition(spawn.x, spawn.y, spawn.z);
    player.entity.setEulerAngles(0, player.facingYaw, 0);
    app.root.addChild(player.entity);
    player.ready = true;
    return player;
  }

  private setupAnimations(containerAsset: Asset) {
    const resource = containerAsset.resource as {
      animations?: Asset[];
    };
    const animAssets = resource.animations ?? [];
    if (!this.meshRoot || animAssets.length === 0) return;

    const byName = new Map<string, unknown>();
    for (const a of animAssets) {
      const track = a.resource as { name?: string } | undefined;
      const name = track?.name ?? a.name;
      if (name && track) byName.set(name, track);
      // Also index bare filename-style names from asset path
      const parts = a.name.split('/');
      const last = parts[parts.length - 1];
      if (track && last && !byName.has(last)) byName.set(last, track);
      // Strip armature prefixes: "CharacterArmature|Idle" → "Idle"
      if (track && name.includes('|')) {
        const bare = name.split('|').pop()!;
        if (bare && !byName.has(bare)) byName.set(bare, track);
      }
    }

    const pick = (...names: string[]) => {
      for (const n of names) {
        if (byName.has(n)) return byName.get(n);
        const lower = n.toLowerCase();
        for (const [k, v] of byName) {
          const kl = k.toLowerCase();
          if (kl === lower || kl.endsWith(`|${lower}`) || kl.endsWith(`_${lower}`)) return v;
        }
      }
      return null;
    };

    const idle = pick('Idle', 'Idle_Neutral', 'Man_Idle', 'Unarmed_Idle');
    const walk = pick('Walk', 'Walking', 'Man_Walk', 'Walking_A', 'Walking_B');
    const run = pick('Run', 'Running', 'Man_Run', 'Running_A', 'Running_B');
    const jump = pick('Jump', 'Man_Jump', 'Jump_Full_Short', 'Jump_Start');
    const fall = pick('Jump', 'Jump_Idle', 'Man_Jump');
    const land = pick('Idle', 'Idle_Neutral', 'Jump_Land');
    const sit = pick('Man_Sitting', 'SitIdle', 'Sitting', 'Sit_Floor_Idle', 'Sit_Chair_Idle');
    const interact = pick('Interact', 'Wave', 'PickUp', 'Use_Item');

    this.meshRoot.addComponent('anim', { activate: true });
    const anim = this.meshRoot.anim;
    if (!anim || !idle) {
      console.warn('[Player] anim component / Idle track missing');
      return;
    }

    // nodePath = state name; omit layer → Base. Avoid undefined-as-speed overload.
    anim.assignAnimation('idle', idle as never, 'Base', 1, true);
    if (walk) anim.assignAnimation('walk', walk as never, 'Base', 1, true);
    if (run) anim.assignAnimation('run', run as never, 'Base', 1.05, true);
    if (jump) anim.assignAnimation('jump', jump as never, 'Base', 1, false);
    if (fall) anim.assignAnimation('fall', fall as never, 'Base', 1, true);
    if (land) anim.assignAnimation('land', land as never, 'Base', 1, false);
    if (sit) {
      anim.assignAnimation('sit', sit as never, 'Base', 1, true);
      this.hasSitAnim = true;
    }
    if (interact) anim.assignAnimation('interact', interact as never, 'Base', 1, false);

    anim.rebind?.();
    anim.baseLayer?.transition('idle', 0);
    this.animReady = true;
    console.info(
      '[Player] animations ready',
      [...byName.keys()].filter((k) => /Idle|Walk|Run|Jump|Sit|Interact/i.test(k)).join(', '),
    );
  }

  setCollisions(world: CollisionWorld) {
    this.collisions = world;
  }

  setWater(volumes: WaterVolumes) {
    this.water = volumes;
  }

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSampler = fn;
  }

  /** Shrink clearly while indoors so rooms feel roomier. */
  setIndoor(on: boolean) {
    this.indoor = on;
    if (!this.sitting) {
      this.targetScale = on ? this.opts.scale * this.opts.indoorScale : this.opts.scale;
      // Snap most of the way immediately so the change is obvious
      this.currentScale = this.currentScale * 0.25 + this.targetScale * 0.75;
      this.applyScale();
    }
  }

  private applyScale() {
    if (this.scaleRig) {
      this.scaleRig.setLocalScale(this.currentScale, this.currentScale, this.currentScale);
    } else if (this.meshRoot) {
      this.meshRoot.setLocalScale(this.currentScale, this.currentScale, this.currentScale);
    }
  }

  get isSitting() {
    return this.sitting;
  }

  sitAt(spot: SitSpot) {
    if (!this.ready) return;
    this.sitting = true;
    this.horizontalSpeed = 0;
    this.velocityY = 0;
    this.grounded = true;
    this.entity.setPosition(spot.x, spot.y, spot.z);
    this.facingYaw = spot.yaw;
    this.entity.setEulerAngles(0, this.facingYaw, 0);
    this.targetScale = this.opts.scale * this.opts.indoorScale;
    this.currentScale = this.targetScale;
    this.applyScale();
    this.setLoco('sit');
  }

  standUp() {
    if (!this.sitting) return;
    this.sitting = false;
    const pos = this.entity.getPosition();
    const rad = (this.facingYaw * Math.PI) / 180;
    this.entity.setPosition(pos.x - Math.sin(rad) * 0.7, 0, pos.z - Math.cos(rad) * 0.7);
    this.targetScale = this.indoor
      ? this.opts.scale * this.opts.indoorScale
      : this.opts.scale;
    this.setLoco('idle');
  }

  get isWet() {
    return this.flags.wet;
  }

  private cacheDryColors() {
    if (!this.meshRoot) return;
    this.dryColors = [];
    this.meshRoot.findComponents('render').forEach((comp) => {
      const render = comp as {
        meshInstances?: Array<{ material: { diffuse?: Color; emissive?: Color; update?: () => void } }>;
      };
      for (const mi of render.meshInstances ?? []) {
        const mat = mi.material;
        if (!mat?.diffuse) continue;
        this.dryColors.push({
          mi: mi as never,
          diffuse: new Color(mat.diffuse.r, mat.diffuse.g, mat.diffuse.b),
          emissive: mat.emissive
            ? new Color(mat.emissive.r, mat.emissive.g, mat.emissive.b)
            : new Color(0, 0, 0),
        });
      }
    });
  }

  private buildDrips() {
    const lite =
      typeof document !== 'undefined' &&
      (document.body.classList.contains('touch-play') ||
        document.body.classList.contains('embedded'));
    if (lite) return;
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.55, 0.7, 0.85);
    mat.emissive = new Color(0.2, 0.3, 0.4);
    mat.opacity = 0.55;
    mat.blendType = BLEND_NORMAL;
    mat.useLighting = false;
    mat.update();

    for (let i = 0; i < 10; i++) {
      const d = new Entity(`WetDrip_${i}`);
      d.addComponent('render', { type: 'box' });
      d.setLocalScale(0.03, 0.12, 0.03);
      d.setLocalPosition((Math.random() - 0.5) * 0.5, 1.2 + Math.random(), (Math.random() - 0.5) * 0.3);
      d.enabled = false;
      const mi = d.render?.meshInstances?.[0];
      if (mi) mi.material = mat;
      this.entity.addChild(d);
      this.drips.push(d);
    }
  }

  /** Current facing yaw in radians (for debug / systems). */
  get facingYawRad() {
    return (this.facingYaw * Math.PI) / 180;
  }

  get isGrounded() {
    return this.grounded;
  }

  get moveSpeed() {
    return this.horizontalSpeed;
  }

  freeze(on: boolean) {
    this.frozen = on;
    if (on) {
      this.horizontalSpeed = 0;
      this.velocityY = 0;
    }
  }

  update(dt: number, cameraYaw: number, input: ReturnType<AdventureInput['sample']>) {
    if (!this.ready) return;
    if (this.frozen) {
      this.setLoco('idle');
      this.applyWetLook(Math.min(dt, 0.05));
      return;
    }
    const dtClamped = Math.min(dt, 0.05);
    this.jumpCooldown = Math.max(0, this.jumpCooldown - dtClamped);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dtClamped);
    if (input.jumpPressed) this.jumpBuffer = 0.22;
    this.landTimer = Math.max(0, this.landTimer - dtClamped);

    // Smooth indoor/outdoor character scale (on scaleRig — not overwritten by anim)
    if (Math.abs(this.currentScale - this.targetScale) > 0.001) {
      this.currentScale += (this.targetScale - this.currentScale) * Math.min(1, 10 * dtClamped);
      this.applyScale();
    }

    // Seated — hold pose on the mattress; WASD / jump / E stands up
    if (this.sitting) {
      this.horizontalSpeed = 0;
      this.velocityY = 0;
      this.applyWetLook(dtClamped);
      if (
        input.jumpPressed ||
        Math.abs(input.moveX) > 0.2 ||
        Math.abs(input.moveZ) > 0.2
      ) {
        this.standUp();
      } else {
        this.setLoco('sit');
      }
      return;
    }

    // --- Camera-relative wish direction (XZ) ---
    // cameraYaw: 0 → camera south of player, looking −Z; W moves that way.
    let wishX = 0;
    let wishZ = 0;
    const ix = input.moveX;
    const iz = input.moveZ;
    const stickMag = Math.min(1, Math.hypot(ix, iz));
    if (stickMag > 0.05) {
      const nx = ix / stickMag;
      const nz = iz / stickMag;
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      // W (nz=-1) → camera forward; A/D strafe relative to camera
      wishX = nx * cos + nz * sin;
      wishZ = -nx * sin + nz * cos;
      const wLen = Math.hypot(wishX, wishZ) || 1;
      wishX /= wLen;
      wishZ /= wLen;
    }

    const hasWish = stickMag > 0.05;

    // Default WASD = jog. Hold SHIFT to sprint outdoors (indoors stay at jog — avoids door jams).
    let targetSpeed = 0;
    if (hasWish) {
      if (input.sprint && !input.walk && !this.indoor) targetSpeed = this.opts.sprintSpeed;
      else if (input.walk) targetSpeed = this.opts.walkSpeed * Math.max(0.55, stickMag);
      else targetSpeed = this.opts.runSpeed * (0.75 + 0.25 * stickMag);
    }
    if (this.inWater) targetSpeed *= 0.92;

    // Accelerate / decelerate horizontal speed
    if (this.horizontalSpeed < targetSpeed) {
      this.horizontalSpeed = Math.min(targetSpeed, this.horizontalSpeed + this.opts.accel * dtClamped);
    } else if (this.horizontalSpeed > targetSpeed) {
      this.horizontalSpeed = Math.max(targetSpeed, this.horizontalSpeed - this.opts.decel * dtClamped);
    }

    // Move along wish (or last facing if stopping mid-air)
    if (hasWish) {
      DESIRED.set(wishX, 0, wishZ);
      const targetYaw = (Math.atan2(wishX, wishZ) * 180) / Math.PI;
      this.facingYaw = lerpAngle(this.facingYaw, targetYaw, this.opts.turnSpeed * dtClamped);
      this.entity.setEulerAngles(0, this.facingYaw, 0);
    }

    const faceRad = (this.facingYaw * Math.PI) / 180;
    const moveDirX = hasWish ? wishX : Math.sin(faceRad);
    const moveDirZ = hasWish ? wishZ : Math.cos(faceRad);

    VEL.set(moveDirX * this.horizontalSpeed * dtClamped, 0, moveDirZ * this.horizontalSpeed * dtClamped);

    // Collision XZ first so water uses final feet position
    const pos = this.entity.getPosition();
    let fromX = pos.x;
    let fromZ = pos.z;
    let nx = fromX + VEL.x;
    let nz = fromZ + VEL.z;
    // Wide ford under the blue river — never treat as water, never collide-block
    const inBridgeCorridor = (x: number, z: number) =>
      x >= -14 && x <= 16 && z <= -4 && z >= -20;
    const padHere = (this.groundSampler?.(fromX, fromZ) ?? 0) > 0.05;
    const padNext = (this.groundSampler?.(nx, nz) ?? 0) > 0.05;
    const onBridgeOrPad = padHere || padNext || inBridgeCorridor(fromX, fromZ) || inBridgeCorridor(nx, nz);
    const feetInWater =
      !onBridgeOrPad &&
      (!!this.water?.sample(fromX, fromZ) || !!this.water?.sample(nx, nz));
    if (this.collisions && !feetInWater && !inBridgeCorridor(fromX, fromZ) && !inBridgeCorridor(nx, nz)) {
      // Free if already inside a solid (sprint tunneling) before applying wish
      if (this.collisions.hits(fromX, fromZ, this.opts.radius)) {
        const freed = this.collisions.unstick(fromX, fromZ, this.opts.radius);
        fromX = freed.x;
        fromZ = freed.z;
        this.entity.setPosition(fromX, pos.y, fromZ);
      }

      const moved = this.collisions.moveCircle(fromX, fromZ, VEL.x, VEL.z, this.opts.radius);
      nx = moved.x;
      nz = moved.z;
      const want = Math.hypot(VEL.x, VEL.z);
      const got = Math.hypot(nx - fromX, nz - fromZ);
      if (want > 0.02 && got < want * 0.2) {
        this.stuckFrames += 1;
        if (this.stuckFrames >= 3) {
          const freed = this.collisions.unstick(fromX, fromZ, this.opts.radius);
          nx = freed.x;
          nz = freed.z;
          if (hasWish) {
            const tryX = nx + wishX * 0.25;
            const tryZ = nz + wishZ * 0.25;
            if (!this.collisions.hits(tryX, tryZ, this.opts.radius)) {
              nx = tryX;
              nz = tryZ;
            }
            this.horizontalSpeed = Math.max(this.horizontalSpeed, this.opts.runSpeed * 0.9);
          }
          if (this.collisions.hits(nx, nz, this.opts.radius)) {
            const hard = this.collisions.unstick(nx, nz, this.opts.radius * 0.85);
            nx = hard.x;
            nz = hard.z;
          }
          this.stuckFrames = 0;
        }
      } else {
        this.stuckFrames = 0;
      }
    } else {
      this.stuckFrames = 0;
    }
    const b = this.opts.bounds;
    nx = clamp(nx, b.minX, b.maxX);
    nz = clamp(nz, b.minZ, b.maxZ);

    const volume = inBridgeCorridor(nx, nz) ? null : this.water?.sample(nx, nz) ?? null;
    this.inWater = !!volume;
    const sampled = this.groundSampler?.(nx, nz) ?? 0;
    // Prefer walkable pads over water whenever a pad exists; ford stays dry
    const groundY = sampled > 0.02 ? sampled : volume ? -volume.depth : 0;
    if (volume && sampled <= 0.02) {
      this.wetAmount = 1;
      this.flags.wet = true;
    } else {
      this.wetAmount = Math.max(0, this.wetAmount - dtClamped * 0.18);
      this.flags.wet = this.wetAmount > 0.08;
    }
    this.applyWetLook(dtClamped);

    let y = pos.y;
    const wasGrounded = this.grounded;
    const groundSlack = 0.18;
    const stepHeight = 1.25;
    // Auto-step onto higher pads without needing a jump
    const canStepUp = groundY > y + 0.02 && groundY <= y + stepHeight && this.velocityY <= 0.15;
    this.grounded =
      (y <= groundY + groundSlack && this.velocityY <= 0.08) || (canStepUp && this.velocityY <= 0.15);

    if (this.grounded) {
      y = groundY;
      this.velocityY = 0;
      if (this.jumpBuffer > 0 && this.jumpCooldown <= 0) {
        this.velocityY = this.opts.jumpSpeed * (this.inWater ? 0.75 : 1);
        this.jumpCooldown = 0.22;
        this.jumpBuffer = 0;
        this.grounded = false;
        this.setLoco('jump');
      } else if (!wasGrounded && this.landTimer <= 0) {
        this.landTimer = 0.2;
        this.setLoco('land');
      }
    } else {
      this.velocityY -= 24 * dtClamped;
      if (this.velocityY < -28) this.velocityY = -28;
    }
    y += this.velocityY * dtClamped;
    if (y < groundY) {
      y = groundY;
      this.velocityY = 0;
      this.grounded = true;
    }

    this.entity.setPosition(nx, y, nz);

    if (this.grounded && this.horizontalSpeed > 0.55 && this.onFootstep) {
      this.stepAccum += dtClamped * this.horizontalSpeed;
      const stride = this.loco === 'run' ? 0.72 : 0.52;
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        this.onFootstep();
      }
    } else if (!this.grounded || this.horizontalSpeed < 0.3) {
      this.stepAccum = 0;
    }

    // --- Animation state ---
    if (!this.grounded) {
      if (this.loco !== 'jump' || this.velocityY < 0) {
        if (this.velocityY < -0.5) this.setLoco('fall');
      }
    } else if (this.landTimer > 0) {
      // hold land briefly
    } else if (this.horizontalSpeed < 0.35) {
      this.setLoco('idle');
    } else if (
      !this.indoor &&
      (this.horizontalSpeed > this.opts.runSpeed * 0.92 || (input.sprint && !input.walk))
    ) {
      this.setLoco('run');
    } else {
      this.setLoco('walk');
    }

    // Match clip pace to actual speed — avoid rewriting anim.speed every frame (mobile hitch)
    if (this.animReady && this.meshRoot?.anim && this.grounded) {
      const anim = this.meshRoot.anim;
      const lite =
        typeof document !== 'undefined' &&
        (document.body.classList.contains('touch-play') ||
          document.body.classList.contains('embedded'));
      if (lite && this.horizontalSpeed < 0.35) {
        if ((anim.speed ?? 1) !== 0) anim.speed = 0;
      } else {
        let next = 1;
        if (this.loco === 'walk' || this.loco === 'run') {
          const base = this.loco === 'run' ? this.opts.sprintSpeed * 0.85 : this.opts.walkSpeed;
          next = clamp(this.horizontalSpeed / Math.max(0.5, base), 0.85, 1.12);
        }
        if (Math.abs((anim.speed ?? 1) - next) > 0.04) anim.speed = next;
      }
    }
  }

  private applyWetLook(dt: number) {
    const wet = this.wetAmount;
    // Never call StandardMaterial.update every frame when dry — that freezes Firefox / WebView
    if (wet < 0.01 && this.lastWetApplied < 0.01) {
      for (let i = 0; i < this.drips.length; i++) this.drips[i].enabled = false;
      return;
    }
    // Touch / embedded: skip material rebinds entirely (wet drips only) — mat.update freezes phones
    const softDevice =
      typeof document !== 'undefined' &&
      (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'));
    if (softDevice) {
      this.lastWetApplied = wet;
      const showDrips = wet > 0.35;
      for (let i = 0; i < this.drips.length; i++) {
        const d = this.drips[i];
        d.enabled = showDrips;
        if (!showDrips) continue;
        const p = d.getLocalPosition();
        let y = p.y - (2.5 + (i % 3)) * dt;
        if (y < 0.2) y = 1.1 + Math.random() * 0.7;
        d.setLocalPosition(p.x, y, p.z);
      }
      return;
    }
    if (Math.abs(wet - this.lastWetApplied) < 0.04 && wet > 0.01) {
      // still animate drips without rebinding materials
    } else {
      this.lastWetApplied = wet;
      for (const entry of this.dryColors) {
        const mat = entry.mi.material as {
          diffuse: Color;
          emissive: Color;
          update: () => void;
        };
        if (!mat?.diffuse) continue;
        mat.diffuse.r = entry.diffuse.r * (1 - wet * 0.35) + 0.2 * wet;
        mat.diffuse.g = entry.diffuse.g * (1 - wet * 0.35) + 0.32 * wet;
        mat.diffuse.b = entry.diffuse.b * (1 - wet * 0.25) + 0.48 * wet;
        mat.emissive.r = entry.emissive.r + 0.04 * wet;
        mat.emissive.g = entry.emissive.g + 0.06 * wet;
        mat.emissive.b = entry.emissive.b + 0.1 * wet;
        mat.update();
      }
    }

    const showDrips = wet > 0.2;
    for (let i = 0; i < this.drips.length; i++) {
      const d = this.drips[i];
      d.enabled = showDrips;
      if (!showDrips) continue;
      const p = d.getLocalPosition();
      let y = p.y - (2.5 + (i % 3)) * dt;
      if (y < 0.2) y = 1.1 + Math.random() * 0.7;
      d.setLocalPosition(p.x, y, p.z);
    }
  }

  private setLoco(next: LocoState) {
    if (this.loco === next) return;
    this.loco = next;
    if (!this.animReady || !this.meshRoot?.anim?.baseLayer) return;
    const blend =
      next === 'jump' || next === 'land' ? 0.08 : next === 'sit' ? 0.18 : next === 'idle' ? 0.2 : 0.15;
    try {
      if (next === 'sit' && !this.hasSitAnim) {
        this.meshRoot.anim.baseLayer.transition('idle', blend);
        return;
      }
      this.meshRoot.anim.baseLayer.transition(next, blend);
    } catch (err) {
      console.warn('[Player] anim transition', next, err);
    }
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

/** Shortest-path yaw lerp; maxStep is degrees this frame. */
function lerpAngle(current: number, target: number, maxStep: number) {
  let delta = ((target - current + 540) % 360) - 180;
  if (Math.abs(delta) <= maxStep) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(delta) * maxStep);
}

function normalizeAngle(a: number) {
  return ((a % 360) + 360) % 360;
}
