import {
  Asset,
  Color,
  Entity,
  FOG_LINEAR,
  StandardMaterial,
  type Application,
} from 'playcanvas';
import { InteractSystem } from '../interact/InteractSystem';
import { IslandProgress } from '../progress/IslandProgress';
import { CountrysideTerrain, polylineToTrail } from '../wonder/CountrysideTerrain';
import { DayNight } from '../wonder/DayNight';
import { FoxPet } from '../wonder/FoxPet';
import { GardenPlot } from '../wonder/GardenPlot';
import { HeightField } from '../wonder/HeightField';
import { LandPlots } from '../wonder/LandPlots';
import { LifeAmbient } from '../wonder/LifeAmbient';
import { MountainTrail } from '../wonder/MountainTrail';
import { ResourceField, buildIslandResourceSpecs } from '../wonder/ResourceNodes';
import { ShopPlot } from '../wonder/ShopPlot';
import { TownLots } from '../wonder/TownLots';
import { IslandPets } from '../wonder/IslandPets';
import { AmbientVillagers } from '../wonder/Villagers';
import { ShopCustomers } from '../wonder/ShopCustomers';
import { whisper } from '../wonder/Whisper';
import { isLitePlay } from '../perf/litePlay';
import { measurePresentation } from '../perf/ViewportPresentation';
import { AssetLibrary, F, N, P, V } from './AssetLibrary';
import { CollisionWorld } from './CollisionWorld';
import { buildModularHouse } from './ModularHouse';
import { HouseZones } from './HouseZones';
import { addRiverSurface, createRiverMaterial } from './RiverWater';
import { WaterVolumes } from './WaterVolumes';

export type WonderlandContext = {
  root: Entity;
  collisions: CollisionWorld;
  interacts: InteractSystem;
  water: WaterVolumes;
  houses: HouseZones;
  heights: HeightField;
  progress: IslandProgress;
  fox: FoxPet;
  pets: IslandPets;
  mountain: MountainTrail;
  garden: GardenPlot;
  shop: ShopPlot;
  lots: TownLots;
  land: LandPlots;
  life: LifeAmbient;
  dayNight: DayNight;
  villagers: AmbientVillagers;
  shoppers: ShopCustomers;
  resources: ResourceField;
};

/**
 * WonderRank Wonderland — Home → Town → Mountain.
 */
