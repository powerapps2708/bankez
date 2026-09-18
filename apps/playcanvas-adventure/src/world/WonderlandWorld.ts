import {
  Asset,
  Color,
  Entity,
  FOG_LINEAR,
  FOG_NONE,
  StandardMaterial,
  type Application,
} from 'playcanvas';
import { InteractSystem } from '../interact/InteractSystem';
import { IslandProgress } from '../progress/IslandProgress';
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
 * BANKez Wonderland — Home → Town → Mountain.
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

  // Clear magical day — no grey rain overlay
  const dayNight = new DayNight(app, root);
  if (touch) dayNight.enableLiteMode();
  app.scene.fog.type = touch ? FOG_NONE : FOG_LINEAR;
  if (!touch) {
    app.scene.fog.color = new Color(0.86, 0.78, 0.82);
    app.scene.fog.start = 42;
    app.scene.fog.end = 165;
  }

  await addTerrain(lib, root);
  await addCoast(root);
  await addHome(lib, root, collisions, interacts, houses);
  await addTown(lib, root, collisions, interacts, houses, dayNight);
  await addFarmland(lib, root, collisions);
  await addPaths(lib, root);
  await addPrettyConnectors(lib, root);
  await addRiverWithBridge(lib, root, app, collisions, water, heights);
  await addForest(lib, root, collisions);
  await addCountrysideDressing(lib, root);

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
  const villagers = await AmbientVillagers.create(app, root, [
    { x: 14, z: 4 },
    { x: -28, z: 12 },
    { x: 48, z: -6 },
    { x: 6, z: -30 },
    { x: -40, z: -20 },
    { x: 55, z: 22 },
    { x: -12, z: 40 },
    { x: 22, z: 48 },
    { x: -50, z: 8 },
    { x: 68, z: 4 },
    { x: 0, z: 58 },
    { x: 38, z: -32 },
    { x: -22, z: -36 },
    { x: 30, z: 28 },
    { x: -35, z: 32 },
    { x: 12, z: -14 },
    { x: 42, z: 10 },
    { x: -8, z: 22 },
    { x: 20, z: -20 },
    { x: -18, z: 50 },
    { x: 60, z: -12 },
    { x: -55, z: -6 },
    { x: 8, z: 36 },
    { x: 50, z: 36 },
    { x: -30, z: -8 },
  ]);

  const garden = new GardenPlot(app, root, lib, collisions, interacts, progress);
  await garden.init();

  const shop = new ShopPlot(app, root, lib, collisions, interacts, houses, progress);
  await shop.init();

  const shoppers = new ShopCustomers(app, root, progress);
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
  lots.onShopBuilt = (style, x, z) => {
    shoppers.registerShop(style, x, z);
    void shoppers.start(8);
  };
  await lots.init();

  const land = new LandPlots(app, root, lib, interacts, progress);
  await land.init();

  const fox = new FoxPet(app, root, interacts, progress);
  const pets = new IslandPets(app, root);

  const mountain = new MountainTrail(app, root, lib, collisions, heights, interacts, progress);
  await mountain.build();
  mountain.setOnFarUnlocked(() => {
    void lots.initFarShore();
  });

  const resources = new ResourceField(lib, root, collisions, interacts, progress);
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

async function addTerrain(lib: AssetLibrary, root: Entity) {
  // Wide countryside floor — breathing room across the island
  const ground = new Entity('Terrain');
  ground.addComponent('render', { type: 'box' });
  ground.setLocalScale(380, 0.4, 160);
  ground.setPosition(0, -0.2, -10);
  const mat = new StandardMaterial();
  mat.diffuse = new Color(0.42, 0.52, 0.44);
  mat.shininess = 30;
  try {
    const tex = await loadTexture(lib.app, 'assets/bellwater/nature/GroundGrass.png');
    mat.diffuseMap = tex.resource as never;
    mat.diffuseMapTiling.set(42, 18);
    mat.diffuse = new Color(0.7, 0.8, 0.68);  // soft sage/mint
  } catch {
    /* solid */
  }
  mat.update();
  if (ground.render?.meshInstances[0]) ground.render.meshInstances[0].material = mat;
  root.addChild(ground);

  // Sparse grass tufts — open lawn between them
  let i = 0;
  for (let x = -70; x <= 70; x += 48) {
    for (let z = -55; z <= 40; z += 48) {
      await lib.spawn(N('Grass_Common_Short'), `Grass_${i++}`, [x + (i % 5), 0, z + ((i * 3) % 7)], {
        parent: root,
        scale: 1.7,
        rotationY: (x * z) % 360,
      });
    }
  }
}

