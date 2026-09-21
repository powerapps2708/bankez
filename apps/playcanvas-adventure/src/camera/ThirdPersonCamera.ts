import { Color, Entity, Vec3, type Application } from 'playcanvas';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { HouseZone } from '../world/HouseZones';

const DESIRED = new Vec3();
const CURRENT = new Vec3();
const PIVOT = new Vec3();

/**
 * Over-the-shoulder camera + absolute cinematic shots that never collide into roofs.
 */
export class ThirdPersonCamera {
  readonly cameraEntity: Entity;
  yaw = 0;
  pitch = 16;
  distance = 5.8;
  minDistance = 3.2;
  maxDistance = 9.5;
  height = 1.55;
  shoulder = 0.48;
  private readonly target: Entity;
  private pointerLocked = false;
  private collisions: CollisionWorld | null = null;
  private currentDistance: number;
  private indoor: HouseZone | null = null;
  private outdoorDistance = 5.8;
  private outdoorMin = 3.2;
  private outdoorMax = 9.5;
  private outdoorShoulder = 0.5;
  private outdoorFov = 48;
  private indoorFov = 56;

  private cinematicTarget: Entity | null = null;
  private cinematicHeight = 1.65;
  private cinematicAbsolute = false;
  private readonly cineEye = new Vec3();
  private readonly cineLook = new Vec3();
  private canPointerLock: () => boolean = () => true;