export async function buildWonderlandWorld(app: Application): Promise<WonderlandContext> {
  const root = new Entity('Wonderland');
  app.root.addChild(root);

  const progress = new IslandProgress();
  const collisions = new CollisionWorld();
  const interacts = new InteractSystem();
  const water = new WaterVolumes();
  const houses = new HouseZones();
  const heights = new HeightField();
  const lib = new AssetLibrary(app);
  const touch =
    typeof document !== 'undefined' &&
    (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'));
  const compact = measurePresentation(touch).compact;

  await lib.preload([
    V('Wall_Plaster_Straight'),
    V('Wall_Plaster_Window_Wide_Round'),
    V('Wall_Plaster_Door_Round'),
    V('Wall_UnevenBrick_Straight'),
    V('Wall_UnevenBrick_Window_Wide_Round'),
    V('Wall_UnevenBrick_Door_Round'),
    V('Floor_WoodDark'),
    V('Corner_Exterior_Wood'),
    V('Corner_Exterior_Brick'),
    V('Roof_RoundTiles_4x8'),
    V('Roof_RoundTiles_6x8'),
    V('Roof_Dormer_RoundTile'),
    V('Overhang_Roof_Plaster'),
    V('Door_1_Round'),
    V('DoorFrame_Round_Brick'),
    V('WindowShutters_Wide_Round_Open'),
    V('Prop_Chimney'),
    V('Prop_WoodenFence_Single'),
    V('Prop_Crate'),
    V('Prop_Wagon'),
    V('Prop_Brick1'),
    N('CommonTree_1'),
    N('CommonTree_2'),
    N('CommonTree_3'),
    N('CommonTree_5'),
    N('Pine_2'),
    N('Pine_4'),
    N('TwistedTree_2'),
    N('Bush_Common'),
    N('Bush_Common_Flowers'),
    N('Grass_Common_Tall'),
    N('Grass_Common_Short'),
    N('Grass_Wispy_Tall'),
    N('Flower_3_Group'),
    N('Flower_4_Group'),
    N('Rock_Medium_1'),
    N('Rock_Medium_2'),
    N('Rock_Medium_3'),
    N('Pebble_Round_1'),
    N('RockPath_Round_Wide'),
    N('RockPath_Round_Thin'),
    N('Fern_1'),
    N('Plant_1_Big'),
    N('Mushroom_Common'),
    P('bridge_center_wood'),
    P('bridge_side_wood'),
    P('lantern'),
    P('fence'),
    P('hedge'),
    P('fountain-round'),
    P('stall'),
    P('cliff_top_rock'),
    P('cliff_waterfall_rock'),
    P('cliff_blockHalf_rock'),
    P('cliff_corner_stone'),
    P('rock_tallD'),
    P('rock_tallE'),
    P('rock_tallG'),
    F('bedSingle'),
    F('bedDouble'),
    F('chair'),
    F('chairCushion'),
    F('table'),
    F('tableRound'),
    F('bookcaseOpen'),
    F('bookcaseClosed'),
    F('sideTable'),
    F('desk'),
    F('loungeChair'),
    F('books'),
    F('pottedPlant'),
    F('rugRectangle'),
    F('cabinetBed'),
    F('lampRoundFloor'),
    F('pillow'),
    F('bench'),
    F('bear'),
  ]);

  // Warm storybook atmosphere — longer fog for large countryside silhouette
  const dayNight = new DayNight(app, root);
  app.scene.fog.type = FOG_LINEAR;
  app.scene.fog.color = new Color(0.72, 0.8, 0.86);
  app.scene.fog.start = 55;
  app.scene.fog.end = 240;
  if (compact) {
    const rq = measurePresentation(touch).render;
    dayNight.enableMobileQuality({
      softShadows: rq.softShadows,
      shadowResolution: rq.shadowResolution,
      shadowDistance: rq.shadowDistance,
      fireflyStride: rq.fireflyStride,
      fogStartScale: rq.fogStartScale,
      fogEndScale: rq.fogEndScale,
    });
  } else {
    dayNight.enableDesktopShadows();
  }

  // ── Full-island heightmap (replaces flat grass box) ──────────────
  const countryside = new CountrysideTerrain(app, root, heights);
  countryside.prepare();
  // Level pads so cottages / square sit cleanly
  countryside.flattenPad(-8, 20, 14, 14);
  countryside.flattenPad(22, 4, 18, 16);
  countryside.flattenPad(40, -4, 12, 12);
  countryside.flattenPad(-40, 12, 16, 14);
  countryside.flattenPad(56, -18, 12, 10);
  countryside.flattenPad(18, -4, 10, 10); // shop / bakery plot
  countryside.flattenPad(2, -12, 16, 8, 0.08); // river ford

  // Carve dirt roads into the heightmap before meshing
  const roadY = (x: number, z: number) => countryside.shapeHeight(x, z) + 0.05;
  const roadPolylines: Array<Array<[number, number]>> = [
    // Home → town square
    [[-6, 18], [2, 14], [10, 6], [14, 2]],
    // Town → east park / shops
    [[14, 2], [28, 2], [42, 0], [56, -4], [56, -18]],
    // Town → farm west
    [[10, 4], [0, 10], [-14, 12], [-28, 12], [-42, 10]],
    // North avenue toward coast
    [[0, 18], [0, 32], [0, 48], [4, 62], [8, 74]],
    // South toward foothills / mountain trailhead
    [[8, 0], [4, -10], [2, -20], [2, -36], [2, -48]],
    // Forest belt path
    [[-20, 8], [-28, -8], [-32, -24], [-22, -40], [-8, -48]],
  ];
  for (const poly of roadPolylines) {
    countryside.carveCorridor(polylineToTrail(poly, roadY, 4.2), 2.8);
  }

  // Mountain trail carves into the same map (no second mesh)
  const mountain = new MountainTrail(app, root, lib, collisions, heights, interacts, progress);
  await mountain.build(countryside);

  await countryside.commit();

  await addCoast(root, heights);
  await addHome(lib, root, collisions, interacts, houses, heights);
  await addTown(lib, root, collisions, interacts, houses, dayNight, heights);
  await addFarmland(lib, root, collisions, heights);
  await addPaths(lib, root, heights);
  await addPrettyConnectors(lib, root, heights);
  await addRiverWithBridge(lib, root, app, collisions, water, heights);
  await addForest(lib, root, collisions, heights);
  await addCountrysideDressing(lib, root, heights);
  await addTerrainDressing(lib, root, heights);

  const life = new LifeAmbient(app, root);
  // Gentle idle sway on a few landmark trees
  const swayNames = ['LoneTree_0', 'LoneTree_1', 'LoneTree_3', 'OrchardA', 'SquareTreeA', 'SquareTreeB'];
  life.registerSway(
    swayNames
      .map((n) => root.findByName(n) as Entity | null)
      .filter((e): e is Entity => !!e),
  );
  // On phone: still spawn villagers for town life, but main loop skips heavy anim updates
  // Spread homes across the whole island so folk don't pile in one plaza
  const villagers = await AmbientVillagers.create(
    app,
    root,
    [
    // Shepherd + pasture folk (west meadow)
    { x: -36, z: 15, palette: 0 },
    { x: -30, z: 11, palette: 2 },
    { x: -42, z: 9, palette: 4 },
    // Bakery / town square
    { x: 16, z: 2, palette: 1 },
    { x: 20, z: -2, palette: 3 },
    { x: 12, z: 8, palette: 5 },
    { x: 14, z: 4, palette: 0 },
    // River / bridge approach
    { x: 8, z: -10, palette: 2 },
    { x: 12, z: -14, palette: 4 },
    { x: 4, z: -8, palette: 1 },
    // East shore cottages
    { x: 48, z: -6, palette: 3 },
    { x: 55, z: 22, palette: 5 },
    { x: 42, z: 10, palette: 0 },
    // North avenue
    { x: -12, z: 40, palette: 2 },
    { x: 22, z: 48, palette: 4 },
    { x: 0, z: 58, palette: 1 },
    { x: 8, z: 36, palette: 3 },
    // Forest edge wanderers
    { x: -28, z: 12, palette: 5 },
    { x: -40, z: -20, palette: 0 },
    { x: -22, z: -36, palette: 2 },
    { x: 30, z: 28, palette: 4 },
    { x: -18, z: 50, palette: 1 },
    { x: 60, z: -12, palette: 3 },
    { x: 20, z: -20, palette: 5 },
    ],
    (x, z) => heights.sample(x, z),
  );

  const garden = new GardenPlot(app, root, lib, collisions, interacts, progress);
  garden.setGroundSampler((x, z) => heights.sample(x, z));
  await garden.init();

  const shop = new ShopPlot(app, root, lib, collisions, interacts, houses, progress);
  shop.setGroundSampler((x, z) => heights.sample(x, z));
  await shop.init();

  const shoppers = new ShopCustomers(app, root, progress);
  shoppers.setGroundSampler((x, z) => heights.sample(x, z));
  shop.onShopOpened = (style) => {
    shoppers.registerShop(style, 18, -4);
    void shoppers.start(8);
  };
  if (progress.data.shopStyle) {
    shoppers.registerShop(progress.data.shopStyle, 18, -4);
    await shoppers.start(8);
  } else {
    // Even before a shop opens, a few townsfolk still stroll + chat around the square
    shoppers.registerShop('bakery', 18, -4);
    await shoppers.start(isLitePlay() ? 3 : 5);
  }

  const lots = new TownLots(app, root, lib, collisions, interacts, houses, progress);
  lots.setGroundSampler((x, z) => heights.sample(x, z));
  lots.onShopBuilt = (style, x, z) => {
    shoppers.registerShop(style, x, z);
    void shoppers.start(8);
  };
  await lots.init();

  const land = new LandPlots(app, root, lib, interacts, progress);
  land.setGroundSampler((x, z) => heights.sample(x, z));
  await land.init();

  const fox = new FoxPet(app, root, interacts, progress);
  const pets = new IslandPets(app, root);

  mountain.setOnFarUnlocked(() => {
    void lots.initFarShore();
  });

  const resources = new ResourceField(lib, root, collisions, interacts, progress);
  resources.setGroundSampler((x, z) => heights.sample(x, z));
  await resources.init(buildIslandResourceSpecs());
  // Every decorative flower / rock / wood crate in the scene becomes gatherable
  resources.bindWorldDressing(root);
  // Mountain flora spawns a few seconds later — rebind when it appears
  window.setTimeout(() => resources.bindWorldDressing(root), 3500);
  window.setTimeout(() => resources.bindWorldDressing(root), 7500);

  if (!progress.data.shopStyle && !progress.data.gardenStyle) {
    whisper('Welcome to Wonderland — gather wood & flowers, then build.');
  } else {
    whisper('Your island remembers you.');
  }

  return {
    root,
    collisions,
    interacts,
    water,
    houses,
    heights,
    progress,
    fox,
    pets,
    mountain,
    garden,
    shop,
    lots,
    land,
    life,
    dayNight,
    villagers,
    shoppers,
    resources,
  };
}

function gy(heights: HeightField, x: number, z: number, lift = 0): number {
  return heights.sample(x, z) + lift;
}

async function addTerrainDressing(lib: AssetLibrary, root: Entity, heights: HeightField) {
  // Dense layered strips along roads/river — not sparse island spam
  let i = 0;
  const roadBands: Array<[number, number, number, number]> = [
    // x0,z0,x1,z1 center lines; place offset left/right
    [-6, 18, 14, 2],
    [14, 2, 56, -18],
    [10, 4, -42, 10],
    [0, 18, 4, 66],
    [8, 0, 2, -48],
    [-28, -28, -28, -28], // forest hub
  ];

  for (const [x0, z0, x1, z1] of roadBands) {
    if (x0 === x1 && z0 === z1) continue;
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(4, Math.ceil(dist / 5));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = x0 + (x1 - x0) * t;
      const cz = z0 + (z1 - z0) * t;
      const nx = -(z1 - z0) / (dist || 1);
      const nz = (x1 - x0) / (dist || 1);
      for (const side of [-1, 1] as const) {
        const ox = cx + nx * side * (2.8 + (s % 3) * 0.4);
        const oz = cz + nz * side * (2.8 + (s % 3) * 0.4);
        const y = gy(heights, ox, oz);
        if (y > 12) continue;
        const kind = (s + side + i) % 5;
        if (kind === 0 || kind === 1) {
          await lib.spawn(N('Grass_Common_Tall'), `StripGrass_${i++}`, [ox, y, oz], {
            parent: root,
            scale: 1.4,
            rotationY: (ox * oz) % 360,
          });
        } else if (kind === 2) {
          await lib.spawn(N('Flower_3_Group'), `StripFl_${i++}`, [ox, y, oz], {
            parent: root,
            scale: 1.15,
          });
        } else if (kind === 3) {
          await lib.spawn(N('Bush_Common'), `StripBush_${i++}`, [ox, y, oz], {
            parent: root,
            scale: 1.1,
          });
        } else {
          await lib.spawn(N('Grass_Wispy_Tall'), `StripWisp_${i++}`, [ox, y, oz], {
            parent: root,
            scale: 1.25,
          });
        }
      }
    }
  }

  // Meadow pocket near farm
  for (let x = -50; x <= -22; x += 4) {
    for (let z = 2; z <= 20; z += 4) {
      const y = gy(heights, x, z);
      await lib.spawn(
        ((x + z) % 8 === 0 ? N('Flower_4_Group') : N('Grass_Common_Short')) as string,
        `Meadow_${i++}`,
        [x, y, z],
        { parent: root, scale: 1.3, rotationY: (x * z) % 360 },
      );
    }
  }
}

