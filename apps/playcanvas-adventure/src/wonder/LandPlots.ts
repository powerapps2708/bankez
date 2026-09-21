import { BLEND_NORMAL, Color, Entity, StandardMaterial, type Application } from 'playcanvas';
import type { InteractSystem } from '../interact/InteractSystem';
import type { IslandProgress, LandPlotId } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { F, N, P, V } from '../world/AssetLibrary';
import { whisper } from './Whisper';

type PlotDef = {
  id: LandPlotId;
  title: string;
  x: number;
  z: number;
  w: number;
  d: number;
  cost: { wood?: number; stone?: number; flowers?: number; coins?: number };
  blurb: string;
};

const PLOTS: PlotDef[] = [
  {
    id: 'backyard',
    title: 'Backyard',
    x: -18,
    z: 24,
    w: 10,
    d: 8,
    cost: { wood: 2, stone: 1 },
    blurb: 'A larger yard behind your cottage.',
  },
  {
    id: 'field',
    title: 'Field',
    x: -32,
    z: 6,
    w: 14,
    d: 12,
    cost: { wood: 3, stone: 2, flowers: 1 },
    blurb: 'Open farmland for crops and fences.',
  },
  {
    id: 'shop_extension',
    title: 'Shop Yard',
    x: 26,
    z: -10,
    w: 10,
    d: 9,
    cost: { wood: 4, stone: 2, flowers: 2 },
    blurb: 'Extra space beside your town shop.',
  },
  {
    id: 'forest_edge',
    title: 'Forest Edge',
    x: -20,
    z: -36,
    w: 12,
    d: 10,
    cost: { wood: 2, stone: 3, flowers: 2 },
    blurb: 'A quiet clearing at the forest edge.',
  },
  {
    id: 'riverfront',
    title: 'Riverfront',
    x: 18,
    z: -20,
    w: 11,
    d: 8,
    cost: { wood: 3, stone: 3, flowers: 1 },
    blurb: 'Soft grass by the river banks.',
  },
  {
    id: 'town_expansion',
    title: 'Town Lot',
    x: 34,
    z: 14,
    w: 12,
    d: 10,
    cost: { wood: 5, stone: 4, flowers: 2, coins: 6 },
    blurb: 'Room for another home or workshop. Sign says: EXPAND TOWN HERE.',
  },
  {
    id: 'outskirts_west',
    title: 'West Outskirts',
    x: -55,
    z: 8,
    w: 16,
    d: 14,
    cost: { wood: 8, stone: 6, flowers: 4, coins: 25 },
    blurb: 'EXPAND THE ISLAND — claim western meadows for new builds.',
  },
  {
    id: 'outskirts_east',
    title: 'East Outskirts',
    x: 52,
    z: -6,
    w: 16,
    d: 14,
    cost: { wood: 8, stone: 6, flowers: 4, coins: 25 },
    blurb: 'EXPAND THE ISLAND — claim eastern fields for shops & gardens.',
  },
];

/**
 * Purchasable land — physical territory expands when bought.
 */
export class LandPlots {

