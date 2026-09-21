import {
  ADDRESS_CLAMP_TO_EDGE,
  Color,
  Entity,
  FILTER_LINEAR,
  PIXELFORMAT_RGBA8,
  StandardMaterial,
  Texture,
  type Application,
  BLEND_NORMAL,
} from 'playcanvas';
import type { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import type { InteractSystem } from '../interact/InteractSystem';
import type { GardenStyle, IslandProgress, ShopStyle } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { F, N, P, V } from '../world/AssetLibrary';
import { CELL, buildModularHouse } from '../world/ModularHouse';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { HouseZones } from '../world/HouseZones';
import { whisper } from './Whisper';
import { createVillager } from './Villagers';
import { isLitePlay } from '../perf/litePlay';
import { getAudio } from '../audio/AudioManager';
import { SHOP_CHOICES, shopFootprint } from './ShopCatalog';
import {
  dressBookshopInterior,
  dressCafeInterior,
  dressFloristInterior,
  dressGeneralInterior,
  dressRestaurantInterior,
  dressShopExterior,
  dressToyShopInterior,
  hangCuteShopSign,
  paintShopBuilding,
} from './ShopLooks';
import { sparkBurst, tweenScaleIn } from './Juice';

type LotDef = {
  id: string;
  kind: 'shop' | 'garden';
  title: string;
  hint: string;
  x: number;
  z: number;
  cost: { wood: number; stone: number; flowers: number; coins?: number };
};

type GardenChoice = { id: GardenStyle; title: string; blurb: string; tag: string };
const GARDEN_CHOICES: GardenChoice[] = [
  { id: 'cottage', title: 'Cottage', blurb: 'Soft flower beds and a lantern seat.', tag: 'Pretty' },
  { id: 'vegetable', title: 'Veggie', blurb: 'Crop rows and crates for harvests.', tag: 'Fresh' },
  { id: 'magical', title: 'Magical', blurb: 'Glowcaps and wonder for explorers.', tag: 'Glow' },
];

/**
 * Empty meadow / east pasture → shop lots you choose.
 * Gardens plus every shop style (bakery, florist, bookshop, restaurant, café, toys, general).
 * Avoids the 3 cottages (home ~-10,18 · neighbors ~28,8 · ~38,-6) and main shop ~18,-4.
 */
const LOTS: LotDef[] = [
  // —— Behind the tree line (north meadow) ——
  {
    id: 'meadow_shop_n',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'North avenue — open a cute shop.',
    x: 14,
    z: 42,
    cost: { wood: 3, stone: 1, flowers: 1, coins: 4 },
  },
  {
    id: 'meadow_shop_w',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Behind the trees — west shop lot.',
    x: -16,
    z: 44,
    cost: { wood: 3, stone: 1, flowers: 1, coins: 4 },
  },
  {
    id: 'meadow_shop_c',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Center meadow shop — fills the empty lawn.',
    x: 0,
    z: 52,
    cost: { wood: 3, stone: 1, flowers: 1, coins: 4 },
  },
  {
    id: 'meadow_shop_ne',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'North-east meadow shop.',
    x: 28,
    z: 48,
    cost: { wood: 3, stone: 1, flowers: 1, coins: 5 },
  },
  {
    id: 'shore_shop_a',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Near the north shore.',
    x: -12,
    z: 66,
    cost: { wood: 3, stone: 2, flowers: 1, coins: 5 },
  },
  {
    id: 'shore_shop_b',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Shore promenade shop.',
    x: 16,
    z: 68,
    cost: { wood: 3, stone: 2, flowers: 1, coins: 5 },
  },
  {
    id: 'meadow_garden',
    kind: 'garden',
    title: 'BUILD GARDEN HERE',
    hint: 'One soft garden near the shore.',
    x: 40,
    z: 62,
    cost: { wood: 1, stone: 1, flowers: 2, coins: 2 },
  },
  // —— Empty east / right side of the island ——
  {
    id: 'east_shop_a',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'East pasture — empty land for your shop.',
    x: 52,
    z: -8,
    cost: { wood: 3, stone: 2, flowers: 1, coins: 5 },
  },
  {
    id: 'east_shop_b',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'East ridge storefront.',
    x: 62,
    z: 6,
    cost: { wood: 3, stone: 2, flowers: 1, coins: 5 },
  },
  {
    id: 'east_shop_c',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Far east field shop.',
    x: 68,
    z: -22,
    cost: { wood: 4, stone: 2, flowers: 1, coins: 6 },
  },
  {
    id: 'east_shop_d',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'East lane corner.',
    x: 48,
    z: 22,
    cost: { wood: 3, stone: 1, flowers: 1, coins: 5 },
  },
  {
    id: 'east_shop_e',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'East rise shop.',
    x: 58,
    z: -36,
    cost: { wood: 4, stone: 2, flowers: 1, coins: 6 },
  },
  {
    id: 'square_shop',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'By the town square.',
    x: 8,
    z: -14,
    cost: { wood: 3, stone: 2, flowers: 1, coins: 5 },
  },
  {
    id: 'lane_shop_e',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Lane toward the neighbors.',
    x: 22,
    z: 28,
    cost: { wood: 3, stone: 1, flowers: 1, coins: 5 },
  },
  {
    id: 'west_shop',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'West meadows shop.',
    x: -48,
    z: 18,
    cost: { wood: 4, stone: 2, flowers: 2, coins: 6 },
  },
  {
    id: 'field_shop',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'South field lane shop.',
    x: 18,
    z: -28,
    cost: { wood: 4, stone: 2, flowers: 1, coins: 6 },
  },
  {
    id: 'south_shop',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Toward the mountain path.',
    x: -12,
    z: -48,
    cost: { wood: 4, stone: 2, flowers: 1, coins: 7 },
  },
  {
    id: 'river_garden',
    kind: 'garden',
    title: 'BUILD GARDEN HERE',
    hint: 'Quiet garden downriver.',
    x: -44,
    z: -20,
    cost: { wood: 2, stone: 1, flowers: 2, coins: 3 },
  },
];

const FAR_LOTS: LotDef[] = [
  {
    id: 'far_shop_a',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Far-shore market — after mountain unlock.',
    x: -48,
    z: -275,
    cost: { wood: 8, stone: 6, flowers: 4, coins: 20 },
  },
  {
    id: 'far_garden_a',
    kind: 'garden',
    title: 'BUILD GARDEN HERE',
    hint: 'Alpine garden on the unlocked far shore.',
    x: -18,
    z: -270,
    cost: { wood: 5, stone: 5, flowers: 6, coins: 15 },
  },
  {
    id: 'far_shop_b',
    kind: 'shop',
    title: 'BUILD SHOP HERE',
    hint: 'Second far-shore storefront.',
    x: -30,
    z: -290,
    cost: { wood: 8, stone: 7, flowers: 5, coins: 25 },
  },
];

/**
 * Visible build lots — always asks which shop/garden to build,
 * then materializes a cute distinct exterior.
 */
export class TownLots {

  private groundSample: ((x: number, z: number) => number) | null = null;

  setGroundSampler(fn: (x: number, z: number) => number) {
    this.groundSample = fn;
  }

  private gy(x: number, z: number, lift = 0) {
    return (this.groundSample ? this.groundSample(x, z) : 0) + lift;
  }
  private saleTimers = new Map<string, number>();
  private workers: Entity[] = [];
  private choosing = false;
  private choiceIndex = 0;
  private pending: LotDef | null = null;
  private preview: Entity | null = null;
  private overlay: HTMLElement | null = null;
  private camera: ThirdPersonCamera | null = null;
  private camRestore: { yaw: number; pitch: number; distance: number } | null = null;
  /** Fired when an extra shop lot is built (for town shoppers). */
  onShopBuilt: ((style: ShopStyle, x: number, z: number) => void) | null = null;

  constructor(
    private readonly app: Application,
    private readonly root: Entity,
    private readonly lib: AssetLibrary,
    private readonly collisions: CollisionWorld,
    private readonly interacts: InteractSystem,
    private readonly houses: HouseZones,
    private readonly progress: IslandProgress,
  ) {
    void this.app;
  }

  setCamera(camera: ThirdPersonCamera) {
    this.camera = camera;
  }

  get isChoosing() {
    return this.choosing;
  }

  async init() {
    this.overlay = document.getElementById('build-choice-overlay');
    this.bindOverlay();
    for (const lot of LOTS) {
      try {
        if (this.progress.hasExtraLot(lot.id)) {
          const saved = this.progress.data.extraLots.find((l) => l.id === lot.id)!;
          await this.materialize(lot, saved.style);
        } else {
          await this.spawnForSale(lot);
        }
      } catch (err) {
        console.warn('[TownLots] lot failed', lot.id, err);
        try {
          await this.spawnForSale(lot);
        } catch {
          /* skip */
        }
      }
    }
    if (this.progress.data.mountainFarUnlocked) {
      await this.initFarShore();
    }
  }

  async initFarShore() {
    for (const lot of FAR_LOTS) {
      if (this.progress.hasExtraLot(lot.id)) {
        const saved = this.progress.data.extraLots.find((l) => l.id === lot.id)!;
        await this.materialize(lot, saved.style);
      } else {
        await this.spawnForSale(lot);
      }
    }
  }

  update(dt: number) {
    for (const lot of this.progress.data.extraLots) {
      if (lot.kind !== 'shop') continue;
      const t = (this.saleTimers.get(lot.id) ?? 0) + dt;
      if (t >= 22) {
        this.saleTimers.set(lot.id, 0);
        this.progress.addCoins(5);
      } else {
        this.saleTimers.set(lot.id, t);
      }
    }
  }

  private bindOverlay() {
    const overlay = this.overlay;
    if (!overlay || (overlay as HTMLElement & { __lotsBound?: boolean }).__lotsBound) return;
    (overlay as HTMLElement & { __lotsBound?: boolean }).__lotsBound = true;

    overlay.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (!this.choosing) return;
        e.preventDefault();
        e.stopPropagation();
        const i = Number((btn as HTMLElement).dataset.choice);
        if (!Number.isFinite(i)) return;
        this.choiceIndex = i;
        void this.refreshPreview();
        this.renderLabels();
      });
    });
    overlay.querySelector('#build-confirm')?.addEventListener('click', (e) => {
      if (!this.choosing) return;
      e.preventDefault();
      e.stopPropagation();
      void this.confirm();
    });
    overlay.querySelector('#build-cancel')?.addEventListener('click', (e) => {
      if (!this.choosing) return;
      e.preventDefault();
      e.stopPropagation();
      this.closeChooser();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.choosing) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        void this.confirm();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        this.closeChooser();
      } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
        const i = Number(e.code.slice(-1)) - 1;
        this.choiceIndex = i;
        void this.refreshPreview();
        this.renderLabels();
      }
    });
  }

  private async spawnForSale(lot: LotDef) {
    const group = new Entity(`TownLot_${lot.id}`);
    group.setPosition(lot.x, this.gy(lot.x, lot.z), lot.z);
    this.root.addChild(group);

    const pad = new Entity('LotPad');
    pad.addComponent('render', { type: 'box' });
    pad.setLocalScale(6.5, 0.06, 5.5);
    pad.setLocalPosition(0, 0.03, 0);
    applyMat(pad, lot.kind === 'shop' ? solid(0.42, 0.36, 0.28) : solid(0.32, 0.42, 0.3));
    group.addChild(pad);

    await this.lib.spawn(P('fence'), `LotFence_${lot.id}`, [0, 0, 2.4], {
      parent: group,
      scale: 1.05,
    });
    await this.lib.spawn(P('lantern'), `LotLamp_${lot.id}`, [-2.6, 0, -2], {
      parent: group,
      scale: 1.05,
    });

    hangBoard(this.app, group, lot.title, fmt(lot.cost));

    this.interacts.add({
      id: `townlot_buy_${lot.id}`,
      kind: 'use',
      prompt: lot.kind === 'shop' ? 'Choose shop' : 'Choose garden',
      detail: `Need ${fmt(lot.cost)}`,
      position: { x: lot.x, y: 1, z: lot.z },
      radius: 5.5,
      once: false,
      onActivate: () => this.openChooser(lot),
    });
    // No competing "read sign" — it was stealing Buy focus
  }

  private openChooser(lot: LotDef) {
    if (this.progress.hasExtraLot(lot.id)) return;
    if (!this.progress.canAffordLand(lot.cost)) {
      whisper(`Need ${fmt(lot.cost)} to build here.`);
      return;
    }
    if (document.pointerLockElement) document.exitPointerLock?.();
    getAudio()?.playUi();
    this.pending = lot;
    this.choosing = true;
    this.choiceIndex = 0;
    document.body.classList.add('choosing-build');
    if (this.overlay) {
      this.overlay.classList.add('show');
      this.overlay.style.display = 'grid';
      this.overlay.style.pointerEvents = 'auto';
    }
    this.focusLotCamera(lot);
    this.renderLabels();
    void this.refreshPreview();
    const onPhone =
      document.body.classList.contains('touch-play') || document.body.classList.contains('embedded');
    whisper(
      lot.kind === 'shop'
        ? onPhone
          ? 'Swipe shops → pick one, then tap Build shop.'
          : 'Pick Bakery, Florist, or Bookshop — then click Build shop (or press Enter).'
        : onPhone
          ? 'Swipe styles → pick one, then tap Plant garden.'
          : 'Pick a garden style — then click Plant garden (or press Enter).',
    );
  }

  private closeChooser() {
    this.choosing = false;
    this.pending = null;
    document.body.classList.remove('choosing-build');
    if (this.overlay) {
      this.overlay.classList.remove('show');
      this.overlay.style.display = 'none';
    }
    this.unfocusLotCamera();
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
  }

  private focusLotCamera(lot: LotDef) {
    if (!this.camera) return;
    this.camRestore = {
      yaw: this.camera.yaw,
      pitch: this.camera.pitch,
      distance: this.camera.distance,
    };
    this.camera.setShot([lot.x, 5.0, lot.z + 10], [lot.x, 1.0, lot.z - 0.4], { fov: 44 });
  }

  private unfocusLotCamera() {
    if (!this.camera) return;
    this.camera.endCinematic(this.camRestore ?? undefined);
    this.camRestore = null;
  }

  private renderLabels() {
    if (!this.overlay || !this.pending) return;
    const lot = this.pending;
    const shop = lot.kind === 'shop';
    const choices = shop ? SHOP_CHOICES : GARDEN_CHOICES;

    const kicker = this.overlay.querySelector('#build-kicker');
    if (kicker) kicker.textContent = lot.hint;
    const title = this.overlay.querySelector('#build-title');
    if (title) title.textContent = shop ? 'Open a Shop' : 'Plant a Garden';
    const confirm = this.overlay.querySelector('#build-confirm');
    if (confirm) confirm.textContent = shop ? 'Build shop' : 'Plant garden';

    choices.forEach((c, i) => {
      const btn = this.overlay?.querySelector(`[data-choice="${i}"]`) as HTMLElement | null;
      if (!btn) return;
      btn.style.display = '';
      const name = btn.querySelector('.name');
      const tag = btn.querySelector('.tag');
      if (name) name.textContent = c.title;
      if (tag) tag.textContent = c.tag;
      btn.classList.toggle('active', i === this.choiceIndex);
    });
    this.overlay.querySelectorAll('[data-choice]').forEach((el) => {
      const btn = el as HTMLElement;
      const i = Number(btn.dataset.choice);
      if (!choices[i]) btn.style.display = 'none';
    });
    const blurb = this.overlay.querySelector('#build-blurb');
    if (blurb) blurb.textContent = choices[this.choiceIndex]?.blurb ?? '';

    const cost = this.overlay.querySelector('#build-cost');
    if (cost) {
      const d = this.progress.data;
      cost.innerHTML = `
        <span class="chip">Coins <strong>${lot.cost.coins ?? 0}</strong> <em style="opacity:.5">/ ${d.coins}</em></span>
        <span class="chip">Wood <strong>${lot.cost.wood}</strong> <em style="opacity:.5">/ ${d.wood}</em></span>
        <span class="chip">Stone <strong>${lot.cost.stone}</strong> <em style="opacity:.5">/ ${d.stone}</em></span>
        <span class="chip">Flowers <strong>${lot.cost.flowers}</strong> <em style="opacity:.5">/ ${d.flowers}</em></span>
      `;
    }
  }

  private async refreshPreview() {
    if (!this.pending) return;
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }
    const lot = this.pending;
    if (lot.kind === 'shop') {
      const style = SHOP_CHOICES[this.choiceIndex].id;
      this.preview = await dressShopExterior(this.lib, this.root, style, lot.x, lot.z, true, this.app);
    } else {
      const style = GARDEN_CHOICES[this.choiceIndex].id;
      this.preview = await this.spawnGardenPreview(lot, style);
    }
  }

  private async confirm() {
    const lot = this.pending;
    if (!lot) return;
    if (!this.progress.canAffordLand(lot.cost)) {
      whisper(`Need ${fmt(lot.cost)}.`);
      return;
    }
    if (!this.progress.canAfford(lot.cost)) return;
    this.progress.spend({ wood: lot.cost.wood, stone: lot.cost.stone, flowers: lot.cost.flowers });
    if ((lot.cost.coins ?? 0) > 0) {
      if (this.progress.coins < (lot.cost.coins ?? 0)) {
        this.progress.addResource('wood', lot.cost.wood);
        this.progress.addResource('stone', lot.cost.stone);
        this.progress.addResource('flowers', lot.cost.flowers);
        whisper(`Need ${fmt(lot.cost)}.`);
        return;
      }
      this.progress.addCoins(-(lot.cost.coins ?? 0));
    }

    const style =
      lot.kind === 'shop' ? SHOP_CHOICES[this.choiceIndex].id : GARDEN_CHOICES[this.choiceIndex].id;

    this.progress.addExtraLot({ id: lot.id, kind: lot.kind, style });

    const buy = this.interacts.items.find((x) => x.id === `townlot_buy_${lot.id}`);
    if (buy) buy.consumed = true;

    const marker = this.root.findByName(`TownLot_${lot.id}`);
    if (marker) marker.destroy();
    if (this.preview) {
      this.preview.destroy();
      this.preview = null;
    }

    const pendingLot = lot;
    this.closeChooser();
    getAudio()?.playBell(0.4);
    await this.materialize(pendingLot, style);
    whisper(
      pendingLot.kind === 'shop'
        ? `Cute ${style} opens — customers tip +5 coins.`
        : `Garden planted — ${style}.`,
    );
  }

  private async materialize(lot: LotDef, style: string) {
    if (lot.kind === 'shop') {
      await this.spawnShop(lot, style as ShopStyle);
    } else {
      await this.spawnGarden(lot, style as GardenStyle);
    }
  }

  private async spawnShop(lot: LotDef, style: ShopStyle) {
    const { w: widthCells, d: depthCells } = shopFootprint(style);
    const origin: [number, number, number] = [
      lot.x - ((widthCells - 1) * CELL) / 2,
      this.gy(lot.x, lot.z),
      lot.z - 3,
    ];
    await buildModularHouse(
      this.lib,
      this.root,
      {
        name: `ExtraShop_${lot.id}`,
        origin,
        widthCells,
        depthCells,
        style: style === 'bookshop' || style === 'restaurant' ? 'brick' : 'plaster',
        doorSide: 'south',
        fancy: true,
        shopfront: style === 'flower' || style === 'cafe' || style === 'toystore',
        bare: true,
        doorStartOpen: true,
        enterable: true,
        collide: true,
      },
      this.collisions,
      this.interacts,
      this.houses,
    );

    const house = this.root.findByName(`ExtraShop_${lot.id}`) as Entity | null;
    if (house) {
      try {
        paintShopBuilding(house, style, widthCells, depthCells);
      } catch (err) {
        console.warn('[TownLots] paint shop failed', err);
      }
      try {
        await this.furnishShop(house, style, widthCells, depthCells);
      } catch (err) {
        console.warn('[TownLots] furnish failed', err);
      }
      await this.spawnWorker(house, style, widthCells);
      try {
        hangCuteShopSign(this.app, house, style, widthCells);
      } catch (err) {
        console.warn('[TownLots] hanging sign failed', err);
      }
      if (!isLitePlay()) {
        house.setLocalScale(0.12, 0.12, 0.12);
        await tweenScaleIn(this.app, house, 0.12, 1, 0.72);
        sparkBurst(this.app, this.root, lot.x, 1.4, lot.z, new Color(1, 0.85, 0.55));
      }
    }
    const yard = await dressShopExterior(this.lib, this.root, style, lot.x, lot.z, false);
    if (yard && !isLitePlay()) {
      yard.setLocalScale(0.2, 0.2, 0.2);
      await tweenScaleIn(this.app, yard, 0.2, 1, 0.55);
    }
    this.onShopBuilt?.(style, lot.x, lot.z);
  }

  private async spawnGardenPreview(lot: LotDef, style: GardenStyle) {
    const group = new Entity('GardenPreview');
    group.setPosition(lot.x, this.gy(lot.x, lot.z, 0.08), lot.z);
    this.root.addChild(group);
    if (style === 'cottage' || style === 'magical') {
      await this.lib.spawn(N('Flower_3_Group'), 'gp1', [-1.2, 0, -0.4], { parent: group, scale: 1.3 });
      await this.lib.spawn(N('Flower_4_Group'), 'gp2', [1.2, 0, 0.5], { parent: group, scale: 1.25 });
    } else {
      await this.lib.spawn(N('Grass_Wispy_Tall'), 'gv1', [-1, 0, 0], { parent: group, scale: 1.4 });
      await this.lib.spawn(V('Prop_Crate'), 'gv2', [1.1, 0, 0.6], { parent: group, scale: 0.5 });
    }
    return group;
  }

  private async spawnGarden(lot: LotDef, style: GardenStyle) {
    const group = new Entity(`ExtraGarden_${lot.id}`);
    group.setPosition(lot.x, this.gy(lot.x, lot.z), lot.z);
    this.root.addChild(group);
    if (style === 'cottage') {
      await this.lib.spawn(N('Flower_3_Group'), 'g1', [-1.4, 0, -0.6], { parent: group, scale: 1.4 });
      await this.lib.spawn(N('Flower_4_Group'), 'g2', [1.3, 0, 0.5], { parent: group, scale: 1.35 });
      await this.lib.spawn(N('Bush_Common_Flowers'), 'g2b', [0, 0, 1.4], { parent: group, scale: 1.2 });
      await this.lib.spawn(P('lantern'), 'g3', [2, 0, -1], { parent: group, scale: 1.05 });
      await this.lib.spawn(F('bench'), 'g4', [-2, 0, 1.2], { parent: group, scale: 0.14, rotationY: 20 });
    } else if (style === 'magical') {
      await this.lib.spawn(N('Mushroom_Common'), 'm1', [-1.2, 0, 0.2], { parent: group, scale: 1.8 });
      await this.lib.spawn(N('Flower_3_Group'), 'm2', [1.4, 0, -0.5], { parent: group, scale: 1.3 });
      await this.lib.spawn(N('Fern_1'), 'm3', [0.2, 0, 1.2], { parent: group, scale: 1.4 });
      await this.lib.spawn(P('lantern'), 'm4', [-2, 0, -1.2], { parent: group, scale: 1.1 });
    } else {
      await this.lib.spawn(N('Grass_Wispy_Tall'), 'v1', [-1, 0, 0], { parent: group, scale: 1.5 });
      await this.lib.spawn(N('Grass_Common_Tall'), 'v2', [1.2, 0, 0.4], { parent: group, scale: 1.4 });
      await this.lib.spawn(V('Prop_Crate'), 'v3', [-1.6, 0, 1.2], { parent: group, scale: 0.55 });
      await this.lib.spawn(V('Prop_WoodenFence_Single'), 'v4', [2, 0, -1], { parent: group, scale: 1 });
    }
    hangBoard(this.app, group, 'GARDEN', style);
  }

  private async furnishShop(
    house: Entity,
    style: ShopStyle,
    widthCells: number,
    depthCells: number,
  ) {
    const FS = 0.16;
    const midX = Math.floor(widthCells / 2) * CELL;
    const innerZ = (depthCells - 1) * CELL;
    const place = async (url: string, name: string, local: [number, number, number], rot = 0, sc = 1) => {
      const ent = await this.lib.spawn(url, `XL_${name}`, [0, 0, 0], {
        parent: house,
        rotationY: rot,
        scale: FS * sc,
      });
      if (ent) ent.setLocalPosition(local[0], local[1], local[2]);
    };

    await place(F('rugRectangle'), 'Rug', [midX, 0.02, innerZ * 0.45], 0, 1.1);
    if (style === 'bakery') {
      await place(F('table'), 'Counter', [midX, 0, 2.2], 0, 1.3);
      await place(V('Prop_Crate'), 'Cakes', [midX + 0.55, 0, 1.65], 12, 0.45 / FS);
      await place(V('Prop_Crate'), 'Bread', [midX - 0.5, 0, 1.7], -8, 0.4 / FS);
      await place(F('tableCloth'), 'Display', [midX + 1.5, 0, 2.1], 10, 1);
      await place(F('cabinetBed'), 'Oven', [1.0, 0, innerZ - 0.35], 180, 1.05);
      await place(F('chair'), 'Seat', [midX + 1.3, 0, 3.0], -15, 1);
    } else if (style === 'flower') {
      dressFloristInterior(house, widthCells, depthCells);
      const deep = Math.max(innerZ - 1.2, 5.5);
      await place(F('table'), 'CounterWood', [midX, 0, 5.2], 0, 1.1);
      await place(F('pottedPlant'), 'P1', [1.3, 0, 4.8], 0, 0.75);
      await place(F('pottedPlant'), 'P2', [(widthCells - 1) * CELL - 0.55, 0, 4.9], 15, 0.7);
      await place(N('Flower_3_Group'), 'BloomA', [1.4, 0, deep], 0, 0.35 / FS);
      await place(N('Flower_4_Group'), 'BloomB', [(widthCells - 1) * CELL - 0.9, 0, deep], 25, 0.32 / FS);
      await place(F('bench'), 'Bench', [midX, 0, Math.min(innerZ - 2.0, 7.0)], 0, 0.95);
    } else if (style === 'bookshop') {
      dressBookshopInterior(house, widthCells, depthCells);
      await place(F('desk'), 'Desk', [midX + 1.2, 0, 1.7], 180, 1);
      await place(F('chairRounded'), 'Chair', [midX + 1.4, 0, 2.4], 0, 1);
      await place(F('books'), 'B1', [midX + 0.5, 0, 1.5], 10, 0.95);
      await place(F('books'), 'B2', [midX + 0.9, 0.32, 1.45], -5, 0.9);
    } else if (style === 'restaurant') {
      dressRestaurantInterior(house, widthCells, depthCells);
      await place(F('table'), 'Service', [midX, 0, 2.0], 0, 1.2);
      await place(F('tableCloth'), 'SetA', [midX - 1.5, 0, 3.3], 0, 0.95);
      await place(F('chair'), 'CA', [midX - 1.5, 0, 4.0], 180, 1);
      await place(F('tableCloth'), 'SetB', [midX + 1.5, 0, 3.5], 8, 0.95);
      await place(F('chair'), 'CB', [midX + 1.5, 0, 4.2], 180, 1);
      await place(F('cabinetBed'), 'Kitchen', [1.0, 0, innerZ - 0.4], 180, 1);
    } else if (style === 'cafe') {
      dressCafeInterior(house, widthCells, depthCells);
      await place(F('table'), 'Bar', [midX, 0, 2.1], 0, 1.15);
      await place(F('chair'), 'S1', [midX + 1.1, 0, 2.85], -18, 1);
      await place(F('tableRound'), 'Corner', [midX + 1.4, 0, innerZ - 1.5], 0, 0.9);
      await place(F('pottedPlant'), 'Herb', [0.8, 0, 1.5], 0, 0.85);
    } else if (style === 'toystore') {
      dressToyShopInterior(house, widthCells, depthCells);
      await place(F('table'), 'Counter', [midX, 0, 2.0], 0, 1.1);
      await place(V('Prop_Crate'), 'ToysA', [midX + 1.0, 0, 1.55], 10, 0.42 / FS);
      await place(V('Prop_Crate'), 'ToysB', [midX - 1.0, 0, 1.5], -8, 0.4 / FS);
      await place(F('bench'), 'Play', [midX, 0, innerZ - 1.7], 0, 0.95);
    } else {
      dressGeneralInterior(house, widthCells, depthCells);
      await place(F('table'), 'Counter', [midX, 0, 2.1], 0, 1.2);
      await place(V('Prop_Crate'), 'GoodsA', [midX + 1.1, 0, 1.55], 8, 0.45 / FS);
      await place(V('Prop_Crate'), 'GoodsB', [midX - 1.0, 0, 1.6], -12, 0.42 / FS);
      await place(F('cabinetBed'), 'Stock', [(widthCells - 1) * CELL - 0.8, 0, innerZ - 0.4], 180, 1);
    }
  }

  private async spawnWorker(house: Entity, style: ShopStyle, widthCells: number) {
    if (isLitePlay() && this.workers.length >= 3) return;
    const midX = Math.floor(widthCells / 2) * CELL;
    const worker = await createVillager(
      this.app,
      `Worker_${house.name}`,
      style === 'bakery' || style === 'cafe' ? 0 : style === 'flower' || style === 'toystore' ? 1 : 2,
    );
    worker.setLocalPosition(midX + 0.4, 0, 2.6);
    worker.setLocalEulerAngles(0, 180, 0);
    house.addChild(worker);
    this.workers.push(worker);
  }
}