async function addHome(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
  houses: HouseZones,
  heights: HeightField,
) {
  const hy = gy(heights, -10, 18);
  await buildModularHouse(
    lib,
    root,
    {
      name: 'HomeCottage',
      origin: [-10, hy, 18],
      widthCells: 5,
      depthCells: 5,
      style: 'plaster',
      doorSide: 'east',
      fancy: true,
      enterable: true,
    },
    collisions,
    interacts,
    houses,
  );

  await lib.spawn(P('lantern'), 'DoorLantern', [-3.5, gy(heights, -3.5, 20), 20], {
    parent: root,
    scale: 1.1,
  });
  await lib.spawn(N('Flower_3_Group'), 'HomeFlowerA', [-7, gy(heights, -7, 22), 22], {
    parent: root,
    scale: 1.2,
  });
  await lib.spawn(N('Bush_Common'), 'HomeBush', [-14, gy(heights, -14, 14), 14], {
    parent: root,
    scale: 1.25,
  });
  await lib.spawn(F('loungeChair'), 'PorchChair', [-6.5, gy(heights, -6.5, 19), 19], {
    parent: root,
    scale: 0.14,
    rotationY: 100,
  });
  for (let i = 0; i < 3; i++) {
    const x = -2.5 + i * 1.6;
    await lib.spawn(N('RockPath_Round_Thin'), `HomePath_${i}`, [x, gy(heights, x, 19, 0.02), 19], {
      parent: root,
      scale: 1.0,
      rotationY: 90,
    });
  }

  interacts.add({
    id: 'home_welcome',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: -1, y: hy + 1, z: 19 },
    radius: 2.4,
    onActivate: () => whisper('Your cottage. Build shops on empty lots — bakery, florist, or book shop.'),
  });
}