  private groundSample: ((x: number, z: number) => number) | null = null;

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSample = fn;
  }

  private gy(x: number, z: number, lift = 0) {
    return (this.groundSample ? this.groundSample(x, z) : 0) + lift;
  }
  private markers = new Map<LandPlotId, Entity>();
  private beams: Entity[] = [];
  private glowPulse = 0;
  private pulseAccum = 0;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly lib: AssetLibrary,
    private readonly interacts: InteractSystem,
    private readonly progress: IslandProgress,
  ) {
    void this.app;
  }

  async init() {
    for (const plot of PLOTS) {
      if (this.progress.ownsLand(plot.id)) {
        await this.materializeOwned(plot, false);
      } else {
        await this.spawnForSale(plot);
      }
    }
  }

  update(_dt: number) {
    // Beams are static — pulsing caused needless work every frame
  }

  private async spawnForSale(plot: PlotDef) {
    const group = new Entity(`LandSale_${plot.id}`);
    group.setPosition(plot.x, this.gy(plot.x, plot.z), plot.z);
    this.root.addChild(group);
    this.markers.set(plot.id, group);

    // Subtle stake only — no giant glowing pads flooding the lawn
    const stake = new Entity('LandStake');
    stake.addComponent('render', { type: 'cylinder' });
    stake.setLocalScale(0.12, 1.1, 0.12);
    stake.setLocalPosition(0, 0.55, 0);
    applyMat(stake, solid(0.35, 0.28, 0.18));
    group.addChild(stake);

    const tip = new Entity('LandTip');
    tip.addComponent('render', { type: 'sphere' });
    tip.setLocalScale(0.22, 0.22, 0.22);
    tip.setLocalPosition(0, 1.25, 0);
    applyMat(tip, softBeam());
    group.addChild(tip);

    await this.lib.spawn(P('fence'), `SaleFence_${plot.id}`, [0, 0, 1.2], {
      parent: group,
      scale: 0.9,
    });

    // Tall readable board so players see “buy / expand here” from the door
    const board = new Entity('SaleBoard');
    board.addComponent('render', { type: 'box' });
    board.setLocalScale(2.2, 1.1, 0.1);
    board.setLocalPosition(0, 1.6, 0.4);
    applyMat(board, solid(0.2, 0.14, 0.08));
    group.addChild(board);
    const tip2 = new Entity('SaleGlow');
    tip2.addComponent('render', { type: 'sphere' });
    tip2.setLocalScale(0.28, 0.28, 0.28);
    tip2.setLocalPosition(0, 2.35, 0.4);
    applyMat(tip2, softBeam());
    group.addChild(tip2);

    this.interacts.add({
      id: `land_buy_${plot.id}`,
      kind: 'use',
      prompt:
        plot.id.startsWith('outskirts')
          ? `Expand — ${plot.title}`
          : `Buy land — ${plot.title}`,
      detail: `Need ${fmtCost(plot.cost)}`,
      position: { x: plot.x, y: 1, z: plot.z },
      radius: 3.2,
      once: false,
      onActivate: () => void this.tryBuy(plot),
    });

    this.interacts.add({
      id: `land_look_${plot.id}`,
      kind: 'inspect',
      prompt: 'Read land sign',
      position: { x: plot.x, y: 1, z: plot.z + 1.2 },
      radius: 2.4,
      onActivate: () =>
        whisper(
          `${plot.id.startsWith('outskirts') ? 'EXPAND AREA' : 'BUY LAND'} — ${plot.title}. ${plot.blurb} (${fmtCost(plot.cost)})`,
        ),
    });
  }

  private async tryBuy(plot: PlotDef) {
    if (this.progress.ownsLand(plot.id)) return;
    if (!this.progress.canAffordLand(plot.cost)) {
      whisper(`Need ${fmtCost(plot.cost)} to claim this land.`);
      return;
    }
    if (!this.progress.buyLand(plot.id, plot.cost)) return;

    const buy = this.interacts.items.find((x) => x.id === `land_buy_${plot.id}`);
    if (buy) buy.consumed = true;
    const look = this.interacts.items.find((x) => x.id === `land_look_${plot.id}`);
    if (look) look.consumed = true;

    const marker = this.markers.get(plot.id);
    if (marker) {
      marker.destroy();
      this.markers.delete(plot.id);
    }

    await this.materializeOwned(plot, true);
    whisper(`This land is yours — ${plot.title}.`);
  }

  private async materializeOwned(plot: PlotDef, animate: boolean) {
    const group = new Entity(`LandOwned_${plot.id}`);
    group.setPosition(plot.x, this.gy(plot.x, plot.z), plot.z);
    this.root.addChild(group);

    const pad = new Entity('OwnedPad');
    pad.addComponent('render', { type: 'box' });
    pad.setLocalScale(plot.w, 0.05, plot.d);
    pad.setLocalPosition(0, 0.025, 0);
    applyMat(pad, ownedPad());
    group.addChild(pad);

    if (plot.id === 'backyard') {
      await this.lib.spawn(N('Flower_3_Group'), 'YardFl', [-2, 0, 1], { parent: group, scale: 1.4 });
      await this.lib.spawn(N('Bush_Common_Flowers'), 'YardBush', [2.5, 0, -1], {
        parent: group,
        scale: 1.3,
      });
      await this.lib.spawn(P('lantern'), 'YardLamp', [3, 0, 2], { parent: group, scale: 1.1 });
    } else if (plot.id === 'field') {
      for (let i = 0; i < 4; i++) {
        await this.lib.spawn(V('Prop_WoodenFence_Single'), `FieldF_${i}`, [-4 + i * 2.5, 0, 4], {
          parent: group,
        });
      }
      await this.lib.spawn(N('Grass_Wispy_Tall'), 'CropA', [-2, 0, 0], { parent: group, scale: 1.6 });
      await this.lib.spawn(N('Grass_Wispy_Tall'), 'CropB', [1, 0, -1], { parent: group, scale: 1.5 });
      await this.lib.spawn(N('Grass_Common_Tall'), 'CropC', [3, 0, 1], { parent: group, scale: 1.4 });
    } else if (plot.id === 'shop_extension') {
      await this.lib.spawn(P('stall'), 'ExtStall', [0, 0, 2], {
        parent: group,
        scale: 1.05,
        rotationY: 180,
      });
      await this.lib.spawn(F('bench'), 'ExtBench', [2, 0, 1], {
        parent: group,
        scale: 0.15,
        rotationY: -25,
      });
    } else if (plot.id === 'forest_edge') {
      await this.lib.spawn(N('CommonTree_1'), 'EdgeTree', [-3, 0, -2], { parent: group, scale: 1.2 });
      await this.lib.spawn(N('Mushroom_Common'), 'EdgeShroom', [2, 0, 1], { parent: group, scale: 1.6 });
      await this.lib.spawn(N('Fern_1'), 'EdgeFern', [1, 0, -2], { parent: group, scale: 1.3 });
    } else if (plot.id === 'riverfront') {
      await this.lib.spawn(N('Flower_4_Group'), 'RivFl', [-2, 0, 1], { parent: group, scale: 1.35 });
      await this.lib.spawn(F('bench'), 'RivBench', [1.5, 0, 0], {
        parent: group,
        scale: 0.15,
        rotationY: 15,
      });
      await this.lib.spawn(P('lantern'), 'RivLamp', [-3, 0, -1], { parent: group, scale: 1.1 });
    } else if (plot.id === 'outskirts_west' || plot.id === 'outskirts_east') {
      await this.lib.spawn(P('fence'), 'OutFence', [0, 0, 5], { parent: group, scale: 1.3 });
      await this.lib.spawn(N('Flower_3_Group'), 'OutFl', [-3, 0, 0], { parent: group, scale: 1.4 });
      await this.lib.spawn(N('CommonTree_1'), 'OutTree', [4, 0, -2], { parent: group, scale: 1.25 });
      await this.lib.spawn(P('lantern'), 'OutLamp', [-4, 0, 3], { parent: group, scale: 1.15 });
      const foundation = new Entity('ExpandPad');
      foundation.addComponent('render', { type: 'box' });
      foundation.setLocalScale(8, 0.07, 6);
      foundation.setLocalPosition(0, 0.05, 0);
      applyMat(foundation, softPad());
      group.addChild(foundation);
    } else {
      await this.lib.spawn(P('fence'), 'TownLotFence', [0, 0, 3.5], { parent: group, scale: 1.15 });
      await this.lib.spawn(N('Flower_3_Group'), 'LotFl', [-2, 0, -1], { parent: group, scale: 1.3 });
      const foundation = new Entity('FutureFoundation');
      foundation.addComponent('render', { type: 'box' });
      foundation.setLocalScale(5, 0.08, 4);
      foundation.setLocalPosition(0, 0.06, -1);
      applyMat(foundation, softPad());
      group.addChild(foundation);
    }

    if (animate) {
      const lite =
        typeof document !== 'undefined' &&
        (document.body.classList.contains('touch-play') ||
          document.body.classList.contains('embedded'));
      if (!lite) {
        group.setLocalScale(0.2, 0.2, 0.2);
        await tweenScale(this.app, group, 1, 0.65);
      }
    }
  }
}