async function addHome(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
  houses: HouseZones,
) {
  // Your cottage — original modular look
  await buildModularHouse(
    lib,
    root,
    {
      name: 'HomeCottage',
      origin: [-10, 0, 18],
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

  await lib.spawn(P('lantern'), 'DoorLantern', [-3.5, 0, 20], { parent: root, scale: 1.1 });
  await lib.spawn(N('Flower_3_Group'), 'HomeFlowerA', [-7, 0, 22], { parent: root, scale: 1.2 });
  await lib.spawn(N('Bush_Common'), 'HomeBush', [-14, 0, 14], { parent: root, scale: 1.25 });
  await lib.spawn(F('loungeChair'), 'PorchChair', [-6.5, 0, 19], {
    parent: root,
    scale: 0.14,
    rotationY: 100,
  });
  for (let i = 0; i < 3; i++) {
    await lib.spawn(N('RockPath_Round_Thin'), `HomePath_${i}`, [-2.5 + i * 1.6, 0.02, 19], {
      parent: root,
      scale: 1.0,
      rotationY: 90,
    });
  }

  interacts.add({
    id: 'home_welcome',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: -1, y: 1, z: 19 },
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
      origin: [28, 0, 8],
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
      origin: [38, 0, -6],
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

  await lib.spawn(P('fountain-round'), 'TownFountain', [12, 0, 0], { parent: root, scale: 1.2 });
  collisions.addBox('townFountain', 12, 0, 0.95, 0.95);

  await lib.spawn(F('bench'), 'TownBenchA', [8, 0, 3.5], { parent: root, scale: 0.15, rotationY: 25 });
  await lib.spawn(F('bench'), 'TownBenchB', [16, 0, -3.5], { parent: root, scale: 0.15, rotationY: -20 });

  await lib.spawn(P('stall'), 'MarketStallA', [6, 0, -4], { parent: root, scale: 1.05, rotationY: 90 });
  await lib.spawn(V('Prop_Crate'), 'MarketCrate', [6.8, 0, -3.2], { parent: root, scale: 0.65 });
  await lib.spawn(P('stall'), 'MarketStallB', [18, 0, 4], { parent: root, scale: 1.05, rotationY: -90 });
  await lib.spawn(P('stall'), 'MarketStallC', [10, 0, -6], { parent: root, scale: 0.95, rotationY: 180 });

  // Warm market canopy
  const canopy = new Entity('MarketCanopy');
  canopy.addComponent('render', { type: 'box' });
  canopy.setLocalScale(8.5, 0.12, 6.5);
  canopy.setPosition(12, 3.4, 0);
  applyMat(canopy, solid(0.85, 0.4, 0.28));
  root.addChild(canopy);
  for (let i = 0; i < 5; i++) {
    const stripe = new Entity(`CanopyStripe_${i}`);
    stripe.addComponent('render', { type: 'box' });
    stripe.setLocalScale(1.4, 0.13, 6.4);
    stripe.setPosition(12 - 3.2 + i * 1.6, 3.42, 0);
    applyMat(stripe, solid(i % 2 === 0 ? 0.96 : 0.85, i % 2 === 0 ? 0.88 : 0.4, i % 2 === 0 ? 0.7 : 0.28));
    root.addChild(stripe);
  }
  for (const [px, pz] of [
    [8.5, -2.5],
    [15.5, -2.5],
    [8.5, 2.5],
    [15.5, 2.5],
  ] as Array<[number, number]>) {
    const post = new Entity('CanopyPost');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.2, 3.4, 0.2);
    post.setPosition(px, 1.7, pz);
    applyMat(post, solid(0.4, 0.28, 0.16));
    root.addChild(post);
  }

  for (const [gx, gz, rot, name] of [
    [0, 18, 0, 'North'],
    [30, 0, 90, 'East'],
  ] as Array<[number, number, number, string]>) {
    const arch = new Entity(`TownGate_${name}`);
    arch.setPosition(gx, 0, gz);
    arch.setEulerAngles(0, rot, 0);
    root.addChild(arch);
    for (const ox of [-2.2, 2.2]) {
      const gp = new Entity('GatePost');
      gp.addComponent('render', { type: 'cylinder' });
      gp.setLocalScale(0.35, 3.2, 0.35);
      gp.setLocalPosition(ox, 1.6, 0);
      applyMat(gp, solid(0.42, 0.32, 0.2));
      arch.addChild(gp);
    }
    const beam = new Entity('GateBeam');
    beam.addComponent('render', { type: 'box' });
    beam.setLocalScale(5.0, 0.4, 0.4);
    beam.setLocalPosition(0, 3.3, 0);
    applyMat(beam, solid(0.5, 0.35, 0.2));
    arch.addChild(beam);
  }

  await lib.spawn(N('CommonTree_3'), 'SquareTreeA', [9, 0, -5], { parent: root, scale: 1.25 });
  await lib.spawn(N('CommonTree_1'), 'SquareTreeB', [22, 0, 8], { parent: root, scale: 1.2 });
  await lib.spawn(N('Flower_3_Group'), 'SquareFlower', [14, 0, 5], { parent: root, scale: 1.2 });
  await lib.spawn(P('hedge'), 'ParkHedge', [12, 0, 9], { parent: root, scale: 1.2 });
  await lib.spawn(F('bench'), 'ParkBench', [10, 0, 8], { parent: root, scale: 0.14, rotationY: -15 });

  // Warm east park (no extra houses — shop lots go there)
  await lib.spawn(P('fountain-round'), 'EastFountain', [56, 0, -20], { parent: root, scale: 1.0 });
  collisions.addBox('eastFountain', 56, -20, 0.85, 0.85);
  await lib.spawn(F('bench'), 'EastBench', [52, 0, -16], { parent: root, scale: 0.14, rotationY: 25 });
  await lib.spawn(N('Flower_3_Group'), 'EastFlA', [54, 0, -24], { parent: root, scale: 1.3 });
  await lib.spawn(N('Flower_4_Group'), 'EastFlB', [58, 0, -24], { parent: root, scale: 1.25 });
  await lib.spawn(N('CommonTree_3'), 'EastTree', [62, 0, -28], { parent: root, scale: 1.2 });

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
    await lib.spawn(P('lantern'), `TownLamp_${i}`, [x, 0, z], { parent: root, scale: 1.15 });
    if (!lite) {
      const glow = new Entity(`TownGlow_${i}`);
      glow.addComponent('light', {
        type: 'point',
        color: new Color(1, 0.72, 0.4),
        intensity: 0.45,
        range: 7,
        castShadows: false,
      });
      glow.setPosition(x, 1.7, z);
      root.addChild(glow);
      dayNight.registerLantern(glow);
    }
    i++;
  }

  interacts.add({
    id: 'town_square',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: 12, y: 1, z: 1 },
    radius: 3,
    onActivate: () => whisper('Warm town square — market canopy, then empty lots to open your own shops.'),
  });
}