async function addTown(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
  houses: HouseZones,
  dayNight: DayNight,
  heights: HeightField,
) {
  const lite =
    typeof document !== 'undefined' &&
    (document.body.classList.contains('touch-play') || document.body.classList.contains('embedded'));

  // Only two neighbor homes — original look (3 houses total with yours)
  await buildModularHouse(
    lib,
    root,
    {
      name: 'NeighborCottage',
      origin: [28, gy(heights, 28, 8), 8],
      widthCells: 4,
      depthCells: 4,
      style: 'plaster',
      doorSide: 'west',
      fancy: true,
      enterable: true,
    },
    collisions,
    interacts,
    houses,
  );

  await buildModularHouse(
    lib,
    root,
    {
      name: 'NeighborCottageB',
      origin: [38, gy(heights, 38, -6), -6],
      widthCells: 4,
      depthCells: 4,
      style: 'brick',
      doorSide: 'west',
      fancy: true,
      enterable: true,
    },
    collisions,
    interacts,
    houses,
  );

  await lib.spawn(P('fountain-round'), 'TownFountain', [12, gy(heights, 12, 0), 0], { parent: root, scale: 1.2 });
  collisions.addBox('townFountain', 12, 0, 0.95, 0.95);

  await lib.spawn(F('bench'), 'TownBenchA', [8, gy(heights, 8, 3.5), 3.5], { parent: root, scale: 0.15, rotationY: 25 });
  await lib.spawn(F('bench'), 'TownBenchB', [16, gy(heights, 16, -3.5), -3.5], { parent: root, scale: 0.15, rotationY: -20 });

  await lib.spawn(P('stall'), 'MarketStallA', [6, gy(heights, 6, -4), -4], { parent: root, scale: 1.05, rotationY: 90 });
  await lib.spawn(V('Prop_Crate'), 'MarketCrate', [6.8, gy(heights, 6.8, -3.2), -3.2], { parent: root, scale: 0.65 });
  await lib.spawn(P('stall'), 'MarketStallB', [18, gy(heights, 18, 4), 4], { parent: root, scale: 1.05, rotationY: -90 });
  await lib.spawn(P('stall'), 'MarketStallC', [10, gy(heights, 10, -6), -6], { parent: root, scale: 0.95, rotationY: 180 });
  // Bakery landmark — warm red stall + crates by the square
  await lib.spawn(P('stall-red'), 'BakeryStall', [18, gy(heights, 18, -4), -4], { parent: root, scale: 1.15, rotationY: -90 });
  await lib.spawn(V('Prop_Crate'), 'BakeryCrateA', [17.2, gy(heights, 17.2, -3.2), -3.2], { parent: root, scale: 0.55 });
  await lib.spawn(V('Prop_Crate'), 'BakeryCrateB', [18.6, gy(heights, 18.6, -5.0), -5.0], { parent: root, scale: 0.5, rotationY: 25 });
  await lib.spawn(P('lantern'), 'BakeryLantern', [16.5, gy(heights, 16.5, -2.5), -2.5], { parent: root, scale: 1.0 });

  // Village markers — real props only (no box canopy / cylinder gates)
  await lib.spawn(P('hedge'), 'SquareHedgeA', [8, gy(heights, 8, 6), 6], {
    parent: root,
    scale: 1.15,
    rotationY: 90,
  });
  await lib.spawn(P('hedge'), 'SquareHedgeB', [16, gy(heights, 16, -6), -6], {
    parent: root,
    scale: 1.15,
    rotationY: 90,
  });
  await lib.spawn(P('lantern'), 'SquareLampN', [0, gy(heights, 0, 18), 18], {
    parent: root,
    scale: 1.15,
  });
  await lib.spawn(P('lantern'), 'SquareLampE', [30, gy(heights, 30, 0), 0], {
    parent: root,
    scale: 1.15,
  });

  await lib.spawn(N('CommonTree_3'), 'SquareTreeA', [9, gy(heights, 9, -5), -5], { parent: root, scale: 1.25 });
  await lib.spawn(N('CommonTree_1'), 'SquareTreeB', [22, gy(heights, 22, 8), 8], { parent: root, scale: 1.2 });
  await lib.spawn(N('Flower_3_Group'), 'SquareFlower', [14, gy(heights, 14, 5), 5], { parent: root, scale: 1.2 });
  await lib.spawn(P('hedge'), 'ParkHedge', [12, gy(heights, 12, 9), 9], { parent: root, scale: 1.2 });
  await lib.spawn(F('bench'), 'ParkBench', [10, gy(heights, 10, 8), 8], { parent: root, scale: 0.14, rotationY: -15 });

  // Warm east park (no extra houses — shop lots go there)
  await lib.spawn(P('fountain-round'), 'EastFountain', [56, gy(heights, 56, -20), -20], { parent: root, scale: 1.0 });
  collisions.addBox('eastFountain', 56, -20, 0.85, 0.85);
  await lib.spawn(F('bench'), 'EastBench', [52, gy(heights, 52, -16), -16], { parent: root, scale: 0.14, rotationY: 25 });
  await lib.spawn(N('Flower_3_Group'), 'EastFlA', [54, gy(heights, 54, -24), -24], { parent: root, scale: 1.3 });
  await lib.spawn(N('Flower_4_Group'), 'EastFlB', [58, gy(heights, 58, -24), -24], { parent: root, scale: 1.25 });
  await lib.spawn(N('CommonTree_3'), 'EastTree', [62, gy(heights, 62, -28), -28], { parent: root, scale: 1.2 });

  const lampSpots: Array<[number, number]> = [
    [12, 4],
    [20, 0],
    [8, -2],
    [42, 0],
    [56, -12],
    [0, 28],
    [0, 40],
  ];
  let i = 0;
  for (const [x, z] of lampSpots) {
    const ly = gy(heights, x, z);
    await lib.spawn(P('lantern'), `TownLamp_${i}`, [x, ly, z], { parent: root, scale: 1.15 });
    if (!lite) {
      const glow = new Entity(`TownGlow_${i}`);
      glow.addComponent('light', {
        type: 'point',
        color: new Color(1, 0.72, 0.4),
        intensity: 0.45,
        range: 7,
        castShadows: false,
      });
      glow.setPosition(x, ly + 1.7, z);
      root.addChild(glow);
      dayNight.registerLantern(glow);
    }
    i++;
  }

  interacts.add({
    id: 'town_square',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: 12, y: (gy(heights, 12, 1)) + 1, z: 1 },
    radius: 3,
    onActivate: () => whisper('Warm town square — market canopy, then empty lots to open your own shops.'),
  });
}

