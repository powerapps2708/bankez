import {
  Asset,
  BLEND_NORMAL,
  Color,
  Entity,
  FOG_LINEAR,
  StandardMaterial,
  type Application,
} from 'playcanvas';
import { InteractSystem } from '../interact/InteractSystem';
import { RainSystem } from '../weather/RainSystem';
import { AssetLibrary, F, N, P, V } from './AssetLibrary';
import { CollisionWorld } from './CollisionWorld';
import { buildModularHouse } from './ModularHouse';
import { HouseZones } from './HouseZones';
import { addRiverSurface, createRiverMaterial } from './RiverWater';
import { buildStoryLandmarks, type LandmarkKit } from './StoryLandmarks';
import { WaterVolumes } from './WaterVolumes';

export type BellwaterWorldContext = {
  root: Entity;
  collisions: CollisionWorld;
  interacts: InteractSystem;
  rain: RainSystem;
  water: WaterVolumes;
  houses: HouseZones;
  landmarks: LandmarkKit;
};

/**
 * Expanded rainy Bellwater valley — connected landmarks, collision, interactables.
 */
export async function buildBellwaterWorld(app: Application): Promise<BellwaterWorldContext> {
  const root = new Entity('BellwaterWorld');
  app.root.addChild(root);

  const collisions = new CollisionWorld();
  const interacts = new InteractSystem();
  const water = new WaterVolumes();
  const houses = new HouseZones();
  const lib = new AssetLibrary(app);

  await lib.preload([
    V('Wall_Plaster_Straight'),
    V('Wall_Plaster_Window_Wide_Round'),
    V('Wall_Plaster_Door_Round'),
    V('Wall_UnevenBrick_Straight'),
    V('Wall_UnevenBrick_Window_Wide_Round'),
    V('Wall_UnevenBrick_Door_Round'),
    V('Floor_WoodDark'),
    V('Floor_UnevenBrick'),
    V('Floor_Brick'),
    V('Corner_Exterior_Brick'),
    V('Corner_Exterior_Wood'),
    V('Roof_RoundTiles_4x8'),
    V('Roof_RoundTiles_6x8'),
    V('Roof_RoundTiles_4x6'),
    V('Roof_Dormer_RoundTile'),
    V('Overhang_Roof_Plaster'),
    V('Door_1_Round'),
    V('DoorFrame_Round_Brick'),
    V('WindowShutters_Wide_Round_Open'),
    V('Prop_Chimney'),
    V('Prop_WoodenFence_Single'),
    V('Prop_WoodenFence_Extension1'),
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
    N('RockPath_Square_Wide'),
    N('RockPath_Round_Thin'),
    N('Fern_1'),
    N('Plant_1_Big'),
    P('bridge_center_wood'),
    P('bridge_side_wood'),
    P('watermill'),
    P('watermill-wide'),
    P('lantern'),
    P('stall'),
    P('stall-red'),
    P('fence'),
    P('hedge'),
    P('fountain-round'),
    P('cart'),
    F('bedSingle'),
    F('bedDouble'),
    F('chair'),
    F('chairCushion'),
    F('chairRounded'),
    F('table'),
    F('tableRound'),
    F('tableCloth'),
    F('bookcaseOpen'),
    F('bookcaseClosed'),
    F('sideTable'),
    F('sideTableDrawers'),
    F('desk'),
    F('loungeChair'),
    F('books'),
    F('bathroomMirror'),
    F('pottedPlant'),
    F('rugRectangle'),
    F('cabinetBed'),
    F('lampRoundFloor'),
    F('pillow'),
    F('bench'),
    F('bear'),
    F('cabinetBedDrawer'),
  ]);

  addBaseAtmosphere(app);
  const rain = new RainSystem(app, root);

  await addTerrain(lib, root);
  await addVillage(lib, root, collisions, interacts, houses);
  await addFarmland(lib, root, collisions, interacts);
  await addRoads(lib, root);
  await addForest(lib, root, collisions, rain);
  await addWaterAndFalls(lib, root, app, collisions, interacts, rain, water);
  const landmarks = await buildStoryLandmarks(lib, root, app, collisions, interacts);
  await addCoastAndMountains(lib, root, collisions, interacts);
  await addPropsAndLanterns(lib, root, collisions, interacts);
  await addAdventureInteractables(lib, root, collisions, interacts);

  return { root, collisions, interacts, rain, water, houses, landmarks };
}