function fmt(c: { wood?: number; stone?: number; flowers?: number; coins?: number }) {
  const bits: string[] = [];
  if (c.coins) bits.push(`${c.coins} coins`);
  if (c.wood) bits.push(`${c.wood} wood`);
  if (c.stone) bits.push(`${c.stone} stone`);
  if (c.flowers) bits.push(`${c.flowers} flowers`);
  return bits.join(' · ');
}

function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.useLighting = false;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}

function hangBoard(
  app: Application,
  parent: Entity,
  title: string,
  sub: string,
  wx?: number,
  wy?: number,
  wz?: number,
) {
  const holder = new Entity('LotSign');
  if (wx !== undefined && wy !== undefined && wz !== undefined) {
    holder.setPosition(wx, wy, wz);
  } else {
    holder.setLocalPosition(0, 2.15, 2.55);
  }
  parent.addChild(holder);

  const board = new Entity('Board');
  board.addComponent('render', { type: 'box' });
  board.setLocalScale(2.4, 1.05, 0.08);
  applyMat(board, solid(0.22, 0.16, 0.1));
  holder.addChild(board);

  const label = makeLabelTexture(app, title, sub);
  const face = new Entity('Face');
  face.addComponent('render', { type: 'plane' });
  face.setLocalScale(2.2, 1, 0.9);
  face.setLocalPosition(0, 0, 0.05);
  face.setLocalEulerAngles(90, 0, 0);
  const mat = new StandardMaterial();
  mat.diffuseMap = label;
  mat.emissiveMap = label;
  mat.emissive = new Color(0.55, 0.5, 0.4);
  mat.useLighting = false;
  mat.blendType = BLEND_NORMAL;
  mat.opacity = 1;
  mat.update();
  if (face.render?.meshInstances[0]) face.render.meshInstances[0].material = mat;
  holder.addChild(face);
}

function makeLabelTexture(app: Application, title: string, sub: string) {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2a1e14';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e8d2a0';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, 52);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cbb896';
  ctx.fillText(sub, w / 2, 88);
  const tex = new Texture(app.graphicsDevice, {
    width: w,
    height: h,
    format: PIXELFORMAT_RGBA8,
    magFilter: FILTER_LINEAR,
    minFilter: FILTER_LINEAR,
    addressU: ADDRESS_CLAMP_TO_EDGE,
    addressV: ADDRESS_CLAMP_TO_EDGE,
  });
  tex.setSource(canvas);
  return tex;
}
