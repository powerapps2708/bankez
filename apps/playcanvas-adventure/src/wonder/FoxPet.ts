import { Entity, Vec3, type Application, type Asset } from 'playcanvas';
import type { InteractSystem } from '../interact/InteractSystem';
import type { IslandProgress } from '../progress/IslandProgress';
import { instantiateGlb, loadContainer } from '../world/loadGlb';
import { whisper } from './Whisper';

/**
 * Real animated fox (Khronos glTF Sample — Survey / Walk / Run).
 */
export class FoxPet {
  readonly entity: Entity;
  private mesh: Entity | null = null;
  private state: 'wild' | 'curious' | 'friend' | 'adopted';
  private home = new Vec3(-14, 0, -36);
  private wanderT = 0;
  private fleeUntil = 0;
  private bob = 0;
  private follow = false;
  private animReady = false;
  private moving = false;
  private groundSampler: ((x: number, z: number) => number) | null = null;

  constructor(
    private readonly app: Application,
    parent: Entity,
    private readonly interacts: InteractSystem,
    private readonly progress: IslandProgress,
  ) {
    this.entity = new Entity('Fox');
    parent.addChild(this.entity);

    if (progress.data.foxAdopted) this.state = 'adopted';
    else if (progress.data.foxTrust >= 2) this.state = 'friend';
    else if (progress.data.foxTrust >= 1) this.state = 'curious';
    else this.state = 'wild';

    this.entity.setPosition(this.home.x, 0, this.home.z);

    if (this.state === 'adopted') {
      this.follow = true;
      this.home.set(4, 0, 14);
      this.entity.setPosition(this.home.x, 0, this.home.z);
    }

    void this.loadMesh();
    this.registerInteract();
  }

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSampler = fn;
  }

  private async loadMesh() {
    try {
      const asset = await loadContainer(this.app, 'assets/bellwater/pets/fox.glb', 'fox_pet');
      const mesh = instantiateGlb(asset, 'FoxMesh');
      mesh.setLocalScale(0.018, 0.018, 0.018);
      mesh.setLocalEulerAngles(0, 180, 0);
      this.entity.addChild(mesh);
      this.mesh = mesh;
      this.setupAnims(asset);
    } catch (err) {
      console.warn('[Fox] glb failed, using soft placeholder', err);
      this.spawnFallback();
    }
  }

  private spawnFallback() {
    const body = new Entity('FoxFallback');
    body.addComponent('render', { type: 'capsule' });
    body.setLocalScale(0.35, 0.25, 0.55);
    body.setLocalPosition(0, 0.35, 0);
    this.entity.addChild(body);
    this.mesh = body;
  }

  private setupAnims(containerAsset: Asset) {
    const resource = containerAsset.resource as { animations?: Asset[] };
    const animAssets = resource.animations ?? [];
    if (!this.mesh || animAssets.length === 0) return;
    const byName = new Map<string, unknown>();
    for (const a of animAssets) {
      const track = a.resource as { name?: string } | undefined;
      const name = track?.name ?? a.name;
      if (name && track) {
        byName.set(name, track);
        const bare = name.split('|').pop()!;
        if (bare) byName.set(bare, track);
      }
    }
    const pick = (...names: string[]) => {
      for (const n of names) {
        if (byName.has(n)) return byName.get(n);
        for (const [k, v] of byName) {
          if (k.toLowerCase().endsWith(n.toLowerCase())) return v;
        }
      }
      return null;
    };
    const idle = pick('Survey', 'Idle');
    const walk = pick('Walk');
    const run = pick('Run');
    this.mesh.addComponent('anim', { activate: true });
    const anim = this.mesh.anim;
    if (!anim || !idle) return;
    anim.assignAnimation('idle', idle as never, 'Base', 1, true);
    if (walk) anim.assignAnimation('walk', walk as never, 'Base', 1, true);
    if (run) anim.assignAnimation('run', run as never, 'Base', 1, true);
    anim.rebind?.();
    anim.baseLayer?.transition('idle', 0);
    this.animReady = true;
  }

  private setAnim(name: 'idle' | 'walk' | 'run') {
    if (!this.animReady || !this.mesh?.anim) return;
    const layer = this.mesh.anim.baseLayer;
    if (!layer) return;
    if (layer.activeState !== name) layer.transition(name, 0.2);
  }

  private registerInteract() {
    this.interacts.add({
      id: 'fox_pet',
      kind: 'use',
      prompt: this.prompt(),
      position: { x: this.entity.getPosition().x, y: 1, z: this.entity.getPosition().z },
      radius: 2.6,
      once: false,
      onActivate: () => this.onInteract(),
    });
  }

  private prompt() {
    if (this.state === 'adopted') return 'Pet fox';
    if (this.state === 'friend') return 'Adopt fox';
    if (this.state === 'curious') return 'Offer hand';
    return 'Leave food';
  }

  private lastPromptX = NaN;
  private lastPromptZ = NaN;

  private syncPrompt() {
    const it = this.interacts.items.find((x) => x.id === 'fox_pet');
    if (!it) return;
    it.prompt = this.prompt();
    const p = this.entity.getPosition();
    if (Math.abs(p.x - this.lastPromptX) < 0.15 && Math.abs(p.z - this.lastPromptZ) < 0.15) return;
    this.lastPromptX = p.x;
    this.lastPromptZ = p.z;
    it.position.x = p.x;
    it.position.z = p.z;
  }

  private onInteract() {
    if (this.state === 'wild') {
      if (!this.progress.canAfford({ flowers: 1 })) {
        whisper('The fox watches. Bring a flower as food.');
        return;
      }
      this.progress.spend({ flowers: 1 });
      this.progress.bumpFoxTrust();
      this.state = 'curious';
      whisper('It sniffs the flower… and stays a little closer.');
      this.syncPrompt();
      return;
    }
    if (this.state === 'curious') {
      this.progress.bumpFoxTrust();
      this.state = 'friend';
      whisper('Soft ears. Soft trust.');
      this.syncPrompt();
      return;
    }
    if (this.state === 'friend') {
      this.progress.adoptFox();
      this.state = 'adopted';
      this.follow = true;
      this.home.set(4, 0, 14);
      whisper('The fox is yours. It will live on your island.');
      this.syncPrompt();
      return;
    }
    whisper('The fox leans into your hand.');
  }

  update(dt: number, playerPos: Vec3) {
    this.bob += dt;

    const pos = this.entity.getPosition();
    const dx = playerPos.x - pos.x;
    const dz = playerPos.z - pos.z;
    const dist = Math.hypot(dx, dz);

    if (this.state === 'wild' && dist < 5.5) {
      this.fleeUntil = Math.max(this.fleeUntil, this.bob + 1.8);
    }

    let tx = this.home.x;
    let tz = this.home.z;

    if (this.state === 'adopted' && this.follow) {
      if (dist > 3.5) {
        tx = playerPos.x - (dx / (dist || 1)) * 2.2;
        tz = playerPos.z - (dz / (dist || 1)) * 2.2;
      } else {
        tx = pos.x;
        tz = pos.z;
      }
      this.wanderT += dt;
      if (this.wanderT > 18) {
        this.follow = Math.random() > 0.35;
        this.wanderT = 0;
        if (!this.follow) {
          tx = 4 + (Math.random() - 0.5) * 4;
          tz = 14 + (Math.random() - 0.5) * 3;
          this.home.set(tx, 0, tz);
        }
      }
    } else if (this.state === 'wild' && this.bob < this.fleeUntil) {
      const away = dist > 0.01 ? 1 : 0;
      tx = pos.x - (dx / (dist || 1)) * away * 8;
      tz = pos.z - (dz / (dist || 1)) * away * 8;
    } else {
      this.wanderT += dt;
      if (this.wanderT > 4) {
        this.wanderT = 0;
        const radius = this.state === 'friend' ? 3 : this.state === 'curious' ? 5 : 7;
        tx = this.home.x + (Math.random() - 0.5) * radius;
        tz = this.home.z + (Math.random() - 0.5) * radius;
      } else {
        tx = pos.x;
        tz = pos.z;
      }
    }

    const mx = tx - pos.x;
    const mz = tz - pos.z;
    const md = Math.hypot(mx, mz);
    this.moving = md > 0.05;
    if (this.moving) {
      const fleeing = this.state === 'wild' && this.bob < this.fleeUntil;
      const speed = fleeing ? 5.5 : this.state === 'adopted' ? 3.8 : 2.2;
      const step = Math.min(md, speed * dt);
      const nx = pos.x + (mx / md) * step;
      const nz = pos.z + (mz / md) * step;
      const gy = this.groundSampler?.(nx, nz) ?? 0;
      this.entity.setPosition(nx, gy, nz);
      this.entity.setEulerAngles(0, (Math.atan2(mx, mz) * 180) / Math.PI, 0);
      this.setAnim(fleeing || speed > 3.5 ? 'run' : 'walk');
    } else {
      const gy = this.groundSampler?.(pos.x, pos.z) ?? 0;
      if (Math.abs(pos.y - gy) > 0.02) this.entity.setPosition(pos.x, gy, pos.z);
      this.setAnim('idle');
    }

    this.syncPrompt();
  }
}