async function addTerrain(lib: AssetLibrary, root: Entity) {
  const ground = new Entity('Terrain');
  ground.addComponent('render', { type: 'box' });
  ground.setLocalScale(240, 0.4, 280);
  ground.setPosition(0, -0.2, -30);
  const mat = new StandardMaterial();
  mat.diffuse = new Color(0.28, 0.4, 0.26);
  mat.specular = new Color(0.12, 0.14, 0.14);
  mat.shininess = 35;
  mat.useLighting = true;
  try {
    const texAsset = await loadTexture(lib.app, 'assets/bellwater/nature/GroundGrass.png');
    mat.diffuseMap = texAsset.resource as never;
    mat.diffuseMapTiling.set(30, 36);
    mat.diffuse = new Color(0.75, 0.82, 0.72);
  } catch {
    /* keep solid */
  }
  mat.update();
  if (ground.render?.meshInstances[0]) ground.render.meshInstances[0].material = mat;
  root.addChild(ground);

  let i = 0;
  for (let x = -70; x <= 70; x += 12) {
    for (let z = -90; z <= 45; z += 12) {
      if (x > -18 && x < 0 && z < -10 && z > -70) continue;
      await lib.spawn(N('Grass_Common_Short'), `Patch_${i++}`, [x + 1.5, 0, z + 1], {
        parent: root,
        scale: 1.6,
        rotationY: (x * z) % 360,
      });
    }
  }
}

async function addRoads(lib: AssetLibrary, root: Entity) {
  // Main spine: coast/village (z+) → square → forest → waterfall (z-)
  for (let z = 28; z >= -62; z -= 2.4) {
    await lib.spawn(N('RockPath_Round_Wide'), `Road_${z}`, [0.5, 0.02, z], { parent: root, scale: 1.35 });
    // Soft shoulders so the route reads clearly in rain
    if (Math.round(z) % 5 === 0) {
      await lib.spawn(N('RockPath_Round_Thin'), `RoadShoulderL_${z}`, [-1.8, 0.015, z], {
        parent: root,
        scale: 0.95,
        rotationY: 12,
      });
      await lib.spawn(N('RockPath_Round_Thin'), `RoadShoulderR_${z}`, [2.8, 0.015, z + 0.4], {
        parent: root,
        scale: 0.95,
        rotationY: -8,
      });
    }
  }
  // Village square
  for (const [x, z] of [
    [-4, -8],
    [0, -8],
    [4, -8],
    [-4, -12],
    [0, -12],
    [4, -12],
    [-2, -10],
    [2, -10],
    [-6, -10],
    [6, -10],
  ] as Array<[number, number]>) {
    await lib.spawn(N('RockPath_Square_Wide'), `Square_${x}_${z}`, [x, 0.03, z], { parent: root, scale: 1.25 });
  }
  // Farmland spur (west)
  for (let t = 0; t < 12; t++) {
    await lib.spawn(N('RockPath_Round_Thin'), `FarmPath_${t}`, [-3 - t * 1.8, 0.02, 4 - t * 0.3], {
      parent: root,
      rotationY: 85,
      scale: 1.1,
    });
  }
  // Mill / bridge spur
  for (let t = 0; t < 14; t++) {
    await lib.spawn(N('RockPath_Round_Thin'), `MillPath_${t}`, [-2 - t * 1.4, 0.02, -22 - t * 1.2], {
      parent: root,
      rotationY: 42,
      scale: 1.15,
    });
  }
  // Hidden east forest path
  for (let t = 0; t < 16; t++) {
    await lib.spawn(N('RockPath_Round_Thin'), `Hidden_${t}`, [7 + t * 1.5, 0.02, -14 - t * 2.0], {
      parent: root,
      rotationY: -38,
      scale: 0.95,
    });
  }
  // Cliff path toward mountains
  for (let t = 0; t < 10; t++) {
    await lib.spawn(N('RockPath_Round_Thin'), `CliffPath_${t}`, [3 + t * 0.4, 0.02, -55 - t * 1.8], {
      parent: root,
      rotationY: -10,
      scale: 1.05,
    });
  }
  // Coast spur south
  for (let t = 0; t < 8; t++) {
    await lib.spawn(N('RockPath_Round_Thin'), `CoastPath_${t}`, [2 + (t % 2) * 0.5, 0.02, 16 + t * 2.2], {
      parent: root,
      scale: 1.1,
    });
  }
  // Forest clearing ring (east of square) — readable landmark
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    await lib.spawn(N('RockPath_Round_Thin'), `Clearing_${a}`, [14 + Math.cos(ang) * 3.2, 0.02, -28 + Math.sin(ang) * 3.2], {
      parent: root,
      scale: 1.05,
      rotationY: (a * 45) % 360,
    });
  }
}