async function addPrettyConnectors(lib: AssetLibrary, root: Entity, heights: HeightField) {
  for (let z = 28; z <= 60; z += 14) {
    await lib.spawn(N('Flower_3_Group'), `AveFlL_${z}`, [-4.5, gy(heights, -4.5, z), z], {
      parent: root,
      scale: 1.15,
    });
    await lib.spawn(N('Flower_4_Group'), `AveFlR_${z}`, [4.5, gy(heights, 4.5, z), z], {
      parent: root,
      scale: 1.1,
    });
  }
  for (let x = 32; x <= 68; x += 14) {
    await lib.spawn(N('Flower_3_Group'), `EastFlN_${x}`, [x, gy(heights, x, 4), 4], {
      parent: root,
      scale: 1.1,
    });
    await lib.spawn(N('Bush_Common'), `EastBush_${x}`, [x, gy(heights, x, -4), -4], {
      parent: root,
      scale: 1.05,
    });
  }
  await lib.spawn(P('hedge'), 'HedgeNorthGate', [0, gy(heights, 0, 22), 22], {
    parent: root,
    scale: 1.1,
    rotationY: 90,
  });
  await lib.spawn(P('hedge'), 'HedgeEastGate', [36, gy(heights, 36, 0), 0], {
    parent: root,
    scale: 1.15,
  });
  await lib.spawn(P('lantern'), 'GateLampN', [3, gy(heights, 3, 22), 22], {
    parent: root,
    scale: 1.05,
  });
  await lib.spawn(P('lantern'), 'GateLampE', [36, gy(heights, 36, 3), 3], {
    parent: root,
    scale: 1.05,
  });
}