async function addPrettyConnectors(lib: AssetLibrary, root: Entity) {
  // Flower belts along avenues — warm cute town edges
  for (let z = 28; z <= 60; z += 14) {
    await lib.spawn(N('Flower_3_Group'), `AveFlL_${z}`, [-4.5, 0, z], { parent: root, scale: 1.15 });
    await lib.spawn(N('Flower_4_Group'), `AveFlR_${z}`, [4.5, 0, z], { parent: root, scale: 1.1 });
  }
  for (let x = 32; x <= 68; x += 14) {
    await lib.spawn(N('Flower_3_Group'), `EastFlN_${x}`, [x, 0, 4], { parent: root, scale: 1.1 });
    await lib.spawn(N('Bush_Common'), `EastBush_${x}`, [x, 0, -4], { parent: root, scale: 1.05 });
  }
  await lib.spawn(P('hedge'), 'HedgeNorthGate', [0, 0, 22], { parent: root, scale: 1.1, rotationY: 90 });
  await lib.spawn(P('hedge'), 'HedgeEastGate', [36, 0, 0], { parent: root, scale: 1.15 });
  await lib.spawn(P('lantern'), 'GateLampN', [3, 0, 22], { parent: root, scale: 1.05 });
  await lib.spawn(P('lantern'), 'GateLampE', [36, 0, 3], { parent: root, scale: 1.05 });
}