async function addVillage(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
  houses: HouseZones,
) {
  // Roomier interiors (5×5 / 5×4) with clear gaps between buildings
  await buildModularHouse(
    lib,
    root,
    {
      name: 'CottageEnterable',
      origin: [-20, 0, -4],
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

  await buildModularHouse(
    lib,
    root,
    {
      name: 'HouseNearEntrance',
      origin: [14, 0, -2],
      widthCells: 5,
      depthCells: 5,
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
      name: 'BakeryShop',
      origin: [-22, 0, -26],
      widthCells: 5,
      depthCells: 4,
      style: 'plaster',
      doorSide: 'east',
      shopfront: true,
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
      name: 'HouseNorth',
      origin: [16, 0, -30],
      widthCells: 5,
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
      name: 'FishermansHut',
      origin: [-30, 0, 14],
      widthCells: 4,
      depthCells: 4,
      style: 'plaster',
      doorSide: 'south',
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
      name: 'AbandonedMansion',
      origin: [28, 0, -48],
      widthCells: 6,
      depthCells: 5,
      style: 'brick',
      doorSide: 'west',
      abandoned: true,
      fancy: true,
      enterable: true,
    },
    collisions,
    interacts,
    houses,
  );

  for (let i = 0; i < 4; i++) {
    await lib.spawn(V('Prop_WoodenFence_Single'), `FenceYardL_${i}`, [-11, 0, 8 - i * 2.2], {
      parent: root,
      rotationY: 90,
    });
    await lib.spawn(V('Prop_WoodenFence_Extension1'), `FenceYardR_${i}`, [11, 0, 8 - i * 2.2], {
      parent: root,
      rotationY: 90,
    });
  }

  await lib.spawn(P('fountain-round'), 'SquareFountain', [0.4, 0, -10], { parent: root, scale: 1.35 });
  collisions.addBox('fountain', 0.4, -10, 1.1, 1.1);

  await lib.spawn(P('stall-red'), 'BakeryStall', [-12, 0, -18], { parent: root, rotationY: 15, scale: 1.15 });
  await lib.spawn(P('stall'), 'MarketStall', [8, 0, -14], { parent: root, rotationY: -12, scale: 1.1 });
  await lib.spawn(P('cart'), 'Cart', [5, 0, -4], { parent: root, rotationY: 100, scale: 1.05 });
  collisions.addBox('cart', 5, -4, 0.9, 0.6);
}

async function addFarmland(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
) {
  // Outskirts west of village — open fields with hedges / crates
  for (const [x, z] of [
    [-22, 6],
    [-26, 4],
    [-30, 8],
    [-24, 0],
    [-28, -2],
  ] as Array<[number, number]>) {
    await lib.spawn(P('hedge'), `FarmHedge_${x}_${z}`, [x, 0, z], { parent: root, scale: 1.5, rotationY: 90 });
    collisions.addBox(`farmHedge_${x}`, x, z, 1.6, 0.4);
  }
  await lib.spawn(V('Prop_Wagon'), 'FarmWagon', [-24, 0, 2], { parent: root, rotationY: -40 });
  await lib.spawn(V('Prop_Crate'), 'FarmCrateA', [-22, 0, 3], { parent: root });
  await lib.spawn(V('Prop_Crate'), 'FarmCrateB', [-21.4, 0, 2.4], { parent: root, scale: 0.9 });
  collisions.addBox('farmWagon', -24, 2, 1.2, 0.8);

  for (const [x, z] of [
    [-20, 8],
    [-27, 10],
    [-32, 2],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Flower_3_Group'), `FarmFlower_${x}`, [x, 0, z], { parent: root, scale: 1.3 });
  }

  interacts.add({
    id: 'farm_sign',
    kind: 'inspect',
    prompt: 'Inspect',
    position: { x: -26, y: 1, z: 8 },
    radius: 2.4,
    once: false,
    onActivate: () => {
      const el = document.getElementById('whisper');
      if (el) {
        el.textContent = 'Outskirts of Bellwater — fields soft with rain.';
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 2800);
      }
    },
  });
  // Sign post visual — kept clear of cottage doorway
  await lib.spawn(V('Prop_Brick1'), 'FarmSign', [-26, 0, 8], { parent: root, scale: 0.7 });
}

async function addForest(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  rain: RainSystem,
) {
  const trees: Array<[string, number, number, number, number]> = [
    [N('CommonTree_5'), -18, 8, 1.4, 10],
    [N('CommonTree_3'), -22, -6, 1.6, 40],
    [N('Pine_4'), -28, -18, 1.55, 0],
    [N('CommonTree_1'), -16, 14, 1.3, 70],
    [N('CommonTree_5'), -8, 18, 1.35, 25],
    [N('Pine_2'), 12, 16, 1.4, 55],
    [N('CommonTree_3'), 16, 8, 1.25, 15],
    [N('TwistedTree_2'), -30, -28, 1.45, 20],
    [N('Pine_2'), -16, -48, 1.7, 90],
    [N('CommonTree_5'), -24, -52, 1.5, 15],
    [N('CommonTree_3'), 22, -8, 1.4, 55],
    [N('Pine_4'), 26, -20, 1.6, 5],
    [N('CommonTree_1'), 20, -28, 1.35, 100],
    [N('CommonTree_5'), 28, -40, 1.55, 25],
    [N('Pine_2'), 14, -52, 1.65, 60],
    [N('TwistedTree_2'), 10, -44, 1.3, -15],
    [N('CommonTree_3'), 32, -30, 1.45, 80],
    [N('Pine_4'), -8, -68, 1.8, 0],
    [N('CommonTree_5'), 8, -70, 1.5, 30],
    [N('CommonTree_1'), -34, -38, 1.4, 45],
    [N('Pine_2'), 34, -50, 1.5, 12],
    [N('CommonTree_5'), -12, -30, 1.45, 33],
    [N('Pine_4'), 6, -36, 1.5, 70],
    [N('CommonTree_3'), 18, -58, 1.4, 20],
    [N('TwistedTree_2'), -20, -62, 1.35, 50],
    [N('CommonTree_5'), 24, -64, 1.5, 5],
    [N('Pine_2'), 12, -24, 1.55, 40],
    [N('CommonTree_1'), -6, -40, 1.4, 80],
    [N('CommonTree_3'), 4, -48, 1.45, 15],
    // Expanded outer belt
    [N('Pine_4'), -48, -10, 1.7, 25],
    [N('CommonTree_5'), -52, -30, 1.55, 60],
    [N('Pine_2'), -46, -50, 1.65, 10],
    [N('CommonTree_3'), -40, 8, 1.4, 90],
    [N('TwistedTree_2'), 42, -12, 1.5, 15],
    [N('Pine_4'), 48, -28, 1.7, 40],
    [N('CommonTree_5'), 44, -48, 1.5, 70],
    [N('CommonTree_1'), 38, 6, 1.35, 20],
    [N('Pine_2'), -55, -70, 1.8, 0],
    [N('CommonTree_5'), 52, -66, 1.55, 35],
    [N('CommonTree_3'), -42, 22, 1.4, 50],
    [N('Pine_4'), 36, 20, 1.6, -20],
  ];
  let i = 0;
  for (const [url, x, z, s, r] of trees) {
    const ent = await lib.spawn(url, `Tree_${i++}`, [x, 0, z], { parent: root, scale: s, rotationY: r });
    collisions.addBox(`tree_${x}_${z}`, x, z, 0.55 * s, 0.55 * s);
    if (ent) rain.addWindTarget(ent);
  }

  for (const [x, z] of [
    [-10, 2],
    [-8, 8],
    [8, 2],
    [11, -12],
    [-18, -22],
    [6, -26],
    [-4, -42],
    [12, -38],
    [-26, 2],
    [20, -46],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Bush_Common_Flowers'), `Bush_${x}_${z}`, [x, 0, z], {
      parent: root,
      scale: 1.25,
    });
  }

  for (let z = 22; z > -58; z -= 6) {
    await lib.spawn(N('Grass_Common_Tall'), `GrassL_${z}`, [-4.2, 0, z], { parent: root, scale: 1.25 });
    await lib.spawn(N('Grass_Wispy_Tall'), `GrassR_${z}`, [5.2, 0, z + 1], { parent: root, scale: 1.15 });
    if (z % 12 === 0) {
      await lib.spawn(N('Flower_3_Group'), `Flower_${z}`, [-3.2, 0, z + 1], { parent: root, scale: 1.1 });
      await lib.spawn(N('Flower_4_Group'), `FlowerR_${z}`, [4.4, 0, z - 0.5], { parent: root, scale: 1.1 });
    }
  }

  // East clearing — rocks kept clear of house interiors
  await lib.spawn(N('Rock_Medium_2'), 'ClearingRockA', [10, 0, -38], { parent: root, scale: 2.0, rotationY: 35 });
  await lib.spawn(N('Rock_Medium_1'), 'ClearingRockB', [8.5, 0, -35], { parent: root, scale: 1.5, rotationY: -20 });
  collisions.addBox('clearingRockA', 10, -38, 0.65, 0.65);
  collisions.addBox('clearingRockB', 8.5, -35, 0.5, 0.5);
  await lib.spawn(N('Fern_1'), 'ClearingFern', [9, 0, -36.5], { parent: root, scale: 1.3 });
  await lib.spawn(N('Plant_1_Big'), 'ClearingPlant', [11.5, 0, -39], { parent: root, scale: 1.2 });
  await lib.spawn(N('Flower_3_Group'), 'ClearingFlowers', [7.8, 0, -37], { parent: root, scale: 1.2 });
}

async function addWaterAndFalls(
  lib: AssetLibrary,
  root: Entity,
  app: Application,
  collisions: CollisionWorld,
  interacts: InteractSystem,
  rain: RainSystem,
  water: WaterVolumes,
) {
  const oceanMat = makeWaterMaterial(0.12, 0.36, 0.52, 0.82);
  const riverSurfaceMat = createRiverMaterial(app);

  // Wide winding river west of village → mill → falls. ~14m channel.
  const riverPath: Array<[number, number]> = [
    [-50, 10],
    [-44, 2],
    [-38, -8],
    [-34, -18],
    [-32, -28],
    [-28, -36],
    [-22, -44],
    [-14, -50],
    [-8, -56],
  ];

  const bedMat = new StandardMaterial();
  bedMat.diffuse = new Color(0.22, 0.18, 0.12);
  bedMat.shininess = 6;
  bedMat.update();

  const bankMat = new StandardMaterial();
  bankMat.diffuse = new Color(0.34, 0.4, 0.22);
  bankMat.emissive = new Color(0.02, 0.03, 0.01);
  bankMat.shininess = 8;
  bankMat.update();

  const shoreMat = new StandardMaterial();
  shoreMat.diffuse = new Color(0.48, 0.42, 0.3);
  shoreMat.shininess = 10;
  shoreMat.update();

  const RIVER_WIDTH = 14;
  let riverSeg = 0;
  const bankPoints: Array<{ x: number; z: number; nx: number; nz: number }> = [];

  for (let i = 0; i < riverPath.length - 1; i++) {
    const [x0, z0] = riverPath[i];
    const [x1, z1] = riverPath[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const ry = (Math.atan2(dx, dz) * 180) / Math.PI;
    const steps = Math.max(2, Math.ceil(len / 4.5));

    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const x = x0 + dx * t;
      const z = z0 + dz * t;
      const segLen = len / steps + 2.2;
      const width = RIVER_WIDTH + Math.sin(i * 1.3 + s * 0.8) * 1.8;

      // Dark channel under the water so depth reads
      const bed = new Entity(`RiverBed_${riverSeg}`);
      bed.addComponent('render', { type: 'box' });
      bed.setLocalScale(width + 2.4, 0.35, segLen);
      bed.setPosition(x, -0.28, z);
      bed.setEulerAngles(0, ry, 0);
      applyMat(bed, bedMat);
      root.addChild(bed);

      addRiverSurface(root, `River_${riverSeg}`, x, 0.06, z, width, segLen, ry, riverSurfaceMat);

      // Broad grassy shelves — not thin brown curbs
      const rad = (ry * Math.PI) / 180;
      const nx = Math.cos(rad);
      const nz = -Math.sin(rad);
      for (const side of [-1, 1] as const) {
        const shelfX = x + nx * side * (width * 0.5 + 1.8);
        const shelfZ = z + nz * side * (width * 0.5 + 1.8);
        const shelf = new Entity(`RiverShelf_${riverSeg}_${side}`);
        shelf.addComponent('render', { type: 'box' });
        shelf.setLocalScale(3.6, 0.22, segLen * 0.98);
        shelf.setPosition(shelfX, -0.04, shelfZ);
        shelf.setEulerAngles(0, ry, 0);
        applyMat(shelf, bankMat);
        root.addChild(shelf);

        const mudX = x + nx * side * (width * 0.5 + 0.55);
        const mudZ = z + nz * side * (width * 0.5 + 0.55);
        const mud = new Entity(`RiverMud_${riverSeg}_${side}`);
        mud.addComponent('render', { type: 'box' });
        mud.setLocalScale(1.5, 0.1, segLen * 0.9);
        mud.setPosition(mudX, -0.02, mudZ);
        mud.setEulerAngles(0, ry, 0);
        applyMat(mud, shoreMat);
        root.addChild(mud);

        bankPoints.push({ x: shelfX, z: shelfZ, nx, nz });
      }

      water.add({
        id: `river_${riverSeg}`,
        x,
        z,
        hx: width * 0.45,
        hz: segLen * 0.45,
        depth: 0.45,
        drag: 0.48,
      });
      riverSeg += 1;
    }
  }

  // Sparse small pebbles on banks only — never in the channel, never near houses
  const houseKeepOut = (x: number, z: number) => {
    const zones: Array<[number, number, number, number]> = [
      [-21, -5, -11, 5],
      [13, -3, 23, 7],
      [-23, -27, -11, -17],
      [15, -31, 25, -21],
      [-31, 13, -23, 21],
      [27, -49, 39, -39],
    ];
    return zones.some(([minX, minZ, maxX, maxZ]) => x > minX && x < maxX && z > minZ && z < maxZ);
  };

  let pebbleI = 0;
  for (let i = 0; i < bankPoints.length; i += 5) {
    const bp = bankPoints[i];
    const side = i % 2 === 0 ? 1 : -1;
    const px = bp.x + bp.nx * side * 0.4;
    const pz = bp.z + bp.nz * side * 0.4;
    if (houseKeepOut(px, pz)) continue;
    await lib.spawn(N('Pebble_Round_1'), `RiverPebble_${pebbleI++}`, [px, 0, pz], {
      parent: root,
      scale: 0.7 + (i % 3) * 0.15,
      rotationY: (i * 37) % 360,
    });
  }

  // A few medium rocks well OFF the water, far from houses
  for (const [x, z, s, r] of [
    [-48, 14, 1.2, 20],
    [-42, -14, 1.1, 80],
    [-38, -34, 1.15, -30],
    [-18, -54, 1.2, 40],
  ] as Array<[number, number, number, number]>) {
    if (houseKeepOut(x, z)) continue;
    await lib.spawn(N('Rock_Medium_1'), `RiverRock_${x}_${z}`, [x, 0, z], {
      parent: root,
      scale: s,
      rotationY: r,
    });
  }

  for (const [x, z] of [
    [-46, 6],
    [-40, -20],
    [-30, -40],
    [-16, -52],
  ] as Array<[number, number]>) {
    await lib.spawn(N('Fern_1'), `RiverFern_${x}`, [x, 0, z], { parent: root, scale: 1.35 });
    await lib.spawn(N('Grass_Wispy_Tall'), `RiverGrass_${x}`, [x + 1.4, 0, z + 0.6], {
      parent: root,
      scale: 1.45,
    });
  }

  const pool = new Entity('FallsPool');
  pool.addComponent('render', { type: 'box' });
  pool.setLocalScale(22, 0.2, 18);
  pool.setPosition(-6, 0.04, -58);
  const poolMi = pool.render?.meshInstances?.[0];
  if (poolMi) poolMi.material = riverSurfaceMat;
  root.addChild(pool);
  water.add({ id: 'falls_pool', x: -6, z: -58, hx: 10, hz: 8.5, depth: 0.5, drag: 0.45 });

  const ocean = new Entity('Ocean');
  ocean.addComponent('render', { type: 'box' });
  ocean.setLocalScale(220, 0.28, 56);
  ocean.setPosition(0, -0.22, 58);
  applyMat(ocean, oceanMat);
  root.addChild(ocean);
  water.add({ id: 'shore', x: 0, z: 46, hx: 36, hz: 4.5, depth: 0.2, drag: 0.65 });

  const falls = new Entity('WaterfallSheet');
  falls.addComponent('render', { type: 'box' });
  falls.setLocalScale(6.5, 16, 0.55);
  falls.setPosition(-4, 7.2, -64);
  const fallsMat = makeWaterMaterial(0.78, 0.9, 0.98, 0.58);
  fallsMat.emissive = new Color(0.42, 0.52, 0.62);
  fallsMat.update();
  applyMat(falls, fallsMat);
  root.addChild(falls);

  const fallsBack = new Entity('WaterfallSheetBack');
  fallsBack.addComponent('render', { type: 'box' });
  fallsBack.setLocalScale(4.2, 12, 0.35);
  fallsBack.setPosition(-5.5, 8, -65.2);
  const fallsBackMat = makeWaterMaterial(0.65, 0.8, 0.92, 0.4);
  fallsBackMat.emissive = new Color(0.3, 0.4, 0.5);
  fallsBackMat.update();
  applyMat(fallsBack, fallsBackMat);
  root.addChild(fallsBack);

  let fallT = 0;
  app.on('update', (dt: number) => {
    fallT += dt;
    fallsMat.opacity = 0.5 + Math.sin(fallT * 6) * 0.1;
    fallsMat.update();
    fallsBackMat.opacity = 0.32 + Math.sin(fallT * 5 + 1) * 0.08;
    fallsBackMat.update();
  });

  for (const [x, y, z, s, r] of [
    [-4, 0, -65, 5.2, 20],
    [-1, 1.8, -66, 4.2, 160],
    [-8, 2.8, -67, 4.8, 200],
    [-12, 0, -60, 3.2, 30],
    [0, 0.5, -62, 3.4, 10],
    [4, 0, -64, 3.0, -40],
  ] as Array<[number, number, number, number, number]>) {
    await lib.spawn(N('Rock_Medium_2'), `FallsRock_${x}_${z}`, [x, y, z], {
      parent: root,
      scale: s,
      rotationY: r,
    });
    collisions.addBox(`fallsRock_${x}_${z}`, x, z, 1.1 * s * 0.35, 1.1 * s * 0.35);
  }

  await lib.spawn(P('bridge_center_wood'), 'BridgeCenter', [-14, 0.25, -50], {
    parent: root,
    scale: 3.4,
    rotationY: 32,
  });
  await lib.spawn(P('bridge_side_wood'), 'BridgeSideA', [-11.5, 0.25, -48], {
    parent: root,
    scale: 3.0,
    rotationY: 32,
  });
  await lib.spawn(P('bridge_side_wood'), 'BridgeSideB', [-16.5, 0.25, -52], {
    parent: root,
    scale: 3.0,
    rotationY: 32,
  });

  // Watermill is built in buildStoryLandmarks() as a visible landmark near the river

  interacts.add({
    id: 'waterfall_view',
    kind: 'inspect',
    prompt: 'Observe',
    position: { x: -2, y: 1, z: -54 },
    radius: 3.2,
    onActivate: () => whisper('The falls roar through the rain — peaceful and loud.'),
  });
  interacts.add({
    id: 'river_wade',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: -34, y: 1, z: -18 },
    radius: 4,
    onActivate: () => whisper('A cold river cuts the valley. Wade carefully.'),
  });

  void rain;
}