async function addFarmland(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  heights: HeightField,
) {
  for (let i = 0; i < 8; i++) {
    const x = -44 + i * 3.0;
    await lib.spawn(V('Prop_WoodenFence_Single'), `FarmFenceN_${i}`, [x, gy(heights, x, 20), 20], {
      parent: root,
    });
  }
  for (let i = 0; i < 6; i++) {
    const z = 18 - i * 2.8;
    await lib.spawn(V('Prop_WoodenFence_Extension1'), `FarmFenceW_${i}`, [-46, gy(heights, -46, z), z], {
      parent: root,
      rotationY: 90,
    });
  }
  for (let i = 0; i < 5; i++) {
    const z = 16 - i * 2.6;
    await lib.spawn(V('Prop_WoodenFence_Extension2'), `FarmFenceE_${i}`, [-22, gy(heights, -22, z), z], {
      parent: root,
      rotationY: 90,
    });
  }
  await lib.spawn(P('fence-gate'), 'FarmGate', [-22, gy(heights, -22, 12), 12], {
    parent: root,
    scale: 1.1,
    rotationY: 90,
  });

  for (let i = 0; i < 5; i++) {
    const x = -40 + i * 3.5;
    await lib.spawn(N('Grass_Wispy_Tall'), `CropRow_${i}`, [x, gy(heights, x, 8), 8], {
      parent: root,
      scale: 1.7,
      rotationY: i * 18,
    });
  }
  await lib.spawn(N('CommonTree_5'), 'OrchardA', [-42, gy(heights, -42, 8), 8], {
    parent: root,
    scale: 1.4,
  });
  await lib.spawn(N('CommonTree_3'), 'OrchardB', [-48, gy(heights, -48, 0), 0], {
    parent: root,
    scale: 1.3,
  });
  await lib.spawn(N('CommonTree_1'), 'OrchardC', [-40, gy(heights, -40, -6), -6], {
    parent: root,
    scale: 1.25,
  });
  await lib.spawn(N('Bush_Common_Flowers'), 'OrchardBush', [-36, gy(heights, -36, 4), 4], {
    parent: root,
    scale: 1.2,
  });
  collisions.addBox('orchard_a', -42, 8, 0.45, 0.45);

  const pondY = gy(heights, -38, 20);
  const pond = new Entity('FarmPond');
  pond.addComponent('render', { type: 'cylinder' });
  pond.setLocalScale(5, 0.12, 3.6);
  pond.setPosition(-38, pondY + 0.04, 20);
  applyMat(pond, solid(0.25, 0.45, 0.55));
  root.addChild(pond);
  await lib.spawn(N('Fern_1'), 'PondFernA', [-35, gy(heights, -35, 18), 18], {
    parent: root,
    scale: 1.3,
  });
  await lib.spawn(N('Fern_1'), 'PondFernB', [-41, gy(heights, -41, 21), 21], {
    parent: root,
    scale: 1.15,
    rotationY: 40,
  });
  await lib.spawn(N('Rock_Medium_1'), 'PondRock', [-36, gy(heights, -36, 22), 22], {
    parent: root,
    scale: 0.7,
    rotationY: 20,
  });
  await lib.spawn(V('Prop_Wagon'), 'FarmWagon', [-30, gy(heights, -30, 4), 4], {
    parent: root,
    scale: 0.9,
    rotationY: -35,
  });
  await lib.spawn(N('CommonTree_2'), 'KnollTree', [-40, gy(heights, -40, 14), 14], {
    parent: root,
    scale: 1.2,
  });
}