async function addFarmland(lib: AssetLibrary, root: Entity, collisions: CollisionWorld) {
  for (let i = 0; i < 4; i++) {
    await lib.spawn(V('Prop_WoodenFence_Single'), `FarmFence_${i}`, [-36 + i * 3.2, 0, 16], {
      parent: root,
    });
  }
  for (let i = 0; i < 3; i++) {
    await lib.spawn(N('Grass_Wispy_Tall'), `CropRow_${i}`, [-34 + i * 4, 0, 10], {
      parent: root,
      scale: 1.6,
      rotationY: i * 20,
    });
  }
  await lib.spawn(N('CommonTree_5'), 'OrchardA', [-42, 0, 8], { parent: root, scale: 1.4 });
  await lib.spawn(N('CommonTree_3'), 'OrchardB', [-48, 0, 0], { parent: root, scale: 1.3 });
  await lib.spawn(N('CommonTree_1'), 'OrchardC', [-40, 0, -6], { parent: root, scale: 1.25 });
  collisions.addBox('orchard_a', -42, 8, 0.45, 0.45);

  const pond = new Entity('FarmPond');
  pond.addComponent('render', { type: 'cylinder' });
  pond.setLocalScale(5, 0.12, 3.6);
  pond.setPosition(-38, 0.04, 20);
  applyMat(pond, solid(0.25, 0.45, 0.55));
  root.addChild(pond);
  await lib.spawn(N('Fern_1'), 'PondFern', [-35, 0, 18], { parent: root, scale: 1.3 });
  await lib.spawn(V('Prop_Wagon'), 'FarmWagon', [-30, 0, 4], { parent: root, scale: 0.9, rotationY: -35 });
}

async function addCountrysideDressing(lib: AssetLibrary, root: Entity) {
  // Intentional clusters with open lawn between — not even scatter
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
      await lib.spawn(N('Rock_Medium_2'), `CountryRock_${i++}`, [x, 0, z], {
        parent: root,
        scale: s,
        rotationY: r,
      });
    }
  }

  // Nature zone clusters (west orchard edge + south trail) — leave plaza/meadow open
  const loneTrees: Array<[string, number, number, number]> = [
    [N('CommonTree_5'), -32, 24, 1.35],
    [N('CommonTree_1'), -28, 20, 1.15],
    [N('Pine_2'), -25, -8, 1.35],
    [N('CommonTree_5'), -35, -35, 1.3],
    [N('Pine_4'), 8, -55, 1.35],
    [N('CommonTree_3'), 12, -52, 1.15],
    [N('CommonTree_1'), -50, 5, 1.15],
    [N('CommonTree_3'), 74, 14, 1.15],
  ];
  let t = 0;
  for (const [url, x, z, s] of loneTrees) {
    await lib.spawn(url, `LoneTree_${t++}`, [x, 0, z], { parent: root, scale: s, rotationY: t * 37 });
  }

  for (const [x, z] of [
    [-40, -15],
    [30, -28],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Bush_Common'), `CountryBush_${x}`, [x, 0, z], { parent: root, scale: 1.25 });
  }
}