async function addCoastAndMountains(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
) {
  for (const [x, z, s, r] of [
    [-22, 34, 2.6, 0],
    [-10, 36, 2.0, 40],
    [8, 35, 2.3, -30],
    [20, 34, 2.7, 70],
    [-30, 28, 2.2, 20],
    [28, 30, 2.4, -50],
  ] as Array<[number, number, number, number]>) {
    await lib.spawn(N('Rock_Medium_1'), `Shore_${x}`, [x, -0.1, z], {
      parent: root,
      scale: s,
      rotationY: r,
    });
    collisions.addBox(`shore_${x}`, x, z, 0.9 * s * 0.4, 0.9 * s * 0.4);
  }

  const peaks: Array<[number, number, number, number, string]> = [
    [-36, -82, 11, 10, N('Rock_Medium_3')],
    [-16, -88, 14, 40, N('Rock_Medium_2')],
    [2, -90, 16, 0, N('Rock_Medium_1')],
    [20, -86, 13, 60, N('Rock_Medium_3')],
    [38, -80, 10, -20, N('Rock_Medium_2')],
    [-44, -72, 9, 80, N('Rock_Medium_1')],
    [-6, -92, 12, 25, N('Rock_Medium_2')],
    [14, -94, 10, -35, N('Rock_Medium_3')],
  ];
  let i = 0;
  for (const [x, z, s, r, url] of peaks) {
    await lib.spawn(url, `Peak_${i++}`, [x, 0, z], { parent: root, scale: s, rotationY: r });
  }

  interacts.add({
    id: 'coast_view',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: 2, y: 1, z: 30 },
    radius: 3,
    onActivate: () => whisper('Grey ocean under the rain. Your island ends here — for now.'),
  });
}

