import { Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import type { DialogueManager } from '../dialogue/DialogueManager';
import type { AdventureInput } from '../input/AdventureInput';
import type { PlayerController } from '../player/PlayerController';
import type { StoryDirector } from '../story/StoryDirector';

type Guard = {
  ent: Entity;
  hp: number;
  hitCd: number;
  alive: boolean;
};

/**
 * Short, readable adventure combat — attack / block / dodge vs 2 guards.
 */
export class CombatManager {
  private guards: Guard[] = [];
  private active = false;
  private playerHp = 100;
  private attackCd = 0;
  private dodgeCd = 0;
  private blocking = false;
  private readonly hud: HTMLElement | null;
  private readonly hpEl: HTMLElement | null;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly player: PlayerController,
    private readonly dialogue: DialogueManager,
    private readonly story: StoryDirector,
  ) {
    this.hud = document.getElementById('combat-hud');
    this.hpEl = document.getElementById('player-hp');
    app.on('update', (dt: number) => this.update(dt));
    (window as unknown as { __bellwaterStartCombat?: () => void }).__bellwaterStartCombat = () => {
      void this.begin();
    };
  }

  async begin() {
    if (this.active) return;
    this.active = true;
    this.playerHp = 100;
    this.player.flags.inCombat = true;
    this.hud?.classList.add('show');
    this.syncHp();

    const p = this.player.entity.getPosition();
    for (let i = 0; i < 2; i++) {
      const ent = new Entity(`Guard_${i}`);
      const body = new Entity('Body');
      body.addComponent('render', { type: 'capsule' });
      body.setLocalScale(0.55, 0.95, 0.55);
      body.setLocalPosition(0, 1, 0);
      const mat = new StandardMaterial();
      mat.diffuse = new Color(0.35, 0.12, 0.12);
      mat.update();
      if (body.render?.meshInstances[0]) body.render.meshInstances[0].material = mat;
      ent.addChild(body);
      ent.setPosition(p.x + (i === 0 ? -2.2 : 2.2), p.y, p.z - 3.5);
      this.root.addChild(ent);
      this.guards.push({ ent, hp: 40, hitCd: 1 + i * 0.4, alive: true });
    }
  }

  handleInput(input: ReturnType<AdventureInput['sample']>) {
    if (!this.active) return;
    this.blocking = !!input.blockHeld;
    if (input.attackPressed && this.attackCd <= 0) {
      this.attackCd = 0.45;
      this.tryAttack();
    }
    if (input.dodgePressed && this.dodgeCd <= 0) {
      this.dodgeCd = 0.85;
      // i-frames via temporary hitCd bump on guards targeting
      for (const g of this.guards) g.hitCd = Math.max(g.hitCd, 0.55);
      const pos = this.player.entity.getPosition();
      const yaw = this.player.facingYawRad;
      this.player.entity.setPosition(pos.x + Math.sin(yaw) * 1.6, pos.y, pos.z + Math.cos(yaw) * 1.6);
    }
  }

  private tryAttack() {
    const p = this.player.entity.getPosition();
    for (const g of this.guards) {
      if (!g.alive) continue;
      const gp = g.ent.getPosition();
      if (Math.hypot(gp.x - p.x, gp.z - p.z) < 2.4) {
        g.hp -= 18;
        // Flash
        g.ent.setLocalScale(1.1, 1.1, 1.1);
        setTimeout(() => g.ent.setLocalScale(1, 1, 1), 80);
        if (g.hp <= 0) {
          g.alive = false;
          g.ent.enabled = false;
        }
      }
    }
    if (this.guards.every((g) => !g.alive)) void this.victory();
  }

  private update(dt: number) {
    if (!this.active) return;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    const p = this.player.entity.getPosition();

    for (const g of this.guards) {
      if (!g.alive) continue;
      const gp = g.ent.getPosition();
      const dx = p.x - gp.x;
      const dz = p.z - gp.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.4) {
        const step = Math.min(1, (3.2 * dt) / dist);
        g.ent.setPosition(gp.x + dx * step, gp.y, gp.z + dz * step);
      }
      g.hitCd -= dt;
      if (g.hitCd <= 0 && dist < 1.7) {
        g.hitCd = 1.35;
        const dmg = this.blocking ? 4 : 12;
        this.playerHp = Math.max(0, this.playerHp - dmg);
        this.syncHp();
        if (this.playerHp <= 0) void this.defeat();
      }
    }
  }

  private syncHp() {
    if (this.hpEl) this.hpEl.style.width = `${this.playerHp}%`;
  }

  private async victory() {
    this.active = false;
    this.player.flags.inCombat = false;
    this.hud?.classList.remove('show');
    await this.dialogue.say([
      { speaker: 'narration', text: 'The guards fall back into the dark.' },
      { speaker: 'narration', text: 'Ahead — a vast chamber. Water. Lanterns. Stolen gear.' },
      {
        speaker: 'system',
        text: '🎯 STOP THE WATER THEFT\n1. Inspect the stolen gear\n2. Confront the Trader\n3. Close the floodgate with the key',
      },
    ]);
    this.story.setObjective('🔎 Inspect stolen gear in the reservoir, then confront the Trader.');
    this.story.phase = 'reservoir';
    this.story.event('bellwater.reservoir_reached');
    const drop =
      (window as unknown as { __bellwaterReservoirDrop?: { x: number; y: number; z: number } })
        .__bellwaterReservoirDrop ?? { x: -18, y: -2.2, z: -55 };
    this.player.entity.setPosition(drop.x, drop.y, drop.z);
  }

  private async defeat() {
    this.active = false;
    this.player.flags.inCombat = false;
    this.hud?.classList.remove('show');
    await this.dialogue.say([
      { speaker: 'narration', text: 'You stagger… then push back up. Try again — block and dodge.' },
    ]);
    this.playerHp = 100;
    this.syncHp();
    for (const g of this.guards) {
      g.alive = true;
      g.hp = 40;
      g.ent.enabled = true;
      g.hitCd = 1.2;
    }
    this.active = true;
    this.player.flags.inCombat = true;
    this.hud?.classList.add('show');
  }
}