async function addPaths(lib: AssetLibrary, root: Entity) {
  const roadMat = solid(0.48, 0.4, 0.28);

  const layRoad = (name: string, x: number, z: number, sx: number, sz: number) => {
    const road = new Entity(name);
    road.addComponent('render', { type: 'box' });
    road.setLocalScale(sx, 0.04, sz);
    road.setPosition(x, 0.015, z);
    applyMat(road, roadMat);
    root.addChild(road);
  };

  // Continuous dirt avenues — wide, open street grid
  layRoad('RoadNorthSpine', 0, 44, 3.4, 48); // z ~20→68
  layRoad('RoadCross28', 0, 28, 56, 2.6); // x -28→28
  layRoad('RoadCross46', 0, 46, 56, 2.6);
  layRoad('RoadCross62', 0, 62, 48, 2.6);
  layRoad('RoadEastLane', 22, 44, 2.4, 40);
  layRoad('RoadWestLane', -22, 44, 2.4, 40);
  layRoad('RoadHomeToSquare', 6, 14, 14, 2.6);
  layRoad('RoadSquareEast', 28, 2, 28, 2.4);
  layRoad('RoadEastSpine', 56, 0, 2.8, 44); // north-south through east district
  layRoad('RoadEastCross', 56, -16, 36, 2.4);
  layRoad('RoadSouth', 4, -18, 2.8, 40);

  // Stepping stones on top for texture
  for (let x = 0; x <= 12; x += 3.4) {
    const z = 14 + Math.sin(x * 0.35) * 0.6;
    await lib.spawn(N('RockPath_Round_Wide'), `TownPath_${x}`, [x, 0.03, z], {
      parent: root,
      scale: 1.25,
      rotationY: 90,
    });
  }
  for (let x = -4; x >= -28; x -= 3.6) {
    await lib.spawn(N('RockPath_Round_Thin'), `FarmPath_${x}`, [x, 0.03, 12], {
      parent: root,
      scale: 1.1,
      rotationY: 90,
    });
  }
  for (let z = 6; z >= -42; z -= 3.2) {
    const x = z > 0 ? 8 : z > -16 ? 3 : 0;
    await lib.spawn(N('RockPath_Round_Wide'), `SouthPath_${z}`, [x, 0.03, z], { parent: root, scale: 1.45 });
  }
  for (let x = 12; x <= 18; x += 3.2) {
    await lib.spawn(N('RockPath_Round_Thin'), `ShopPath_${x}`, [x, 0.03, -2], {
      parent: root,
      scale: 1.05,
      rotationY: 90,
    });
  }
  // North avenue stones — spaced for a long walk
  for (let z = 22; z <= 68; z += 4.2) {
    await lib.spawn(N('RockPath_Round_Wide'), `NorthPath_${z}`, [0, 0.03, z], {
      parent: root,
      scale: 1.35,
    });
  }
  for (let x = 20; x <= 70; x += 4.2) {
    await lib.spawn(N('RockPath_Round_Thin'), `EastPath_${x}`, [x, 0.03, 0], {
      parent: root,
      scale: 1.1,
      rotationY: 90,
    });
  }
  for (let z = -28; z <= 20; z += 4.2) {
    await lib.spawn(N('RockPath_Round_Wide'), `EastSpine_${z}`, [56, 0.03, z], {
      parent: root,
      scale: 1.25,
    });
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

  // River is decorative only near town — NO water volumes on the crossing (blue jam source)
  const step = 5;
  for (let x = -28; x <= 22; x += step) {
    if (x >= -16 && x <= 18) {
      // Under + beside bridge: visual only, solid walkable ford pad
      addRiverSurface(root, `RiverFordVis_${x}`, x, 0.02, -12, 5.0, 9.0, 90, riverMat);
      continue;
    }
    const bed = new Entity(`RiverBed_${x}`);
    bed.addComponent('render', { type: 'box' });
    bed.setLocalScale(5.4, 0.3, 10);
    bed.setPosition(x, -0.25, -12);
    applyMat(bed, bedMat);
    root.addChild(bed);
    addRiverSurface(root, `River_${x}`, x, 0.05, -12, 5.2, 9.5, 90, riverMat);
    // Far river segments only — keep clear of the bridge
    water.add({ id: `river_${x}`, x, z: -12, hx: 2.8, hz: 2.0, depth: 0.04, drag: 0.96 });
  }

  await lib.spawn(P('bridge_center_wood'), 'BridgeB', [2, 0.2, -12], { parent: root, scale: 3.4 });
  await lib.spawn(P('bridge_side_wood'), 'BridgeA', [-0.8, 0.15, -12], { parent: root, scale: 3.0 });
  await lib.spawn(P('bridge_side_wood'), 'BridgeC', [4.8, 0.15, -12], { parent: root, scale: 3.0 });

  // One big flat ford under the whole blue crossing — never sink / never jam
  heights.addPad({ id: 'river_ford', x: 2, z: -12, hx: 14, hz: 7.5, y: 0.12 });
  heights.addPad({ id: 'bridge_deck', x: 2, z: -12, hx: 6.5, hz: 4.2, y: 0.28 });
  heights.addPad({ id: 'bridge_north', x: 2, z: -6.5, hx: 6, hz: 2.2, y: 0.08 });
  heights.addPad({ id: 'bridge_south', x: 2, z: -17.5, hx: 6, hz: 2.2, y: 0.08 });

  for (const [x, z] of [
    [-22, -7],
    [22, -17],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Fern_1'), `RiverFern_${x}`, [x, 0, z], { parent: root, scale: 1.3 });
  }
}

async function addCoast(root: Entity) {
  const oceanMat = new StandardMaterial();
  oceanMat.diffuse = new Color(0.35, 0.52, 0.58);
  oceanMat.emissive = new Color(0.08, 0.14, 0.16);
  oceanMat.opacity = 0.88;
  oceanMat.shininess = 90;
  oceanMat.update();
  const ocean = new Entity('NorthOcean');
  ocean.addComponent('render', { type: 'box' });
  ocean.setLocalScale(340, 0.25, 50);
  ocean.setPosition(0, -0.2, 98);
  applyMat(ocean, oceanMat);
  root.addChild(ocean);
}

async function addForest(lib: AssetLibrary, root: Entity, collisions: CollisionWorld) {
  // Spacious woodland — trees with clear gaps between them
  const trees: Array<[string, number, number, number, number]> = [
    [N('CommonTree_5'), -18, -28, 1.45, 10],
    [N('Pine_4'), -28, -40, 1.5, 40],
    [N('CommonTree_3'), -8, -45, 1.35, 0],
    [N('CommonTree_1'), 16, -42, 1.3, 70],
    [N('Pine_2'), 24, -32, 1.4, 20],
    [N('CommonTree_5'), 10, -52, 1.4, -30],
    [N('TwistedTree_2'), -22, -52, 1.25, 55],
  ];
  let i = 0;
  for (const [url, x, z, s, r] of trees) {
    await lib.spawn(url, `Forest_${i}`, [x, 0, z], { parent: root, scale: s, rotationY: r });
    if (url.includes('Tree') || url.includes('Pine')) {
      collisions.addBox(`tree_${i}`, x, z, 0.4, 0.4);
    }
    i++;
  }

  await lib.spawn(N('Flower_3_Group'), 'FoxClearingFlower', [-14, 0, -36], { parent: root, scale: 1.2 });
  await lib.spawn(N('Flower_4_Group'), 'FoxClearingFlowerB', [-16, 0, -34], { parent: root, scale: 1.1 });
  await lib.spawn(N('Mushroom_Common'), 'GlowShroomA', [-10, 0, -38], { parent: root, scale: 1.6 });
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