async function addCountrysideDressing(lib: AssetLibrary, root: Entity, heights: HeightField) {
  const rockClusters: Array<Array<[number, number, number, number]>> = [
    [
      [-55, 18, 2.4, 20],
      [-52, 14, 1.8, -10],
    ],
    [
      [52, -38, 2.2, 10],
      [48, -34, 1.7, 40],
    ],
  ];
  let i = 0;
  for (const cluster of rockClusters) {
    for (const [x, z, s, r] of cluster) {
      await lib.spawn(N('Rock_Medium_2'), `CountryRock_${i++}`, [x, gy(heights, x, z), z], {
        parent: root,
        scale: s,
        rotationY: r,
      });
    }
  }

  const loneTrees: Array<[string, number, number, number]> = [
    [N('CommonTree_5'), -32, 24, 1.35],
    [N('CommonTree_1'), -28, 20, 1.15],
    [N('Pine_2'), -25, -8, 1.35],
    [N('CommonTree_5'), -35, -35, 1.3],
    [N('Pine_4'), 8, -55, 1.35],
    [N('CommonTree_3'), 12, -52, 1.15],
    [N('CommonTree_1'), -50, 5, 1.15],
    [N('CommonTree_3'), 74, 14, 1.15],
    [N('TwistedTree_2'), -45, -22, 1.2],
    [N('Pine_2'), -15, -42, 1.4],
    [N('CommonTree_5'), 25, -45, 1.25],
    [N('Bush_Common_Flowers'), -38, -12, 1.3],
  ];
  let t = 0;
  for (const [url, x, z, s] of loneTrees) {
    await lib.spawn(url, `LoneTree_${t++}`, [x, gy(heights, x, z), z], {
      parent: root,
      scale: s,
      rotationY: t * 37,
    });
  }

  for (const [x, z] of [
    [-40, -15],
    [30, -28],
    [-8, -30],
    [18, 35],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Bush_Common'), `CountryBush_${x}`, [x, gy(heights, x, z), z], {
      parent: root,
      scale: 1.25,
    });
  }

  // Layered roadside flora along south trail & farm edge
  for (let z = -40; z <= 10; z += 6) {
    const x = 5 + (z % 5);
    if ((z / 6) % 2 === 0) {
      await lib.spawn(N('Flower_3_Group'), `RoadFl_${z}`, [x, gy(heights, x, z), z], {
        parent: root,
        scale: 1.1,
      });
    } else {
      await lib.spawn(N('Grass_Common_Tall'), `RoadGr_${z}`, [x - 2, gy(heights, x - 2, z), z], {
        parent: root,
        scale: 1.3,
      });
    }
  }
}

async function addPaths(lib: AssetLibrary, root: Entity, heights: HeightField) {
  // RockPath GLBs only — densified along routes, Y from heightmap
  const routes: Array<Array<[number, number]>> = [
    [[-6, 18], [0, 16], [4, 12], [8, 8], [12, 4], [14, 2]],
    [[14, 2], [20, 2], [28, 2], [36, 0], [44, -2], [52, -4], [56, -10], [56, -18]],
    [[10, 4], [4, 8], [-2, 11], [-10, 12], [-18, 12], [-28, 12], [-38, 10]],
    [[0, 18], [0, 26], [0, 34], [0, 42], [0, 50], [2, 58], [4, 66]],
    [[8, 0], [4, -6], [2, -12], [2, -18], [2, -26], [2, -34], [2, -42], [2, -48]],
    [[-20, 8], [-26, -2], [-30, -12], [-32, -22], [-28, -32], [-18, -40]],
    [[12, 0], [14, -2], [16, -4], [18, -4]], // bakery approach
  ];

  let si = 0;
  for (const route of routes) {
    for (let i = 0; i < route.length - 1; i++) {
      const [x0, z0] = route[i]!;
      const [x1, z1] = route[i + 1]!;
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(dist / 2.2));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = x0 + (x1 - x0) * t;
        const z = z0 + (z1 - z0) * t;
        const y = gy(heights, x, z, 0.04);
        const wide = si % 3 !== 1;
        await lib.spawn(
          wide ? N('RockPath_Round_Wide') : N('RockPath_Round_Thin'),
          `PathStone_${si++}`,
          [x, y, z],
          {
            parent: root,
            scale: wide ? 1.4 : 1.1,
            rotationY: (Math.atan2(x1 - x0, z1 - z0) * 180) / Math.PI + (si % 5) * 7,
          },
        );
      }
    }
  }
}