function softPad() {
  const m = new StandardMaterial();
  m.diffuse = new Color(0.45, 0.55, 0.42);
  m.emissive = new Color(0.08, 0.14, 0.12);
  m.opacity = 0.72;
  m.blendType = BLEND_NORMAL;
  m.useLighting = true;
  m.update();
  return m;
}

function ownedPad() {
  const m = new StandardMaterial();
  m.diffuse = new Color(0.38, 0.52, 0.34);
  m.emissive = new Color(0.04, 0.08, 0.03);
  m.shininess = 20;
  m.update();
  return m;
}

function softBeam() {
  const m = new StandardMaterial();
  m.diffuse = new Color(0.55, 0.85, 1);
  m.emissive = new Color(0.25, 0.55, 0.7);
  m.opacity = 0.45;
  m.blendType = BLEND_NORMAL;
  m.useLighting = false;
  m.update();
  return m;
}

function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.shininess = 14;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}

function fmtCost(c: { wood?: number; stone?: number; flowers?: number; coins?: number }) {
  const parts: string[] = [];
  if (c.wood) parts.push(`${c.wood} wood`);
  if (c.stone) parts.push(`${c.stone} stone`);
  if (c.flowers) parts.push(`${c.flowers} flowers`);
  if (c.coins) parts.push(`${c.coins} coins`);
  return parts.join(' · ');
}

function tweenScale(app: Application, ent: Entity, target: number, sec: number) {
  return new Promise<void>((resolve) => {
    let t = 0;
    let settled = false;
    const start = ent.getLocalScale().x;
    const finish = () => {
      if (settled) return;
      settled = true;
      app.off('update', fn);
      ent.setLocalScale(target, target, target);
      resolve();
    };
    const fn = (dt: number) => {
      t += dt;
      const k = Math.min(1, t / Math.max(0.01, sec));
      const e = 1 - (1 - k) * (1 - k);
      const s = start + (target - start) * e;
      ent.setLocalScale(s, s, s);
      if (k >= 1) finish();
    };
    window.setTimeout(finish, Math.max(80, sec * 1000 + 250));
    app.on('update', fn);
  });
}