  constructor(app: Application, target: Entity, canvas: HTMLCanvasElement) {
    this.target = target;
    this.currentDistance = this.distance;

    this.cameraEntity = new Entity('AdventureCamera');
    this.cameraEntity.addComponent('camera', {
      clearColor: new Color(0.62, 0.74, 0.88),
      fov: 55,
      nearClip: 0.2,
      farClip: 280,
    });
    app.root.addChild(this.cameraEntity);

    canvas.addEventListener('click', () => {
      if (!this.canPointerLock()) return;
      if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.cinematicTarget || this.cinematicAbsolute || this.indoor) return;
        e.preventDefault();
        this.distance = clamp(this.distance + e.deltaY * 0.012, this.minDistance, this.maxDistance);
      },
      { passive: false },
    );
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
    });

    this.snapToTarget();
  }

  setPointerLockGate(fn: () => boolean) {
    this.canPointerLock = fn;
  }

  setCollisions(world: CollisionWorld) {
    this.collisions = world;
  }

  /** Remember outdoor FOV so indoor exit restores the aspect-aware profile, not a hardcode. */
  setOutdoorFov(fov: number) {
    this.outdoorFov = fov;
  }

  setIndoorFov(fov: number) {
    this.indoorFov = fov;
  }

  get isIndoor() {
    return !!this.indoor;
  }

  setIndoor(zone: HouseZone | null) {
    const wasIndoor = !!this.indoor;
    this.indoor = zone;
    if (zone && !wasIndoor) {
      this.outdoorDistance = this.distance;
      this.outdoorMin = this.minDistance;
      this.outdoorMax = this.maxDistance;
      this.outdoorShoulder = this.shoulder;
      if (this.cameraEntity.camera) this.outdoorFov = this.cameraEntity.camera.fov;
      this.distance = 2.9;
      this.minDistance = 1.5;
      this.maxDistance = 4.0;
      this.shoulder = 0.25;
      this.pitch = clamp(this.pitch, -8, 22);
      if (this.cameraEntity.camera) this.cameraEntity.camera.fov = this.indoorFov;
    } else if (!zone && wasIndoor) {
      this.distance = this.outdoorDistance;
      this.minDistance = this.outdoorMin;
      this.maxDistance = this.outdoorMax;
      this.shoulder = this.outdoorShoulder;
      if (this.cameraEntity.camera) this.cameraEntity.camera.fov = this.outdoorFov;
    }
  }

  applyLook(lookDx: number, lookDy: number) {
    if (this.cinematicTarget || this.cinematicAbsolute) return;
    if (lookDx === 0 && lookDy === 0) return;
    this.yaw -= lookDx * 0.0026;
    const pitchMin = this.indoor ? -8 : -12;
    const pitchMax = this.indoor ? 24 : 48;
    this.pitch = clamp(this.pitch - lookDy * 0.0021, pitchMin, pitchMax);
  }

  /** Absolute cinematic — eye looks at lookAt. No collision. */
  setShot(eye: [number, number, number], lookAt: [number, number, number], opts: { fov?: number } = {}) {
    this.cinematicAbsolute = true;
    this.cinematicTarget = null;
    this.cineEye.set(eye[0], eye[1], eye[2]);
    this.cineLook.set(lookAt[0], lookAt[1], lookAt[2]);
    if (opts.fov !== undefined && this.cameraEntity.camera) this.cameraEntity.camera.fov = opts.fov;
    this.cameraEntity.setPosition(this.cineEye);
    this.cameraEntity.lookAt(this.cineLook);
  }

  beginCinematic(
    target: Entity,
    opts: { yaw?: number; pitch?: number; distance?: number; height?: number; fov?: number } = {},
  ) {
    this.cinematicAbsolute = false;
    this.cinematicTarget = target;
    if (opts.yaw !== undefined) this.yaw = (opts.yaw * Math.PI) / 180;
    if (opts.pitch !== undefined) this.pitch = opts.pitch;
    if (opts.distance !== undefined) {
      this.distance = opts.distance;
      this.currentDistance = opts.distance;
    }
    if (opts.height !== undefined) this.cinematicHeight = opts.height;
    if (opts.fov !== undefined && this.cameraEntity.camera) this.cameraEntity.camera.fov = opts.fov;
    this.place(1);
  }

  endCinematic(restore?: { yaw: number; pitch: number; distance: number }) {
    this.cinematicAbsolute = false;
    this.cinematicTarget = null;
    this.cinematicHeight = 1.65;
    if (this.cameraEntity.camera) this.cameraEntity.camera.fov = this.outdoorFov;
    if (restore) {
      this.yaw = restore.yaw;
      this.pitch = restore.pitch;
      this.distance = restore.distance;
      this.currentDistance = restore.distance;
    }
    this.place(1);
  }

  snapToTarget() {
    this.currentDistance = this.distance;
    this.place(1);
  }

  update(_dt: number) {
    if (this.cinematicAbsolute) {
      this.cameraEntity.setPosition(this.cineEye);
      this.cameraEntity.lookAt(this.cineLook);
      return;
    }
    const follow = 1 - Math.exp(-3.2 * Math.min(_dt, 0.05)); // dreamy lag
    this.place(follow);
  }

  private place(lerp: number) {
    const follow = this.cinematicTarget ?? this.target;
    const targetPos = follow.getPosition();
    const yaw = this.yaw;
    const pitch = (this.pitch * Math.PI) / 180;
    const pivotH = this.cinematicTarget ? this.cinematicHeight : this.indoor ? 1.45 : 1.35;

    PIVOT.set(targetPos.x, targetPos.y + pivotH, targetPos.z);

    const backX = Math.sin(yaw) * Math.cos(pitch);
    const backY = Math.sin(pitch);
    const backZ = Math.cos(yaw) * Math.cos(pitch);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    let dist = this.distance;
    // Skip collision during cinematic follow — roofs were stealing the shot
    if (this.collisions && !this.cinematicTarget) {
      dist = this.collideDistance(PIVOT.x, PIVOT.y, PIVOT.z, backX, backY, backZ, rightX, rightZ, dist);
    }
    this.currentDistance += (dist - this.currentDistance) * Math.min(1, lerp * 2.5);
    dist = this.currentDistance;

    DESIRED.set(
      PIVOT.x + backX * dist + rightX * this.shoulder,
      PIVOT.y + this.height * 0.35 + backY * dist,
      PIVOT.z + backZ * dist + rightZ * this.shoulder,
    );

    if (DESIRED.y < 0.55) DESIRED.y = 0.55;

    if (this.indoor && !this.cinematicTarget) {
      const z = this.indoor;
      const m = 0.45;
      DESIRED.x = clamp(DESIRED.x, z.minX + m, z.maxX - m);
      DESIRED.z = clamp(DESIRED.z, z.minZ + m, z.maxZ - m);
      DESIRED.y = clamp(DESIRED.y, 0.7, z.ceilingY - 0.15);
    }

    CURRENT.copy(this.cameraEntity.getPosition());
    if (lerp >= 1) this.cameraEntity.setPosition(DESIRED);
    else {
      CURRENT.lerp(CURRENT, DESIRED, lerp);
      this.cameraEntity.setPosition(CURRENT);
    }
    this.cameraEntity.lookAt(PIVOT);
  }

  private collideDistance(
    px: number,
    py: number,
    pz: number,
    bx: number,
    by: number,
    bz: number,
    rx: number,
    rz: number,
    desired: number,
  ): number {
    if (!this.collisions) return desired;
    const steps = 12;
    let ok = desired;
    const maxY = this.indoor ? this.indoor.ceilingY : 4.5;
    for (let i = 1; i <= steps; i++) {
      const t = (desired * i) / steps;
      const x = px + bx * t + rx * this.shoulder;
      const y = py + this.height * 0.35 + by * t;
      const z = pz + bz * t + rz * this.shoulder;
      if (y > 0.3 && y < maxY && this.collisions.hits(x, z, 0.35)) {
        ok = Math.max(this.minDistance, t - desired / steps);
        break;
      }
    }
    return clamp(ok, this.minDistance, this.maxDistance);
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