async function addRiverWithBridge(
  lib: AssetLibrary,
  root: Entity,
  app: Application,
  collisions: CollisionWorld,
  water: WaterVolumes,
  heights: HeightField,
) {
  void collisions;
  const riverMat = createRiverMaterial(app);
  const bedMat = solid(0.22, 0.18, 0.12);
  const fordY = gy(heights, 2, -12);

  const step = 5;
  for (let x = -28; x <= 22; x += step) {
    const y = gy(heights, x, -12);
    if (x >= -16 && x <= 18) {
      addRiverSurface(root, `RiverFordVis_${x}`, x, fordY + 0.02, -12, 5.0, 9.0, 90, riverMat);
      continue;
    }
    const bed = new Entity(`RiverBed_${x}`);
    bed.addComponent('render', { type: 'box' });
    bed.setLocalScale(5.4, 0.3, 10);
    bed.setPosition(x, y - 0.35, -12);
    applyMat(bed, bedMat);
    root.addChild(bed);
    addRiverSurface(root, `River_${x}`, x, y + 0.02, -12, 5.2, 9.5, 90, riverMat);
    water.add({ id: `river_${x}`, x, z: -12, hx: 2.8, hz: 2.0, depth: 0.04, drag: 0.96 });
  }

  await lib.spawn(P('bridge_center_wood'), 'BridgeB', [2, fordY + 0.25, -12], {
    parent: root,
    scale: 3.4,
  });
  await lib.spawn(P('bridge_side_wood'), 'BridgeA', [-0.8, fordY + 0.2, -12], {
    parent: root,
    scale: 3.0,
  });
  await lib.spawn(P('bridge_side_wood'), 'BridgeC', [4.8, fordY + 0.2, -12], {
    parent: root,
    scale: 3.0,
  });

  heights.addPad({ id: 'river_ford', x: 2, z: -12, hx: 14, hz: 7.5, y: fordY + 0.12 });
  heights.addPad({ id: 'bridge_deck', x: 2, z: -12, hx: 6.5, hz: 4.2, y: fordY + 0.28 });
  heights.addPad({ id: 'bridge_north', x: 2, z: -6.5, hx: 6, hz: 2.2, y: fordY + 0.08 });
  heights.addPad({ id: 'bridge_south', x: 2, z: -17.5, hx: 6, hz: 2.2, y: fordY + 0.08 });

  for (const [x, z] of [
    [-22, -7],
    [22, -17],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Fern_1'), `RiverFern_${x}`, [x, gy(heights, x, z), z], {
      parent: root,
      scale: 1.3,
    });
  }
}

async function addCoast(root: Entity, heights: HeightField) {
  const oceanY = (gy(heights, 0, 92)) - 0.85;
  const ocean = new Entity('Ocean');
  ocean.addComponent('render', { type: 'box' });
  ocean.setLocalScale(420, 0.5, 70);
  ocean.setPosition(0, oceanY, 105);
  applyMat(ocean, solid(0.22, 0.42, 0.55));
  root.addChild(ocean);
}

async function addForest(lib: AssetLibrary, root: Entity, collisions: CollisionWorld, heights: HeightField) {
  const spots: Array<[string, number, number, number]> = [
    [N('Pine_2'), -28, -18, 1.4],
    [N('Pine_4'), -34, -26, 1.5],
    [N('CommonTree_5'), -22, -30, 1.35],
    [N('TwistedTree_2'), -40, -32, 1.25],
    [N('CommonTree_3'), -18, -38, 1.3],
    [N('Pine_2'), -30, -42, 1.45],
    [N('CommonTree_1'), -12, -28, 1.2],
    [N('Bush_Common'), -26, -22, 1.3],
    [N('Fern_1'), -32, -20, 1.2],
    [N('Mushroom_Common'), -24, -34, 1.1],
  ];
  let i = 0;
  for (const [url, x, z, s] of spots) {
    const y = gy(heights, x, z);
    await lib.spawn(url, `Forest_${i++}`, [x, y, z], { parent: root, scale: s, rotationY: i * 41 });
    if (url.includes('Tree') || url.includes('Pine')) {
      collisions.addBox(`forest_${i}`, x, z, 0.4, 0.4);
    }
  }
}


function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.shininess = 14;
  m.update();
  return m;
}

function applyMat(entity: Entity, mat: StandardMaterial) {
  const mi = entity.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}

function loadTexture(app: Application, url: string): Promise<Asset> {
  return new Promise((resolve, reject) => {
    const asset = new Asset(url, 'texture', { url });
    app.assets.add(asset);
    asset.ready((a) => resolve(a));
    asset.on('error', (err) => reject(err ?? new Error(`texture ${url}`)));
    app.assets.load(asset);
  });
}
