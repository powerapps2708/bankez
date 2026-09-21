import type { Entity, Application } from 'playcanvas';
import type { AudioManager } from '../audio/AudioManager';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { CaseNotebook } from '../detective/CaseNotebook';
import type { WonderRankBridge } from '../bridge/wonderrankBridge';
import type { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import type { PlayerController } from '../player/PlayerController';
import type { LandmarkKit } from '../world/StoryLandmarks';
import { setMillWheelSpeed, swingBell } from '../world/StoryLandmarks';

export type StoryPhase =
  | 'boot'
  | 'opening'
  | 'investigate'
  | 'watermill'
  | 'tunnel'
  | 'chase'
  | 'combat'
  | 'reservoir'
  | 'reveal'
  | 'floodgate'
  | 'claimed';

export type StoryContext = {
  app: Application;
  player: PlayerController;
  camera: ThirdPersonCamera;
  dialogue: DialogueManager;
  audio: AudioManager;
  notebook: CaseNotebook;
  bridge: WonderRankBridge;
  landmarks: LandmarkKit;
  elderEntity: Entity | null;
};

export class StoryDirector {
  phase: StoryPhase = 'boot';
  private ctx: StoryContext | null = null;
  private playerLocked = false;
  private cinematic: { yaw: number; pitch: number; distance: number } | null = null;
  private elderShake: ((dt: number) => void) | null = null;

  get locksPlayer() {
    return this.playerLocked || (this.ctx?.dialogue.isOpen ?? false);
  }

  bind(ctx: StoryContext) {
    this.ctx = ctx;
  }

  setObjective(text: string) {
    this.ctx?.bridge.setObjective(text);
    const banner = document.getElementById('objective-banner');
    const bannerText = document.getElementById('objective-banner-text');
    if (banner && bannerText) {
      bannerText.textContent = text;
      banner.classList.add('show');
      window.setTimeout(() => banner.classList.remove('show'), 5200);
    }
  }

  event(code: string, payload?: Record<string, unknown>) {
    this.ctx?.bridge.event(code, payload);
  }

  async startOpening(skip = false) {
    if (!this.ctx) return;
    this.phase = 'opening';
    if (skip) {
      this.enterInvestigate();
      return;
    }
    await this.runOpening();
  }

  private async runOpening() {
    const { dialogue, audio, camera, player, landmarks, elderEntity, app } = this.ctx!;
    this.playerLocked = true;
    player.freeze(true);
    this.cinematic = { yaw: camera.yaw, pitch: camera.pitch, distance: camera.distance };
    const s = landmarks.shots;

    // 1) Wide rainy village — player can SEE road + bell + river bend
    camera.setShot(s.villageEye, s.villageLook, { fov: 58 });
    await dialogue.say([
      { speaker: 'narration', text: 'Rain softens the roofs of Bellwater.' },
      { speaker: 'narration', text: 'Lanterns glow along the wet road…' },
    ]);

    // 2) HARD CUT to the bronze bell — fills the frame
    camera.setShot(s.bellEye, s.bellLook, { fov: 42 });
    await dialogue.say([{ speaker: 'narration', text: 'Then — the old bell.' }]);

    for (let i = 0; i < 3; i++) {
      swingBell(app, landmarks.bell, 2.0);
      audio.playBell(0.85 + i * 0.05);
      await wait(i === 2 ? 1100 : 1500);
    }
    audio.playThunder();

    // 3) HARD CUT to watermill + wheel + river
    camera.setShot(s.millEye, s.millLook, { fov: 48 });
    await dialogue.say([{ speaker: 'narration', text: 'At the river bend — the watermill falters.' }]);
    await this.slowMillWheel(landmarks.millWheel, 2.6);
    await dialogue.say([
      { speaker: 'narration', text: 'The great wheel stalls. Water spills the wrong way.' },
    ]);

    // 4) Elder — normal size, shaking, runs to player
    if (elderEntity) {
      elderEntity.setPosition(1.5, 0, 8);
      elderEntity.setLocalScale(1, 1, 1);
      camera.setShot([3.5, 2.2, 12], [1.5, 1.2, 8], { fov: 50 });
      this.startElderFear(elderEntity);
      const p = player.entity.getPosition();
      await this.moveEntityTo(elderEntity, p.x + 1.1, p.z - 1.3, 2.8);
      elderEntity.setEulerAngles(0, 200, 0);
      camera.setShot([p.x + 2.8, 1.7, p.z + 2.2], [p.x + 1.1, 1.35, p.z - 1.3], { fov: 48 });
    }

    await dialogue.say([
      { speaker: 'npc', name: 'Elder Mara', text: 'The floodgate— someone opened it!' },
      {
        speaker: 'npc',
        name: 'Elder Mara',
        text: 'Please… if we don’t close it, Bellwater floods before nightfall.',
      },
    ]);
    this.stopElderFear();

    this.setObjective('🎯 STOP THE FLOOD — Follow the river west to the watermill.');
    await dialogue.say([
      {
        speaker: 'system',
        text: 'Hold SHIFT to sprint. Follow the blue river west to the mill. Operate the water channels there.',
      },
    ]);

    camera.endCinematic(this.cinematic);
    this.cinematic = null;
    this.playerLocked = false;
    player.freeze(false);
    this.enterInvestigate();
    this.event('bellwater.opening_complete');
  }

  enterInvestigate() {
    this.phase = 'investigate';
    this.setObjective('🎯 STOP THE FLOOD — Sprint west along the river to the watermill.');
  }

  private startElderFear(elder: Entity) {
    let t = 0;
    this.elderShake = (dt: number) => {
      t += dt;
      const shake = Math.sin(t * 18) * 2.5;
      const e = elder.getEulerAngles();
      elder.setEulerAngles(shake * 0.3, e.y, shake);
    };
    this.ctx!.app.on('update', this.elderShake);
  }

  private stopElderFear() {
    if (this.elderShake) {
      this.ctx!.app.off('update', this.elderShake);
      this.elderShake = null;
    }
  }

  private slowMillWheel(wheel: Entity, duration: number) {
    return new Promise<void>((resolve) => {
      let t = 0;
      const start = (wheel as Entity & { _spinSpeed?: number })._spinSpeed ?? 50;
      const tick = (dt: number) => {
        t += dt;
        const u = Math.min(1, t / duration);
        setMillWheelSpeed(wheel, start * (1 - u) * (1 - u));
        if (u >= 1) {
          setMillWheelSpeed(wheel, 0);
          this.ctx!.app.off('update', tick);
          resolve();
        }
      };
      this.ctx!.app.on('update', tick);
    });
  }

  private moveEntityTo(ent: Entity, x: number, z: number, duration: number) {
    return new Promise<void>((resolve) => {
      const start = ent.getPosition().clone();
      let t = 0;
      const tick = (dt: number) => {
        t += dt;
        const u = Math.min(1, t / duration);
        const s = u * u * (3 - 2 * u);
        ent.setPosition(start.x + (x - start.x) * s, start.y, start.z + (z - start.z) * s);
        const yaw = (Math.atan2(x - start.x, z - start.z) * 180) / Math.PI;
        ent.setEulerAngles(0, yaw, 0);
        if (u >= 1) {
          this.ctx!.app.off('update', tick);
          resolve();
        }
      };
      this.ctx!.app.on('update', tick);
    });
  }
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