async function addPropsAndLanterns(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
) {
  const lanternSpots: Array<[number, number, number]> = [
    [-3.8, 0, 10],
    [4.5, 0, 10],
    [-4.2, 0, -8],
    [4.8, 0, -8],
    [-7, 0, -24],
    [2, 0, -34],
    [-12, 0, -38],
    [8, 0, -50],
  ];
  let i = 0;
  for (const [x, y, z] of lanternSpots) {
    const lantern = await lib.spawn(P('lantern'), `Lantern_${i}`, [x, y, z], { parent: root, scale: 1.35 });
    const glow = new Entity(`LanternGlow_${i}`);
    glow.addComponent('light', {
      type: 'point',
      color: new Color(1, 0.72, 0.38),
      intensity: 0.85,
      range: 9,
      castShadows: false,
    });
    glow.setPosition(x, y + 1.7, z);
    root.addChild(glow);

    // Warm window feel near houses
    if (i < 4) {
      const windowGlow = new Entity(`WindowGlow_${i}`);
      windowGlow.addComponent('light', {
        type: 'point',
        color: new Color(1, 0.78, 0.45),
        intensity: 0.4,
        range: 5,
        castShadows: false,
      });
      windowGlow.setPosition(x - 2, 1.8, z - 3);
      root.addChild(windowGlow);
    }

    if (lantern && i === 0) {
      interacts.add({
        id: 'lantern_0',
        kind: 'use',
        prompt: 'Inspect',
        position: { x, y: 1, z },
        radius: 2,
        entity: lantern,
        onActivate: () => whisper('Warm light against the rain. Someone lit this recently.'),
      });
    }
    i++;
  }

  await lib.spawn(P('hedge'), 'HedgeA', [-7, 0, -4], { parent: root, scale: 1.4, rotationY: 90 });
  await lib.spawn(P('fence'), 'YardFence', [16, 0, -4], { parent: root, rotationY: 90, scale: 1.25 });
  collisions.addBox('yardFence', 16, -4, 0.25, 1.4);

  // Village street details — crates along the path (no giant rock at spawn)
  for (const [x, z, s, r] of [
    [-5.5, 6, 0.7, 20],
    [3.2, 4, 0.65, -15],
    [-1, -14, 0.8, 40],
    [6.5, -16, 0.7, 10],
    [-8, -20, 0.75, -30],
  ] as Array<[number, number, number, number]>) {
    await lib.spawn(V('Prop_Crate'), `StreetCrate_${x}_${z}`, [x, 0, z], {
      parent: root,
      scale: s,
      rotationY: r,
    });
    collisions.addBox(`streetCrate_${x}_${z}`, x, z, 0.35 * s, 0.35 * s);
  }
  await lib.spawn(V('Prop_Wagon'), 'SquareWagon', [-5, 0, -5], { parent: root, scale: 1.05, rotationY: -25 });
  collisions.addBox('squareWagon', -5, -5, 1.2, 0.7);
  // Small path marker stones (not a blocking boulder)
  await lib.spawn(N('Rock_Medium_1'), 'PathPebbleA', [-2.2, 0, 14], { parent: root, scale: 0.55, rotationY: 20 });
  await lib.spawn(N('Rock_Medium_1'), 'PathPebbleB', [2.8, 0, 13.5], { parent: root, scale: 0.45, rotationY: -35 });
}

async function addAdventureInteractables(
  lib: AssetLibrary,
  root: Entity,
  collisions: CollisionWorld,
  interacts: InteractSystem,
) {
  // Soft guide toward the pipe works — no detective/clue content.
  await lib.spawn(V('Prop_Crate'), 'YardCrate', [-2.5, 0, -7], { parent: root, scale: 0.75 });
  collisions.addBox('yardCrate', -2.5, -7, 0.45, 0.45);
  await lib.spawn(P('lantern'), 'YardLamp', [5.5, 0, -6.5], { parent: root, scale: 0.9 });
  interacts.add({
    id: 'pipe_guide',
    kind: 'inspect',
    prompt: 'Look',
    position: { x: -2.5, y: 0.6, z: -7 },
    radius: 2.1,
    onActivate: () =>
      whisper('West along the wet path — a quiet pipeworks waits by the stream.'),
  });
}

function addBaseAtmosphere(app: Application) {
  const sun = new Entity('Sun');
  sun.addComponent('light', {
    type: 'directional',
    color: new Color(0.85, 0.9, 0.95),
    intensity: 0.95,
    castShadows: true,
    shadowDistance: 110,
    shadowResolution: 2048,
    shadowBias: 0.3,
    normalOffsetBias: 0.08,
  });
  sun.setEulerAngles(48, -28, 0);
  app.root.addChild(sun);

  app.scene.ambientLight = new Color(0.4, 0.46, 0.54);
  app.scene.exposure = 1.08;
  app.scene.fog.type = FOG_LINEAR;
  app.scene.fog.color = new Color(0.55, 0.62, 0.7);
  app.scene.fog.start = 24;
  app.scene.fog.end = 110;
}

function makeWaterMaterial(r: number, g: number, b: number, opacity: number) {
  const mat = new StandardMaterial();
  mat.diffuse = new Color(r, g, b);
  mat.specular = new Color(0.4, 0.45, 0.5);
  mat.shininess = 85;
  mat.opacity = opacity;
  mat.blendType = BLEND_NORMAL;
  mat.useLighting = true;
  mat.emissive = new Color(r * 0.12, g * 0.12, b * 0.16);
  mat.update();
  return mat;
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

function whisper(text: string) {
  const el = document.getElementById('whisper');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3200);
}
