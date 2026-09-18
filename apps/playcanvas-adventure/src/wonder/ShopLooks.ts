import {
  ADDRESS_CLAMP_TO_EDGE,
  BLEND_NORMAL,
  Color,
  Entity,
  FILTER_LINEAR,
  PIXELFORMAT_RGBA8,
  StandardMaterial,
  Texture,
  type Application,
} from 'playcanvas';
import type { ShopStyle } from '../progress/IslandProgress';
import type { AssetLibrary } from '../world/AssetLibrary';
import { F, N, P, V } from '../world/AssetLibrary';
import { CELL } from '../world/ModularHouse';
import { isLitePlay } from '../perf/litePlay';
import {
  previewShellColor,
  shopSignMeta,
  yardGlowColor,
  yardPadColor,
} from './ShopCatalog';

/**
 * Cute shop dressing — bakery is pink/blue cake-shop; bookshop hangs books; florist blooms.
 */
export function paintShopBuilding(house: Entity, style: ShopStyle, widthCells: number, depthCells: number) {
  const cx = ((widthCells - 1) * CELL) / 2;
  const cz = ((depthCells - 1) * CELL) / 2;

  if (style === 'bakery') {
    paintBakeryCute(house, cx, cz, widthCells, depthCells);
    return;
  }
  if (style === 'flower') {
    paintFloristCute(house, cx, cz, widthCells, depthCells);
    return;
  }
  if (style === 'bookshop') {
    paintBookshopCute(house, cx, cz, widthCells, depthCells);
    return;
  }
  if (style === 'restaurant') {
    paintRestaurantCute(house, cx, cz, widthCells, depthCells);
    return;
  }
  if (style === 'cafe') {
    paintCafeCute(house, cx, cz, widthCells, depthCells);
    return;
  }
  if (style === 'toystore') {
    paintToyShopCute(house, cx, cz, widthCells, depthCells);
    return;
  }
  paintGeneralCute(house, cx, cz, widthCells, depthCells);
}

/** Warm bookshop — tile roof replaced by a giant OPEN BOOK A-frame. */
function paintBookshopCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  const w = widthCells * CELL;
  const d = depthCells * CELL;

  // Hide terracotta tile roof — replace with book-shaped A-frame
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.35, 0.22, 0.14] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.55, 0.42, 0.28] as const;
    return [0.78, 0.65, 0.52] as const;
  });

  const coverL = softEmissive(0.52, 0.2, 0.16);
  const coverR = softEmissive(0.32, 0.18, 0.42);
  const pageCol = softEmissive(0.96, 0.93, 0.86);
  const pageEdge = softEmissive(0.9, 0.86, 0.78);
  const spineCol = softEmissive(0.28, 0.14, 0.1);
  const gold = softEmissive(0.9, 0.72, 0.32);

  // Left + right COVER panes (A-frame = open book)
  for (const side of [-1, 1] as const) {
    const cover = new Entity(`BookRoofCover_${side}`);
    cover.addComponent('render', { type: 'box' });
    cover.setLocalScale(w * 0.72, 0.1, d * 1.08);
    cover.setLocalPosition(cx + side * w * 0.28, 4.35, cz);
    cover.setLocalEulerAngles(0, 0, side * -42);
    applyMat(cover, side < 0 ? coverL : coverR);
    house.addChild(cover);

    // Cream PAGE face on the underside of each cover
    const pages = new Entity(`BookRoofPages_${side}`);
    pages.addComponent('render', { type: 'box' });
    pages.setLocalScale(w * 0.66, 0.06, d * 1.0);
    pages.setLocalPosition(cx + side * w * 0.26, 4.15, cz);
    pages.setLocalEulerAngles(0, 0, side * -42);
    applyMat(pages, pageCol);
    house.addChild(pages);

    // Page text lines
    for (let i = 0; i < 6; i++) {
      const line = new Entity(`PageLine_${side}_${i}`);
      line.addComponent('render', { type: 'box' });
      line.setLocalScale(w * 0.5, 0.02, 0.06);
      line.setLocalPosition(
        cx + side * (w * 0.2 + (i % 2) * 0.08),
        4.05 + i * 0.12,
        cz - d * 0.28 + i * (d * 0.1),
      );
      line.setLocalEulerAngles(0, 0, side * -42);
      applyMat(line, softEmissive(0.78, 0.72, 0.65));
      house.addChild(line);
    }
  }

  // Spine along the ridge
  const spine = new Entity('BookSpine');
  spine.addComponent('render', { type: 'box' });
  spine.setLocalScale(0.28, 0.22, d * 1.1);
  spine.setLocalPosition(cx, 5.55, cz);
  applyMat(spine, spineCol);
  house.addChild(spine);

  // Gold title band on the ridge spine
  const titleBand = new Entity('SpineTitle');
  titleBand.addComponent('render', { type: 'box' });
  titleBand.setLocalScale(0.12, 0.14, d * 0.55);
  titleBand.setLocalPosition(cx, 5.7, cz);
  applyMat(titleBand, gold);
  house.addChild(titleBand);

  // Front + back page edges (cream gables) so it reads as a book end-on
  for (const end of [-1, 1] as const) {
    const edge = new Entity(`BookPageEdge_${end}`);
    edge.addComponent('render', { type: 'box' });
    edge.setLocalScale(w * 0.95, 2.2, 0.1);
    edge.setLocalPosition(cx, 4.1, cz + end * (d * 0.54));
    applyMat(edge, pageEdge);
    house.addChild(edge);

    // Layered page lines on the cut edge
    for (let i = 0; i < 7; i++) {
      const stripe = new Entity(`EdgeStripe_${end}_${i}`);
      stripe.addComponent('render', { type: 'box' });
      stripe.setLocalScale(w * 0.88, 0.04, 0.06);
      stripe.setLocalPosition(cx, 3.3 + i * 0.25, cz + end * (d * 0.55));
      applyMat(stripe, softEmissive(0.82, 0.78, 0.7));
      house.addChild(stripe);
    }
  }

  // Soft cover eaves
  for (const side of [-1, 1] as const) {
    const eave = new Entity(`BookEave_${side}`);
    eave.addComponent('render', { type: 'box' });
    eave.setLocalScale(0.14, 0.12, d * 1.02);
    eave.setLocalPosition(cx + side * w * 0.52, 3.05, cz);
    applyMat(eave, side < 0 ? coverL : coverR);
    house.addChild(eave);
  }

  // Bookmark ribbon hanging from the ridge front
  const ribbon = new Entity('Bookmark');
  ribbon.addComponent('render', { type: 'box' });
  ribbon.setLocalScale(0.18, 1.1, 0.04);
  ribbon.setLocalPosition(cx + 0.15, 4.6, cz - d * 0.55);
  applyMat(ribbon, softEmissive(0.9, 0.35, 0.4));
  house.addChild(ribbon);

  // Leather / parchment awning
  const awning = new Entity('BookAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.95, 0.12, 1.45);
  awning.setLocalPosition(cx, 2.55, -1.55);
  applyMat(awning, softEmissive(0.45, 0.32, 0.22));
  house.addChild(awning);
  for (let i = 0; i < 5; i++) {
    const s = new Entity(`ParchmentStripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.15, 0.13, 1.4);
    s.setLocalPosition(cx - w * 0.35 + i * (w * 0.175), 2.56, -1.55);
    const cream = i % 2 === 0;
    applyMat(s, softEmissive(cream ? 0.92 : 0.4, cream ? 0.86 : 0.28, cream ? 0.72 : 0.18));
    house.addChild(s);
  }

  // Hanging books under the eave
  const beam = new Entity('HangBeam');
  beam.addComponent('render', { type: 'box' });
  beam.setLocalScale(w * 0.9, 0.14, 0.14);
  beam.setLocalPosition(cx, 3.85, -1.2);
  applyMat(beam, softEmissive(0.4, 0.28, 0.16));
  house.addChild(beam);

  for (let i = 0; i < 5; i++) {
    const chain = hangChain(house, cx - 1.6 + i * 0.8, 3.85, -1.2, 0.4 + (i % 2) * 0.12);
    chain.addChild(makeTinyBook(i));
  }
}

function makeTinyBook(seed: number) {
  const root = new Entity(`HangBook_${seed}`);
  root.setLocalPosition(0, -0.55, 0);
  root.setLocalEulerAngles(8, seed * 12, -6 + seed * 4);
  const covers: Array<[number, number, number]> = [
    [0.65, 0.25, 0.2],
    [0.2, 0.35, 0.65],
    [0.25, 0.5, 0.3],
    [0.55, 0.35, 0.15],
    [0.4, 0.25, 0.45],
  ];
  const book = new Entity('Cover');
  book.addComponent('render', { type: 'box' });
  book.setLocalScale(0.5, 0.7, 0.16);
  applyMat(book, softEmissive(...covers[seed % covers.length]!));
  root.addChild(book);
  const page = new Entity('Page');
  page.addComponent('render', { type: 'box' });
  page.setLocalScale(0.44, 0.64, 0.06);
  page.setLocalPosition(0, 0, -0.08);
  applyMat(page, solid(0.95, 0.92, 0.85));
  root.addChild(page);
  return root;
}

/** Clear OPEN book on a stand — readable as a book from the street. */
function makeGiantBookShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('GiantBookShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const coverL = softEmissive(0.55, 0.22, 0.18);
  const coverR = softEmissive(0.35, 0.2, 0.45);
  const pageCol = softEmissive(0.96, 0.93, 0.86);
  const wood = softEmissive(0.42, 0.28, 0.16);
  const gold = softEmissive(0.9, 0.75, 0.35);

  // Pedestal
  const stand = new Entity('Stand');
  stand.addComponent('render', { type: 'cylinder' });
  stand.setLocalScale(0.9, 0.35, 0.9);
  stand.setLocalPosition(0, 0.35, 0);
  applyMat(stand, wood);
  shed.addChild(stand);
  const top = new Entity('StandTop');
  top.addComponent('render', { type: 'cylinder' });
  top.setLocalScale(1.15, 0.1, 1.15);
  top.setLocalPosition(0, 0.72, 0);
  applyMat(top, softEmissive(0.5, 0.35, 0.2));
  shed.addChild(top);

  // Spine in the middle
  const spine = new Entity('Spine');
  spine.addComponent('render', { type: 'box' });
  spine.setLocalScale(0.22, 0.2, 1.7);
  spine.setLocalPosition(0, 0.9, 0);
  applyMat(spine, softEmissive(0.3, 0.15, 0.12));
  shed.addChild(spine);

  // Left cover (open, angled up)
  const leftCover = new Entity('LeftCover');
  leftCover.addComponent('render', { type: 'box' });
  leftCover.setLocalScale(1.55, 0.08, 1.85);
  leftCover.setLocalPosition(-0.95, 1.15, 0);
  leftCover.setLocalEulerAngles(0, 0, 28);
  applyMat(leftCover, coverL);
  shed.addChild(leftCover);

  // Right cover
  const rightCover = new Entity('RightCover');
  rightCover.addComponent('render', { type: 'box' });
  rightCover.setLocalScale(1.55, 0.08, 1.85);
  rightCover.setLocalPosition(0.95, 1.15, 0);
  rightCover.setLocalEulerAngles(0, 0, -28);
  applyMat(rightCover, coverR);
  shed.addChild(rightCover);

  // Left pages (cream, slightly above cover)
  const leftPages = new Entity('LeftPages');
  leftPages.addComponent('render', { type: 'box' });
  leftPages.setLocalScale(1.4, 0.06, 1.7);
  leftPages.setLocalPosition(-0.9, 1.28, 0);
  leftPages.setLocalEulerAngles(0, 0, 28);
  applyMat(leftPages, pageCol);
  shed.addChild(leftPages);

  // Right pages
  const rightPages = new Entity('RightPages');
  rightPages.addComponent('render', { type: 'box' });
  rightPages.setLocalScale(1.4, 0.06, 1.7);
  rightPages.setLocalPosition(0.9, 1.28, 0);
  rightPages.setLocalEulerAngles(0, 0, -28);
  applyMat(rightPages, pageCol);
  shed.addChild(rightPages);

  // Text lines on pages
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1] as const) {
      const line = new Entity(`Line_${side}_${i}`);
      line.addComponent('render', { type: 'box' });
      line.setLocalScale(1.0, 0.015, 0.04);
      line.setLocalPosition(side * 0.85, 1.35 + i * 0.06, -0.45 + i * 0.15);
      line.setLocalEulerAngles(0, 0, side * -28);
      applyMat(line, softEmissive(0.75, 0.7, 0.62));
      shed.addChild(line);
    }
  }

  // Gold title band on left cover
  const title = new Entity('TitleBand');
  title.addComponent('render', { type: 'box' });
  title.setLocalScale(0.9, 0.05, 0.35);
  title.setLocalPosition(-1.05, 1.45, -0.5);
  title.setLocalEulerAngles(0, 0, 28);
  applyMat(title, gold);
  shed.addChild(title);

  // Bookmark ribbon
  const ribbon = new Entity('Ribbon');
  ribbon.addComponent('render', { type: 'box' });
  ribbon.setLocalScale(0.12, 0.02, 0.7);
  ribbon.setLocalPosition(0.15, 0.95, -0.9);
  applyMat(ribbon, softEmissive(0.9, 0.35, 0.4));
  shed.addChild(ribbon);

  return shed;
}

/** Warm terracotta dining house — striped awning + chimney steam. */
function paintRestaurantCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  const w = widthCells * CELL;
  const d = depthCells * CELL;
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.38, 0.2, 0.12] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.72, 0.42, 0.28] as const;
    return [0.82, 0.48, 0.36] as const;
  });

  // Amber glass A-frame roof (like bakery red glass, but warm dining)
  const amber = glassMat(0.95, 0.55, 0.22, 0.42);
  const amberDeep = glassMat(0.78, 0.32, 0.12, 0.5);
  const wood = softEmissive(0.42, 0.24, 0.14);
  for (const side of [-1, 1] as const) {
    const pane = new Entity(`RestGlassRoof_${side}`);
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(w * 0.76, 0.07, d * 1.04);
    pane.setLocalPosition(cx + side * w * 0.3, 4.35, cz);
    pane.setLocalEulerAngles(0, 0, side * -42);
    applyMat(pane, side < 0 ? amber : amberDeep);
    house.addChild(pane);
  }
  for (const end of [-1, 1] as const) {
    const gable = new Entity(`RestGable_${end}`);
    gable.addComponent('render', { type: 'box' });
    gable.setLocalScale(w * 1.0, 2.2, 0.06);
    gable.setLocalPosition(cx, 4.0, cz + end * (d * 0.52));
    applyMat(gable, amber);
    house.addChild(gable);
  }
  const ridge = new Entity('RestRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.16, 0.14, d * 1.04);
  ridge.setLocalPosition(cx, 5.4, cz);
  applyMat(ridge, wood);
  house.addChild(ridge);

  // Chimney + steam
  const chim = new Entity('Chimney');
  chim.addComponent('render', { type: 'box' });
  chim.setLocalScale(0.55, 1.4, 0.55);
  chim.setLocalPosition(cx + w * 0.28, 5.5, cz - d * 0.15);
  applyMat(chim, softEmissive(0.45, 0.32, 0.26));
  house.addChild(chim);
  for (let i = 0; i < 3; i++) {
    const puff = new Entity(`Steam_${i}`);
    puff.addComponent('render', { type: 'sphere' });
    puff.setLocalScale(0.22 + i * 0.08, 0.18 + i * 0.05, 0.22 + i * 0.08);
    puff.setLocalPosition(cx + w * 0.28, 6.3 + i * 0.28, cz - d * 0.15);
    applyMat(puff, softEmissive(0.92, 0.9, 0.88));
    house.addChild(puff);
  }

  // Red / cream striped awning
  const awning = new Entity('RestAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.95, 0.1, 1.4);
  awning.setLocalPosition(cx, 2.55, -1.55);
  applyMat(awning, softEmissive(0.85, 0.3, 0.22));
  house.addChild(awning);
  for (let i = 0; i < 7; i++) {
    const s = new Entity(`Stripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.12, 0.11, 1.35);
    s.setLocalPosition(cx - w * 0.4 + i * (w * 0.13), 2.56, -1.55);
    applyMat(s, softEmissive(i % 2 === 0 ? 0.92 : 0.95, i % 2 === 0 ? 0.28 : 0.88, i % 2 === 0 ? 0.2 : 0.78));
    house.addChild(s);
  }

  // Hanging lanterns under amber glass
  for (let i = 0; i < 5; i++) {
    const chain = hangChain(house, cx - 1.5 + i * 0.75, 4.65, cz - d * 0.06, 0.5 + (i % 2) * 0.12, 'metal');
    chain.addChild(makeDiningLantern(i));
  }

  // Front plate ledge
  const ledge = new Entity('PlateLedge');
  ledge.addComponent('render', { type: 'box' });
  ledge.setLocalScale(w * 0.8, 0.1, 0.5);
  ledge.setLocalPosition(cx, 1.15, -1.85);
  applyMat(ledge, softEmissive(0.5, 0.32, 0.2));
  house.addChild(ledge);
  for (let i = 0; i < 4; i++) {
    const plate = makeDinnerPlate(i);
    plate.setLocalPosition(cx - 1.35 + i * 0.9, 1.28, -1.85);
    house.addChild(plate);
  }

  makeDiningLanternShed(house, cx + w * 0.72, 0, cz + 0.4, 1.05);
}

/** Mint café with hanging cups + coffee glass shed. */
function paintCafeCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  const w = widthCells * CELL;
  const d = depthCells * CELL;
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.4, 0.28, 0.18] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.55, 0.72, 0.62] as const;
    return [0.9, 0.94, 0.9] as const;
  });

  const mint = glassMat(0.45, 0.85, 0.7, 0.4);
  const mintDeep = glassMat(0.28, 0.65, 0.55, 0.48);
  const wood = softEmissive(0.42, 0.3, 0.2);
  for (const side of [-1, 1] as const) {
    const pane = new Entity(`CafeGlassRoof_${side}`);
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(w * 0.74, 0.07, d * 1.04);
    pane.setLocalPosition(cx + side * w * 0.29, 4.3, cz);
    pane.setLocalEulerAngles(0, 0, side * -42);
    applyMat(pane, side < 0 ? mint : mintDeep);
    house.addChild(pane);
  }
  for (const end of [-1, 1] as const) {
    const gable = new Entity(`CafeGable_${end}`);
    gable.addComponent('render', { type: 'box' });
    gable.setLocalScale(w * 0.98, 2.1, 0.06);
    gable.setLocalPosition(cx, 3.95, cz + end * (d * 0.52));
    applyMat(gable, mint);
    house.addChild(gable);
  }
  const ridge = new Entity('CafeRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.14, 0.12, d * 1.02);
  ridge.setLocalPosition(cx, 5.35, cz);
  applyMat(ridge, wood);
  house.addChild(ridge);

  const awning = new Entity('CafeAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.92, 0.1, 1.25);
  awning.setLocalPosition(cx, 2.5, -1.45);
  applyMat(awning, softEmissive(0.7, 0.85, 0.75));
  house.addChild(awning);
  for (let i = 0; i < 5; i++) {
    const s = new Entity(`CafeStripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.14, 0.11, 1.2);
    s.setLocalPosition(cx - w * 0.35 + i * (w * 0.16), 2.51, -1.45);
    applyMat(s, softEmissive(i % 2 === 0 ? 0.55 : 0.92, i % 2 === 0 ? 0.72 : 0.95, i % 2 === 0 ? 0.62 : 0.9));
    house.addChild(s);
  }

  for (let i = 0; i < 5; i++) {
    const chain = hangChain(house, cx - 1.3 + i * 0.7, 4.55, cz - d * 0.05, 0.5 + (i % 2) * 0.1, 'pastel');
    chain.addChild(makeCoffeeCup(i));
  }

  const ledge = new Entity('CupLedge');
  ledge.addComponent('render', { type: 'box' });
  ledge.setLocalScale(w * 0.75, 0.1, 0.45);
  ledge.setLocalPosition(cx, 1.15, -1.75);
  applyMat(ledge, softEmissive(0.85, 0.9, 0.84));
  house.addChild(ledge);
  for (let i = 0; i < 4; i++) {
    const cup = makeCoffeeCup(10 + i);
    cup.setLocalPosition(cx - 1.1 + i * 0.75, 1.35, -1.75);
    cup.setLocalScale(1.1, 1.1, 1.1);
    house.addChild(cup);
  }

  makeCoffeeGlassShed(house, cx + w * 0.7, 0, cz + 0.35, 1.05);
}

/** Bright primary toy shop + block shed. */
function paintToyShopCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  const w = widthCells * CELL;
  const d = depthCells * CELL;
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.85, 0.35, 0.25] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.35, 0.55, 0.9] as const;
    return [0.98, 0.92, 0.75] as const;
  });

  // Rainbow A-frame panels
  const leftCol = softEmissive(0.95, 0.45, 0.3);
  const rightCol = softEmissive(0.4, 0.6, 0.95);
  for (const side of [-1, 1] as const) {
    const pane = new Entity(`ToyRoof_${side}`);
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(w * 0.72, 0.1, d * 1.04);
    pane.setLocalPosition(cx + side * w * 0.28, 4.25, cz);
    pane.setLocalEulerAngles(0, 0, side * -42);
    applyMat(pane, side < 0 ? leftCol : rightCol);
    house.addChild(pane);
  }
  // Yellow ridge blocks
  for (let i = 0; i < 5; i++) {
    const block = new Entity(`RidgeBlock_${i}`);
    block.addComponent('render', { type: 'box' });
    block.setLocalScale(0.35, 0.28, 0.35);
    block.setLocalPosition(cx, 5.45, cz - d * 0.35 + i * (d * 0.18));
    applyMat(block, softEmissive(0.98, 0.82, 0.25));
    house.addChild(block);
  }

  const awning = new Entity('ToyAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.92, 0.1, 1.25);
  awning.setLocalPosition(cx, 2.5, -1.45);
  applyMat(awning, softEmissive(0.95, 0.7, 0.25));
  house.addChild(awning);
  for (let i = 0; i < 6; i++) {
    const cols: Array<[number, number, number]> = [
      [0.95, 0.35, 0.35],
      [0.35, 0.55, 0.95],
      [0.95, 0.85, 0.25],
      [0.45, 0.85, 0.45],
      [0.85, 0.5, 0.9],
      [0.95, 0.6, 0.3],
    ];
    const s = new Entity(`ToyStripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.13, 0.11, 1.2);
    s.setLocalPosition(cx - w * 0.38 + i * (w * 0.14), 2.51, -1.45);
    applyMat(s, softEmissive(...cols[i]!));
    house.addChild(s);
  }

  const toys: Array<[number, number, number]> = [
    [0.95, 0.35, 0.35],
    [0.35, 0.55, 0.95],
    [0.95, 0.85, 0.25],
    [0.45, 0.85, 0.45],
    [0.85, 0.5, 0.9],
  ];
  for (let i = 0; i < toys.length; i++) {
    const chain = hangChain(house, cx - 1.4 + i * 0.7, 4.55, cz, 0.48 + (i % 2) * 0.12, 'pastel');
    chain.addChild(makeHangingToy(i, toys[i]!));
  }

  const ledge = new Entity('ToyLedge');
  ledge.addComponent('render', { type: 'box' });
  ledge.setLocalScale(w * 0.75, 0.12, 0.5);
  ledge.setLocalPosition(cx, 1.15, -1.8);
  applyMat(ledge, softEmissive(0.95, 0.88, 0.7));
  house.addChild(ledge);
  for (let i = 0; i < 4; i++) {
    const toy = makeHangingToy(20 + i, toys[i % toys.length]!);
    toy.setLocalPosition(cx - 1.2 + i * 0.8, 1.4, -1.8);
    toy.setLocalScale(1.15, 1.15, 1.15);
    house.addChild(toy);
  }

  makeToyBlockShed(house, cx + w * 0.7, 0, cz + 0.3, 1.1);
}

/** Green market general store + market stall shed. */
function paintGeneralCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  const w = widthCells * CELL;
  const d = depthCells * CELL;
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.35, 0.24, 0.14] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.45, 0.58, 0.4] as const;
    return [0.86, 0.8, 0.68] as const;
  });

  const leaf = glassMat(0.35, 0.7, 0.4, 0.45);
  const leafDeep = glassMat(0.22, 0.5, 0.28, 0.52);
  const wood = softEmissive(0.42, 0.3, 0.18);
  for (const side of [-1, 1] as const) {
    const pane = new Entity(`GenGlassRoof_${side}`);
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(w * 0.74, 0.08, d * 1.04);
    pane.setLocalPosition(cx + side * w * 0.29, 4.25, cz);
    pane.setLocalEulerAngles(0, 0, side * -40);
    applyMat(pane, side < 0 ? leaf : leafDeep);
    house.addChild(pane);
  }
  for (const end of [-1, 1] as const) {
    const gable = new Entity(`GenGable_${end}`);
    gable.addComponent('render', { type: 'box' });
    gable.setLocalScale(w * 0.98, 2.0, 0.06);
    gable.setLocalPosition(cx, 3.9, cz + end * (d * 0.52));
    applyMat(gable, leaf);
    house.addChild(gable);
  }
  const ridge = new Entity('GenRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.16, 0.14, d * 1.02);
  ridge.setLocalPosition(cx, 5.3, cz);
  applyMat(ridge, wood);
  house.addChild(ridge);

  const awning = new Entity('GenAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.95, 0.1, 1.35);
  awning.setLocalPosition(cx, 2.5, -1.5);
  applyMat(awning, softEmissive(0.35, 0.55, 0.38));
  house.addChild(awning);
  for (let i = 0; i < 6; i++) {
    const s = new Entity(`GenStripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.13, 0.11, 1.3);
    s.setLocalPosition(cx - w * 0.38 + i * (w * 0.15), 2.51, -1.5);
    applyMat(s, softEmissive(i % 2 === 0 ? 0.38 : 0.9, i % 2 === 0 ? 0.58 : 0.88, i % 2 === 0 ? 0.4 : 0.72));
    house.addChild(s);
  }

  // Hanging produce bags
  for (let i = 0; i < 4; i++) {
    const chain = hangChain(house, cx - 1.2 + i * 0.8, 4.5, cz - d * 0.04, 0.45, 'vine');
    chain.addChild(makeProduceSack(i));
  }

  // Front crate ledge with goods
  const ledge = new Entity('CrateLedge');
  ledge.addComponent('render', { type: 'box' });
  ledge.setLocalScale(w * 0.75, 0.35, 0.55);
  ledge.setLocalPosition(cx, 0.35, -1.75);
  applyMat(ledge, softEmissive(0.5, 0.35, 0.2));
  house.addChild(ledge);
  for (let i = 0; i < 4; i++) {
    const crate = makeMarketCrate(i);
    crate.setLocalPosition(cx - 1.3 + i * 0.85, 0.65, -1.75);
    house.addChild(crate);
  }

  makeMarketStallShed(house, cx + w * 0.72, 0, cz + 0.35, 1.1);
}

/** Sage walls + BLUE glass A-frame shed roof with flower designs (like bakery red shed). */
function paintFloristCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  const w = widthCells * CELL;
  const d = depthCells * CELL;

  // Replace opaque tile roof with blue glass A-frame shed
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.72, 0.42, 0.55] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.55, 0.7, 0.9] as const;
    return [0.93, 0.96, 0.9] as const;
  });

  const blueGlass = glassMat(0.28, 0.52, 0.98, 0.5);
  const blueGlassDeep = glassMat(0.15, 0.35, 0.88, 0.58);
  const woodFrame = softEmissive(0.38, 0.45, 0.58);
  const trimBlue = softEmissive(0.55, 0.78, 0.98);

  // Steep BLUE-glass A-frame roof panes
  for (const side of [-1, 1] as const) {
    const pane = new Entity(`BlueGlassRoof_${side}`);
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(w * 0.78, 0.07, d * 1.05);
    pane.setLocalPosition(cx + side * w * 0.3, 4.4, cz);
    pane.setLocalEulerAngles(0, 0, side * -44);
    applyMat(pane, side < 0 ? blueGlass : blueGlassDeep);
    house.addChild(pane);
  }

  // Back gable only — front gable blocked the door/sign view
  const gable = new Entity('BlueGlassGable_back');
  gable.addComponent('render', { type: 'box' });
  gable.setLocalScale(w * 1.02, 2.4, 0.06);
  gable.setLocalPosition(cx, 4.0, cz + d * 0.52);
  applyMat(gable, blueGlass);
  house.addChild(gable);

  const ridge = new Entity('BlueGlassRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.16, 0.16, d * 1.05);
  ridge.setLocalPosition(cx, 5.45, cz);
  applyMat(ridge, woodFrame);
  house.addChild(ridge);

  for (let i = 0; i < 5; i++) {
    const z = cz - d * 0.42 + (i / 4) * d * 0.84;
    for (const side of [-1, 1] as const) {
      const rafter = new Entity(`BlueRafter_${i}_${side}`);
      rafter.addComponent('render', { type: 'box' });
      rafter.setLocalScale(w * 0.58, 0.09, 0.09);
      rafter.setLocalPosition(cx + side * w * 0.14, 4.25, z);
      rafter.setLocalEulerAngles(0, 0, side * -44);
      applyMat(rafter, woodFrame);
      house.addChild(rafter);
    }
  }

  for (const side of [-1, 1] as const) {
    const eave = new Entity(`BlueEave_${side}`);
    eave.addComponent('render', { type: 'box' });
    eave.setLocalScale(0.14, 0.12, d * 1.02);
    eave.setLocalPosition(cx + side * w * 0.55, 3.1, cz);
    applyMat(eave, trimBlue);
    house.addChild(eave);
  }

  // Flower designs on the blue glass roof (readable, not packed)
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bloom = makeBloom(200 + i);
    bloom.setLocalPosition(
      cx + side * (w * 0.22 + (i % 3) * 0.28),
      4.35 + (i % 3) * 0.22,
      cz - d * 0.3 + Math.floor(i / 2) * (d * 0.2),
    );
    bloom.setLocalScale(1.5, 1.5, 1.5);
    house.addChild(bloom);
  }
  for (const ox of [-w * 0.22, w * 0.22]) {
    const med = makeBloom(220 + Math.abs(ox * 5));
    med.setLocalPosition(cx + ox, 4.15, cz - d * 0.52 - 0.1);
    med.setLocalScale(2.0, 2.0, 2.0);
    house.addChild(med);
  }

  // Soft blue/cream awning — keep entrance clear (no flower boxes by the door)
  const awning = new Entity('FloristAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.95, 0.12, 1.4);
  awning.setLocalPosition(cx, 2.55, -1.5);
  applyMat(awning, softEmissive(0.45, 0.7, 0.95));
  house.addChild(awning);
  for (let i = 0; i < 5; i++) {
    const s = new Entity(`BlueStripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.15, 0.13, 1.35);
    s.setLocalPosition(cx - w * 0.35 + i * (w * 0.175), 2.56, -1.5);
    const soft = i % 2 === 0;
    applyMat(s, softEmissive(soft ? 0.95 : 0.4, soft ? 0.75 : 0.65, soft ? 0.85 : 0.95));
    house.addChild(s);
  }

  // Clean open terrace / path to the door (no flowers on the entrance)
  dressFloristTerrace(house, cx, w);

  // Blue flower shed off to the SIDE — not blocking the door
  try {
    makeGlassBloomShed(house, cx + w * 0.72, 0, cz + d * 0.15, 1.15);
  } catch (err) {
    console.warn('[florist] blue shed skipped', err);
  }
}

/** Clean front terrace — open path to the door, flowers only at far corners. */
function dressFloristTerrace(house: Entity, cx: number, w: number) {
  const terrace = new Entity('FloristTerrace');
  terrace.setLocalPosition(cx, 0, -3.0);
  house.addChild(terrace);

  const deck = new Entity('TerraceDeck');
  deck.addComponent('render', { type: 'box' });
  deck.setLocalScale(w * 1.1, 0.1, 2.4);
  deck.setLocalPosition(0, 0.05, 0);
  applyMat(deck, softEmissive(0.78, 0.86, 0.95));
  terrace.addChild(deck);

  // Corner accents only — leave the middle entrance clear
  for (const [x, kind] of [
    [-w * 0.42, 0],
    [w * 0.42, 2],
  ] as Array<[number, number]>) {
    const giant = makeGiantFlower(kind);
    giant.setLocalPosition(x, 0.12, 0.35);
    giant.setLocalScale(0.75, 0.75, 0.75);
    terrace.addChild(giant);
  }
}

/** Giant terrace flower — clearly readable from the street. */
function makeGiantFlower(kind: number) {
  const root = new Entity(`GiantFlower_${kind}`);
  const palettes: Array<[number, number, number]> = [
    [0.98, 0.45, 0.62],
    [0.98, 0.82, 0.35],
    [0.75, 0.5, 0.95],
  ];
  const col = palettes[kind % palettes.length]!;
  const stem = new Entity('Stem');
  stem.addComponent('render', { type: 'cylinder' });
  stem.setLocalScale(0.18, 0.85, 0.18);
  stem.setLocalPosition(0, 0.85, 0);
  applyMat(stem, softEmissive(0.28, 0.55, 0.28));
  root.addChild(stem);

  const leafL = new Entity('LeafL');
  leafL.addComponent('render', { type: 'sphere' });
  leafL.setLocalScale(0.55, 0.12, 0.35);
  leafL.setLocalPosition(-0.35, 0.7, 0.05);
  leafL.setLocalEulerAngles(0, 0, 25);
  applyMat(leafL, softEmissive(0.35, 0.7, 0.35));
  root.addChild(leafL);
  const leafR = new Entity('LeafR');
  leafR.addComponent('render', { type: 'sphere' });
  leafR.setLocalScale(0.5, 0.12, 0.32);
  leafR.setLocalPosition(0.32, 0.95, -0.05);
  leafR.setLocalEulerAngles(0, 0, -30);
  applyMat(leafR, softEmissive(0.4, 0.75, 0.38));
  root.addChild(leafR);

  const petalCount = kind === 1 ? 10 : 8;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const petal = new Entity(`Petal_${i}`);
    petal.addComponent('render', { type: 'sphere' });
    const len = kind === 0 ? 0.95 : kind === 1 ? 0.75 : 1.05;
    petal.setLocalScale(len * 0.55, 0.22, len);
    petal.setLocalPosition(Math.cos(a) * 0.55, 1.85, Math.sin(a) * 0.55);
    petal.setLocalEulerAngles(55, (a * 180) / Math.PI, 0);
    applyMat(petal, softEmissive(...col));
    root.addChild(petal);
  }

  const center = new Entity('Center');
  center.addComponent('render', { type: 'sphere' });
  center.setLocalScale(0.55, 0.45, 0.55);
  center.setLocalPosition(0, 1.85, 0);
  applyMat(center, softEmissive(0.98, 0.88, 0.35));
  root.addChild(center);

  // Inner ring of small petals for “designed” look
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const tip = new Entity(`Tip_${i}`);
    tip.addComponent('render', { type: 'sphere' });
    tip.setLocalScale(0.22, 0.12, 0.28);
    tip.setLocalPosition(Math.cos(a) * 0.28, 2.05, Math.sin(a) * 0.28);
    applyMat(tip, softEmissive(col[0] * 0.9, col[1] * 0.85, col[2] * 0.9));
    root.addChild(tip);
  }
  return root;
}

/**
 * Florist shop floor — wooden bookshelf stacks (like bookshop), small blooms,
 * everything kept back from the entrance aisle.
 */
export function dressFloristInterior(house: Entity, widthCells: number, depthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const innerZ = (depthCells - 1) * CELL;
  const maxX = (widthCells - 1) * CELL;
  // Keep first ~3.5 units from the door clear
  const roomStart = 3.6;

  try {
    const runner = new Entity('FloristRunner');
    runner.addComponent('render', { type: 'box' });
    runner.setLocalScale(2.0, 0.04, Math.max(innerZ - roomStart - 0.5, 4));
    runner.setLocalPosition(midX, 0.04, (roomStart + innerZ) * 0.5);
    applyMat(runner, softEmissive(0.92, 0.78, 0.84));
    house.addChild(runner);

    const leftCase = makeWoodBookcase('BouqCase', 1.35, 2.35, 0.55);
    leftCase.setLocalPosition(0.85, 0, roomStart + 0.4);
    house.addChild(leftCase);
    fillBookcaseBouquets(leftCase, 0);

    const basketCase = makeWoodBookcase('BasketCase', 1.2, 2.2, 0.55);
    basketCase.setLocalPosition(0.85, 0, roomStart + 2.6);
    house.addChild(basketCase);
    fillBookcaseBaskets(basketCase, 10);

    const backCase = makeWoodBookcase('BloomCase', 3.4, 2.2, 0.5);
    backCase.setLocalPosition(midX, 0, innerZ - 0.7);
    house.addChild(backCase);
    fillBookcaseFlowerKinds(backCase, 20);

    const plantCase = makeWoodBookcase('PlantCase', 1.35, 2.35, 0.55);
    plantCase.setLocalPosition(maxX - 0.85, 0, roomStart + 0.4);
    house.addChild(plantCase);
    fillBookcasePlants(plantCase, 30);

    const giftCase = makeWoodBookcase('GiftCase', 1.2, 2.2, 0.55);
    giftCase.setLocalPosition(maxX - 0.85, 0, roomStart + 2.6);
    house.addChild(giftCase);
    fillBookcaseBouquets(giftCase, 40, true);

    const counter = new Entity('GiftCounter');
    counter.addComponent('render', { type: 'box' });
    counter.setLocalScale(3.0, 0.85, 0.95);
    counter.setLocalPosition(midX, 0.42, roomStart + 1.6);
    applyMat(counter, softEmissive(0.55, 0.38, 0.28));
    house.addChild(counter);
    const cloth = new Entity('CounterCloth');
    cloth.addComponent('render', { type: 'box' });
    cloth.setLocalScale(2.95, 0.05, 0.9);
    cloth.setLocalPosition(midX, 0.88, roomStart + 1.6);
    applyMat(cloth, softEmissive(0.95, 0.9, 0.94));
    house.addChild(cloth);

    for (let i = 0; i < 5; i++) {
      const gift = makeBouquetWrap(100 + i, true);
      gift.setLocalScale(0.7, 0.7, 0.7);
      gift.setLocalPosition(midX - 1.0 + i * 0.5, 0.95, roomStart + 1.55);
      house.addChild(gift);
    }

    const wrap = new Entity('WrapTable');
    wrap.addComponent('render', { type: 'cylinder' });
    wrap.setLocalScale(0.9, 0.7, 0.9);
    wrap.setLocalPosition(midX + 2.8, 0.35, roomStart + 3.4);
    applyMat(wrap, softEmissive(0.62, 0.48, 0.32));
    house.addChild(wrap);
    for (let i = 0; i < 2; i++) {
      const gift = makeBouquetWrap(200 + i, true);
      gift.setLocalScale(0.65, 0.65, 0.65);
      gift.setLocalPosition(midX + 2.65 + i * 0.28, 0.85, roomStart + 3.4);
      house.addChild(gift);
    }

    const bench = new Entity('BrowseBench');
    bench.addComponent('render', { type: 'box' });
    bench.setLocalScale(2.0, 0.35, 0.5);
    bench.setLocalPosition(midX, 0.2, Math.min(innerZ - 2.0, roomStart + 5.5));
    applyMat(bench, softEmissive(0.5, 0.35, 0.25));
    house.addChild(bench);
  } catch (err) {
    console.warn('[florist] interior dress failed', err);
  }
}

/** Tall wooden bookcase frame — same language as bookshop shelves. */
function makeWoodBookcase(name: string, width: number, height: number, depth: number) {
  const root = new Entity(name);
  const wood = softEmissive(0.52, 0.36, 0.22);
  const woodDark = softEmissive(0.4, 0.26, 0.15);

  const back = new Entity('Back');
  back.addComponent('render', { type: 'box' });
  back.setLocalScale(width, height, 0.08);
  back.setLocalPosition(0, height * 0.5, depth * 0.5 - 0.04);
  applyMat(back, woodDark);
  root.addChild(back);

  for (const side of [-1, 1] as const) {
    const sideP = new Entity(`Side_${side}`);
    sideP.addComponent('render', { type: 'box' });
    sideP.setLocalScale(0.08, height, depth);
    sideP.setLocalPosition(side * (width * 0.5 - 0.04), height * 0.5, 0);
    applyMat(sideP, wood);
    root.addChild(sideP);
  }

  const top = new Entity('Top');
  top.addComponent('render', { type: 'box' });
  top.setLocalScale(width + 0.06, 0.08, depth + 0.04);
  top.setLocalPosition(0, height, 0);
  applyMat(top, wood);
  root.addChild(top);

  const tiers = 4;
  for (let t = 0; t < tiers; t++) {
    const shelf = new Entity(`Shelf_${t}`);
    shelf.addComponent('render', { type: 'box' });
    shelf.setLocalScale(width - 0.12, 0.06, depth - 0.06);
    shelf.setLocalPosition(0, 0.2 + t * ((height - 0.35) / (tiers - 1)), 0);
    applyMat(shelf, wood);
    root.addChild(shelf);
  }

  return root;
}

function shelfY(tier: number, height = 2.35) {
  return 0.28 + tier * ((height - 0.35) / 3);
}

function fillBookcaseBouquets(bookcase: Entity, seed: number, withBow = false) {
  for (let tier = 0; tier < 4; tier++) {
    for (let i = 0; i < 3; i++) {
      const b = makeBouquetWrap(seed + tier * 3 + i, withBow && tier === 0);
      b.setLocalScale(0.55, 0.55, 0.55);
      b.setLocalPosition((i - 1) * 0.32, shelfY(tier), -0.05);
      bookcase.addChild(b);
    }
  }
}

function fillBookcaseBaskets(bookcase: Entity, seed: number) {
  for (let tier = 0; tier < 4; tier++) {
    for (let i = 0; i < 2; i++) {
      const basket = makeEmptyBasket(seed + tier * 2 + i);
      basket.setLocalScale(0.7, 0.7, 0.7);
      basket.setLocalPosition((i - 0.5) * 0.4, shelfY(tier, 2.2) - 0.05, -0.02);
      bookcase.addChild(basket);
      const bloom = makeBloom(seed + 50 + tier * 2 + i);
      bloom.setLocalScale(0.45, 0.45, 0.45);
      bloom.setLocalPosition((i - 0.5) * 0.4, shelfY(tier, 2.2) + 0.12, -0.02);
      bookcase.addChild(bloom);
    }
  }
}

function fillBookcaseFlowerKinds(bookcase: Entity, seed: number) {
  for (let tier = 0; tier < 4; tier++) {
    for (let i = 0; i < 5; i++) {
      const stack = makeFlowerKindStack((tier + i) % 5, seed + tier * 5 + i);
      stack.setLocalScale(0.55, 0.55, 0.55);
      stack.setLocalPosition((i - 2) * 0.55, shelfY(tier, 2.2) - 0.15, -0.02);
      bookcase.addChild(stack);
    }
  }
}

function fillBookcasePlants(bookcase: Entity, seed: number) {
  for (let tier = 0; tier < 4; tier++) {
    for (let i = 0; i < 3; i++) {
      const plant = makePottedPlantStack(seed + tier * 3 + i);
      plant.setLocalScale(0.55, 0.55, 0.55);
      plant.setLocalPosition((i - 1) * 0.35, shelfY(tier) - 0.08, -0.02);
      bookcase.addChild(plant);
    }
  }
}

/**
 * Library interior — wall shelves packed with books, clear center aisle,
 * labeled sections (Fiction / Kids / History / Poetry / Mystery).
 */
export function dressBookshopInterior(house: Entity, widthCells: number, depthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const innerZ = (depthCells - 1) * CELL;
  const maxX = (widthCells - 1) * CELL;

  try {
    // Carpet aisle down the middle
    const runner = new Entity('LibraryRunner');
    runner.addComponent('render', { type: 'box' });
    runner.setLocalScale(2.2, 0.04, Math.max(innerZ - 1.2, 5));
    runner.setLocalPosition(midX, 0.04, innerZ * 0.5);
    applyMat(runner, softEmissive(0.55, 0.28, 0.22));
    house.addChild(runner);

    // LEFT wall — FICTION + KIDS (rotated to face into the room)
    placeLibrarySection(house, 'FICTION', 0.55, 2.8, 2.6, 2.55, 0, 90);
    placeLibrarySection(house, 'KIDS', 0.55, 5.8, 2.4, 2.4, 12, 90);

    // RIGHT wall — POETRY + MYSTERY
    placeLibrarySection(house, 'POETRY', maxX - 0.55, 2.8, 2.6, 2.55, 24, -90);
    placeLibrarySection(house, 'MYSTERY', maxX - 0.55, 5.8, 2.4, 2.4, 36, -90);

    // BACK wall — HISTORY (wide, faces entrance)
    placeLibrarySection(house, 'HISTORY', midX, innerZ - 0.55, 4.2, 2.5, 48, 0);

    // Extra freestanding short stacks along back corners (not center)
    placeLibrarySection(house, 'CLASSICS', 2.2, innerZ - 2.0, 1.6, 2.2, 60, 0);
    placeLibrarySection(house, 'MAPS', maxX - 2.2, innerZ - 2.0, 1.6, 2.2, 72, 0);

    // Two reading tables off the aisle (not blocking door)
    for (const [tx, tz] of [
      [midX - 1.6, 3.8],
      [midX + 1.6, 5.5],
    ] as Array<[number, number]>) {
      const table = new Entity('ReadTable');
      table.addComponent('render', { type: 'box' });
      table.setLocalScale(1.1, 0.7, 0.7);
      table.setLocalPosition(tx, 0.35, tz);
      applyMat(table, softEmissive(0.48, 0.32, 0.2));
      house.addChild(table);
      for (let i = 0; i < 4; i++) {
        const book = makeShelfBook(90 + i, i);
        book.setLocalScale(1.1, 1.1, 1.1);
        book.setLocalPosition(tx - 0.3 + i * 0.2, 0.78, tz);
        book.setLocalEulerAngles(0, -20 + i * 12, 0);
        house.addChild(book);
      }
    }

    // Checkout desk near front (side of aisle, door stays clear)
    const desk = new Entity('Checkout');
    desk.addComponent('render', { type: 'box' });
    desk.setLocalScale(2.2, 0.9, 0.85);
    desk.setLocalPosition(midX + 2.0, 0.45, 1.7);
    applyMat(desk, softEmissive(0.42, 0.28, 0.16));
    house.addChild(desk);
    for (let i = 0; i < 5; i++) {
      const book = makeShelfBook(110 + i, i);
      book.setLocalScale(1.15, 1.15, 1.15);
      book.setLocalPosition(midX + 1.3 + i * 0.28, 1.0, 1.65);
      house.addChild(book);
    }

    // Reading bench at back
    const bench = new Entity('ReadBench');
    bench.addComponent('render', { type: 'box' });
    bench.setLocalScale(2.2, 0.4, 0.55);
    bench.setLocalPosition(midX, 0.22, Math.min(innerZ - 2.6, 7.0));
    applyMat(bench, softEmissive(0.55, 0.3, 0.24));
    house.addChild(bench);
  } catch (err) {
    console.warn('[bookshop] interior dress failed', err);
  }
}

export function dressRestaurantInterior(house: Entity, widthCells: number, depthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const innerZ = (depthCells - 1) * CELL;
  const maxX = (widthCells - 1) * CELL;
  try {
    const runner = new Entity('DinRunner');
    runner.addComponent('render', { type: 'box' });
    runner.setLocalScale(1.8, 0.04, Math.max(innerZ - 1.5, 4));
    runner.setLocalPosition(midX, 0.04, innerZ * 0.5);
    applyMat(runner, softEmissive(0.55, 0.22, 0.18));
    house.addChild(runner);

    // Dining tables with place settings
    for (const [tx, tz] of [
      [midX - 2.0, 3.2],
      [midX + 2.0, 3.4],
      [midX - 2.0, 5.4],
      [midX + 2.0, 5.6],
    ] as Array<[number, number]>) {
      const table = new Entity('DinTable');
      table.addComponent('render', { type: 'box' });
      table.setLocalScale(1.35, 0.7, 0.9);
      table.setLocalPosition(tx, 0.35, tz);
      applyMat(table, softEmissive(0.48, 0.3, 0.18));
      house.addChild(table);
      const cloth = new Entity('Cloth');
      cloth.addComponent('render', { type: 'box' });
      cloth.setLocalScale(1.2, 0.04, 0.75);
      cloth.setLocalPosition(tx, 0.72, tz);
      applyMat(cloth, softEmissive(0.95, 0.9, 0.84));
      house.addChild(cloth);
      for (const ox of [-0.3, 0.3]) {
        const plate = makeDinnerPlate(Math.abs(tx + ox) | 0);
        plate.setLocalPosition(tx + ox, 0.82, tz);
        plate.setLocalScale(0.85, 0.85, 0.85);
        house.addChild(plate);
      }
      // Bench seats
      for (const sz of [-0.7, 0.7]) {
        const seat = new Entity('Seat');
        seat.addComponent('render', { type: 'box' });
        seat.setLocalScale(1.1, 0.4, 0.35);
        seat.setLocalPosition(tx, 0.22, tz + sz);
        applyMat(seat, softEmissive(0.62, 0.32, 0.24));
        house.addChild(seat);
      }
    }

    // Side wall wine / plate shelves
    for (const x of [0.65, maxX - 0.65]) {
      for (let tier = 0; tier < 3; tier++) {
        const shelf = new Entity('WineShelf');
        shelf.addComponent('render', { type: 'box' });
        shelf.setLocalScale(1.3, 0.08, 0.4);
        shelf.setLocalPosition(x, 0.7 + tier * 0.55, 4.5);
        applyMat(shelf, softEmissive(0.42, 0.26, 0.16));
        house.addChild(shelf);
        for (let i = 0; i < 3; i++) {
          const bottle = new Entity('Bottle');
          bottle.addComponent('render', { type: 'cylinder' });
          bottle.setLocalScale(0.1, 0.28, 0.1);
          bottle.setLocalPosition(x - 0.4 + i * 0.4, 0.95 + tier * 0.55, 4.5);
          applyMat(bottle, softEmissive(0.45 + (i % 2) * 0.2, 0.15, 0.2));
          house.addChild(bottle);
        }
      }
    }

    // Back kitchen pass with hanging pans + plates
    const pass = new Entity('KitchenPass');
    pass.addComponent('render', { type: 'box' });
    pass.setLocalScale(Math.min(widthCells * CELL * 0.75, 5.2), 1.15, 0.85);
    pass.setLocalPosition(midX, 0.58, innerZ - 0.75);
    applyMat(pass, softEmissive(0.42, 0.28, 0.18));
    house.addChild(pass);
    for (let i = 0; i < 5; i++) {
      const plate = makeDinnerPlate(30 + i);
      plate.setLocalPosition(midX - 1.5 + i * 0.75, 1.25, innerZ - 0.75);
      house.addChild(plate);
    }
    for (let i = 0; i < 3; i++) {
      const pan = new Entity('Pan');
      pan.addComponent('render', { type: 'cylinder' });
      pan.setLocalScale(0.32, 0.06, 0.32);
      pan.setLocalPosition(midX - 0.8 + i * 0.8, 2.15, innerZ - 0.75);
      applyMat(pan, softEmissive(0.35, 0.35, 0.38));
      house.addChild(pan);
    }
  } catch (err) {
    console.warn('[restaurant] interior failed', err);
  }
}

export function dressCafeInterior(house: Entity, widthCells: number, depthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const innerZ = (depthCells - 1) * CELL;
  const maxX = (widthCells - 1) * CELL;
  try {
    const rug = new Entity('CafeRug');
    rug.addComponent('render', { type: 'box' });
    rug.setLocalScale(2.6, 0.04, Math.max(innerZ - 1.2, 3.5));
    rug.setLocalPosition(midX, 0.04, innerZ * 0.45);
    applyMat(rug, softEmissive(0.7, 0.82, 0.72));
    house.addChild(rug);

    // Long espresso bar
    const bar = new Entity('EspressoBar');
    bar.addComponent('render', { type: 'box' });
    bar.setLocalScale(3.0, 0.95, 0.9);
    bar.setLocalPosition(midX, 0.48, 2.0);
    applyMat(bar, softEmissive(0.45, 0.32, 0.22));
    house.addChild(bar);
    const top = new Entity('BarTop');
    top.addComponent('render', { type: 'box' });
    top.setLocalScale(3.1, 0.08, 1.0);
    top.setLocalPosition(midX, 1.0, 2.0);
    applyMat(top, softEmissive(0.55, 0.4, 0.28));
    house.addChild(top);

    for (let i = 0; i < 5; i++) {
      const mug = makeCoffeeCup(40 + i);
      mug.setLocalPosition(midX - 1.2 + i * 0.6, 1.15, 2.0);
      house.addChild(mug);
    }

    // Machine block
    const machine = new Entity('EspressoMachine');
    machine.addComponent('render', { type: 'box' });
    machine.setLocalScale(0.7, 0.85, 0.55);
    machine.setLocalPosition(midX + 1.0, 1.5, 1.85);
    applyMat(machine, softEmissive(0.25, 0.25, 0.28));
    house.addChild(machine);

    // Cafe tables along sides
    for (const [tx, tz] of [
      [1.3, 3.6],
      [maxX - 1.3, 3.8],
      [1.3, 5.4],
      [maxX - 1.3, 5.5],
    ] as Array<[number, number]>) {
      const table = new Entity('CafeTable');
      table.addComponent('render', { type: 'cylinder' });
      table.setLocalScale(0.7, 0.55, 0.7);
      table.setLocalPosition(tx, 0.4, tz);
      applyMat(table, softEmissive(0.5, 0.36, 0.24));
      house.addChild(table);
      const cup = makeCoffeeCup(50 + Math.floor(Math.abs(tx + tz)));
      cup.setLocalPosition(tx, 0.75, tz);
      cup.setLocalScale(0.9, 0.9, 0.9);
      house.addChild(cup);
    }

    // Pastry display case
    const caseBox = new Entity('PastryCase');
    caseBox.addComponent('render', { type: 'box' });
    caseBox.setLocalScale(1.8, 1.0, 0.7);
    caseBox.setLocalPosition(midX, 0.55, innerZ - 1.2);
    applyMat(caseBox, glassMat(0.85, 0.95, 0.9, 0.35));
    house.addChild(caseBox);
    for (let i = 0; i < 3; i++) {
      const pastry = makeCroissant(60 + i);
      pastry.setLocalPosition(midX - 0.5 + i * 0.5, 0.7, innerZ - 1.2);
      house.addChild(pastry);
    }

    // Soft corner nook sofa
    const nook = new Entity('Nook');
    nook.addComponent('render', { type: 'box' });
    nook.setLocalScale(2.0, 0.5, 1.3);
    nook.setLocalPosition(midX + 1.5, 0.28, innerZ - 2.4);
    applyMat(nook, softEmissive(0.78, 0.88, 0.8));
    house.addChild(nook);
  } catch (err) {
    console.warn('[cafe] interior failed', err);
  }
}

export function dressToyShopInterior(house: Entity, widthCells: number, depthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const innerZ = (depthCells - 1) * CELL;
  const maxX = (widthCells - 1) * CELL;
  const colors: Array<[number, number, number]> = [
    [0.95, 0.4, 0.35],
    [0.4, 0.6, 0.95],
    [0.95, 0.8, 0.25],
    [0.45, 0.85, 0.5],
    [0.85, 0.5, 0.9],
  ];
  try {
    // Rainbow floor mats
    for (let i = 0; i < 3; i++) {
      const mat = new Entity(`PlayTile_${i}`);
      mat.addComponent('render', { type: 'box' });
      mat.setLocalScale(1.4, 0.04, 1.4);
      mat.setLocalPosition(midX - 1.5 + i * 1.5, 0.03, innerZ * 0.5);
      applyMat(mat, softEmissive(...colors[i]!));
      house.addChild(mat);
    }

    // Wall toy shelves both sides + back
    for (const [x, z, yaw] of [
      [0.7, 3.0, 90],
      [0.7, 5.0, 90],
      [maxX - 0.7, 3.0, -90],
      [maxX - 0.7, 5.0, -90],
      [midX, innerZ - 0.6, 0],
    ] as Array<[number, number, number]>) {
      for (let tier = 0; tier < 3; tier++) {
        const shelf = new Entity('ToyShelf');
        shelf.addComponent('render', { type: 'box' });
        shelf.setLocalScale(yaw === 0 ? 2.4 : 1.5, 0.08, 0.45);
        shelf.setLocalPosition(x, 0.55 + tier * 0.55, z);
        applyMat(shelf, softEmissive(0.55, 0.38, 0.22));
        house.addChild(shelf);
        const count = yaw === 0 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const toy = makeHangingToy(80 + tier * 5 + i, colors[(tier + i) % colors.length]!);
          const spread = yaw === 0 ? 1.8 : 0.9;
          toy.setLocalPosition(x - spread / 2 + (i / Math.max(count - 1, 1)) * spread, 0.78 + tier * 0.55, z);
          toy.setLocalScale(0.95, 0.95, 0.95);
          house.addChild(toy);
        }
      }
    }

    // Giant block tower in the middle (not blocking door)
    for (let tier = 0; tier < 4; tier++) {
      const block = new Entity(`Tower_${tier}`);
      block.addComponent('render', { type: 'box' });
      const s = 0.55 - tier * 0.06;
      block.setLocalScale(s, 0.35, s);
      block.setLocalPosition(midX, 0.25 + tier * 0.38, 4.2);
      applyMat(block, softEmissive(...colors[tier % colors.length]!));
      house.addChild(block);
    }

    // Checkout counter with hanging balloons above
    const counter = new Entity('ToyCounter');
    counter.addComponent('render', { type: 'box' });
    counter.setLocalScale(2.2, 0.9, 0.8);
    counter.setLocalPosition(midX, 0.45, 1.9);
    applyMat(counter, softEmissive(0.95, 0.7, 0.3));
    house.addChild(counter);
  } catch (err) {
    console.warn('[toystore] interior failed', err);
  }
}

export function dressGeneralInterior(house: Entity, widthCells: number, depthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const innerZ = (depthCells - 1) * CELL;
  const maxX = (widthCells - 1) * CELL;
  try {
    const aisle = new Entity('AisleRunner');
    aisle.addComponent('render', { type: 'box' });
    aisle.setLocalScale(1.5, 0.04, Math.max(innerZ - 1.4, 3.5));
    aisle.setLocalPosition(midX, 0.04, innerZ * 0.5);
    applyMat(aisle, softEmissive(0.4, 0.5, 0.35));
    house.addChild(aisle);

    // Dense shelf bays left / right / back
    const bays: Array<[number, number]> = [
      [0.85, 2.6],
      [0.85, 4.2],
      [0.85, 5.8],
      [maxX - 0.85, 2.6],
      [maxX - 0.85, 4.2],
      [maxX - 0.85, 5.8],
      [midX - 1.8, innerZ - 0.7],
      [midX + 1.8, innerZ - 0.7],
    ];
    for (let b = 0; b < bays.length; b++) {
      const [x, z] = bays[b]!;
      for (let tier = 0; tier < 4; tier++) {
        const shelf = new Entity('GenShelf');
        shelf.addComponent('render', { type: 'box' });
        shelf.setLocalScale(1.35, 0.08, 0.5);
        shelf.setLocalPosition(x, 0.45 + tier * 0.48, z);
        applyMat(shelf, softEmissive(0.48, 0.34, 0.2));
        house.addChild(shelf);
        const goods = makeMarketCrate(b * 4 + tier);
        goods.setLocalPosition(x, 0.7 + tier * 0.48, z);
        goods.setLocalScale(0.85, 0.85, 0.85);
        house.addChild(goods);
      }
    }

    // Front counter with sacks
    const counter = new Entity('StoreCounter');
    counter.addComponent('render', { type: 'box' });
    counter.setLocalScale(2.6, 0.95, 0.85);
    counter.setLocalPosition(midX, 0.48, 2.0);
    applyMat(counter, softEmissive(0.45, 0.32, 0.2));
    house.addChild(counter);
    for (let i = 0; i < 3; i++) {
      const sack = makeProduceSack(i);
      sack.setLocalPosition(midX - 0.7 + i * 0.7, 1.15, 2.0);
      house.addChild(sack);
    }

    // Floor crate stacks near door sides
    for (const x of [1.2, maxX - 1.2]) {
      for (let i = 0; i < 2; i++) {
        const crate = makeMarketCrate(90 + i);
        crate.setLocalPosition(x, 0.35 + i * 0.4, 3.2);
        house.addChild(crate);
      }
    }
  } catch (err) {
    console.warn('[general] interior failed', err);
  }
}

function placeLibrarySection(
  house: Entity,
  label: string,
  x: number,
  z: number,
  width: number,
  height: number,
  seed: number,
  yawDeg: number,
) {
  const root = new Entity(`LibSection_${label}`);
  root.setLocalPosition(x, 0, z);
  root.setLocalEulerAngles(0, yawDeg, 0);
  house.addChild(root);

  const caseEnt = makeWoodBookcase(`Lib_${label}`, width, height, 0.55);
  root.addChild(caseEnt);
  fillBookcaseBooks(caseEnt, seed, Math.max(8, Math.floor(width * 3.2)));

  // Big readable section label board facing into the room
  const sign = new Entity(`Sign_${label}`);
  sign.addComponent('render', { type: 'box' });
  sign.setLocalScale(Math.min(width * 0.75, 2.0), 0.38, 0.08);
  sign.setLocalPosition(0, height + 0.28, -0.2);
  applyMat(sign, softEmissive(0.32, 0.2, 0.12));
  root.addChild(sign);

  const face = new Entity('SignFace');
  face.addComponent('render', { type: 'box' });
  face.setLocalScale(Math.min(width * 0.7, 1.85), 0.3, 0.05);
  face.setLocalPosition(0, height + 0.28, -0.26);
  const faceCols: Record<string, [number, number, number]> = {
    FICTION: [0.92, 0.55, 0.5],
    KIDS: [0.95, 0.82, 0.4],
    HISTORY: [0.7, 0.78, 0.5],
    POETRY: [0.75, 0.6, 0.9],
    MYSTERY: [0.45, 0.5, 0.7],
    CLASSICS: [0.85, 0.7, 0.45],
    MAPS: [0.55, 0.75, 0.7],
  };
  applyMat(face, softEmissive(...(faceCols[label] ?? [0.9, 0.85, 0.7])));
  root.addChild(face);

  // Letter blocks spelling a short tag so the section is obvious
  const short = label.length <= 6 ? label : label.slice(0, 4);
  const letterW = 0.16;
  const startX = -((short.length - 1) * letterW) * 0.5;
  for (let i = 0; i < short.length; i++) {
    const ch = new Entity(`Ch_${i}`);
    ch.addComponent('render', { type: 'box' });
    ch.setLocalScale(0.12, 0.18, 0.04);
    ch.setLocalPosition(startX + i * letterW, height + 0.28, -0.3);
    applyMat(ch, softEmissive(0.15, 0.1, 0.08));
    root.addChild(ch);
  }
}

function fillBookcaseBooks(bookcase: Entity, seed: number, perShelf: number) {
  for (let tier = 0; tier < 4; tier++) {
    for (let i = 0; i < perShelf; i++) {
      const book = makeShelfBook(seed + tier * 20 + i, i + tier);
      const spread = (perShelf - 1) * 0.14;
      book.setLocalScale(1.15, 1.2, 1.15);
      book.setLocalPosition(-spread * 0.5 + i * 0.14, shelfY(tier) + 0.08, -0.08);
      // Slight height jitter so the shelf looks packed
      book.setLocalEulerAngles(0, (i % 3) - 1, 0);
      bookcase.addChild(book);
    }
  }
}

function makeShelfBook(seed: number, variant: number) {
  const root = new Entity(`LibBook_${seed}`);
  const covers: Array<[number, number, number]> = [
    [0.72, 0.22, 0.2],
    [0.2, 0.35, 0.7],
    [0.28, 0.52, 0.3],
    [0.58, 0.38, 0.15],
    [0.42, 0.22, 0.52],
    [0.18, 0.22, 0.35],
    [0.78, 0.55, 0.22],
    [0.55, 0.2, 0.35],
  ];
  const col = covers[(seed + variant) % covers.length]!;
  const h = 0.38 + (variant % 4) * 0.05;
  const body = new Entity('Body');
  body.addComponent('render', { type: 'box' });
  body.setLocalScale(0.11, h, 0.26);
  applyMat(body, softEmissive(...col));
  root.addChild(body);
  const page = new Entity('Pages');
  page.addComponent('render', { type: 'box' });
  page.setLocalScale(0.07, h * 0.92, 0.24);
  page.setLocalPosition(0.03, 0, -0.01);
  applyMat(page, softEmissive(0.95, 0.91, 0.84));
  root.addChild(page);
  return root;
}

function placeShelf(house: Entity, x: number, z: number, name: string) {
  for (let tier = 0; tier < 3; tier++) {
    const shelf = new Entity(`${name}_${tier}`);
    shelf.addComponent('render', { type: 'box' });
    shelf.setLocalScale(1.1, 0.08, 0.55);
    shelf.setLocalPosition(x, 0.4 + tier * 0.55, z);
    applyMat(shelf, softEmissive(0.5, 0.35, 0.22));
    house.addChild(shelf);
  }
  const postA = new Entity(`${name}_PA`);
  postA.addComponent('render', { type: 'box' });
  postA.setLocalScale(0.08, 1.7, 0.08);
  postA.setLocalPosition(x - 0.5, 0.9, z);
  applyMat(postA, softEmissive(0.42, 0.28, 0.16));
  house.addChild(postA);
  const postB = new Entity(`${name}_PB`);
  postB.addComponent('render', { type: 'box' });
  postB.setLocalScale(0.08, 1.7, 0.08);
  postB.setLocalPosition(x + 0.5, 0.9, z);
  applyMat(postB, softEmissive(0.42, 0.28, 0.16));
  house.addChild(postB);
}

/** Paper-wrapped bouquet; withBow = ready gift for customers. */
function makeBouquetWrap(seed: number, withBow: boolean) {
  const root = new Entity(`Bouquet_${seed}`);
  // Cone can fail on some WebGL paths — use cylinder + sphere stack instead
  const wrap = new Entity('Paper');
  wrap.addComponent('render', { type: 'cylinder' });
  wrap.setLocalScale(0.22, 0.35, 0.22);
  wrap.setLocalPosition(0, 0.2, 0);
  const papers: Array<[number, number, number]> = [
    [0.98, 0.92, 0.95],
    [0.9, 0.95, 0.85],
    [0.95, 0.9, 0.98],
    [0.98, 0.95, 0.8],
  ];
  applyMat(wrap, softEmissive(...papers[seed % papers.length]!));
  root.addChild(wrap);
  const tip = new Entity('PaperTip');
  tip.addComponent('render', { type: 'sphere' });
  tip.setLocalScale(0.2, 0.12, 0.2);
  tip.setLocalPosition(0, 0.42, 0);
  applyMat(tip, softEmissive(...papers[seed % papers.length]!));
  root.addChild(tip);

  for (let i = 0; i < 5; i++) {
    const bloom = makeBloom(seed * 5 + i);
    const a = (i / 5) * Math.PI * 2;
    bloom.setLocalPosition(Math.cos(a) * 0.1, 0.55 + (i % 2) * 0.06, Math.sin(a) * 0.1);
    bloom.setLocalScale(0.7, 0.7, 0.7);
    root.addChild(bloom);
  }

  if (withBow) {
    root.addChild(makeBow(seed));
  }
  return root;
}

function makeBow(seed: number) {
  const root = new Entity(`Bow_${seed}`);
  root.setLocalPosition(0, 0.28, 0.18);
  const ribbonCols: Array<[number, number, number]> = [
    [0.95, 0.35, 0.5],
    [0.95, 0.75, 0.35],
    [0.55, 0.7, 0.95],
    [0.85, 0.45, 0.9],
  ];
  const col = ribbonCols[seed % ribbonCols.length]!;

  for (const side of [-1, 1] as const) {
    const loop = new Entity(`Loop_${side}`);
    loop.addComponent('render', { type: 'sphere' });
    loop.setLocalScale(0.18, 0.12, 0.1);
    loop.setLocalPosition(side * 0.14, 0.05, 0);
    applyMat(loop, softEmissive(...col));
    root.addChild(loop);
  }
  const knot = new Entity('Knot');
  knot.addComponent('render', { type: 'sphere' });
  knot.setLocalScale(0.1, 0.1, 0.1);
  knot.setLocalPosition(0, 0.04, 0.02);
  applyMat(knot, softEmissive(col[0] * 0.85, col[1] * 0.85, col[2] * 0.85));
  root.addChild(knot);

  for (const side of [-1, 1] as const) {
    const tail = new Entity(`Tail_${side}`);
    tail.addComponent('render', { type: 'box' });
    tail.setLocalScale(0.08, 0.28, 0.03);
    tail.setLocalPosition(side * 0.08, -0.12, 0.02);
    tail.setLocalEulerAngles(0, 0, side * 18);
    applyMat(tail, softEmissive(...col));
    root.addChild(tail);
  }
  return root;
}

function makeEmptyBasket(seed: number) {
  const root = new Entity(`BasketStack_${seed}`);
  const body = new Entity('Body');
  body.addComponent('render', { type: 'cylinder' });
  body.setLocalScale(0.42, 0.16, 0.42);
  applyMat(body, softEmissive(0.7, 0.5, 0.32));
  root.addChild(body);
  const rim = new Entity('Rim');
  rim.addComponent('render', { type: 'cylinder' });
  rim.setLocalScale(0.46, 0.05, 0.46);
  rim.setLocalPosition(0, 0.12, 0);
  applyMat(rim, softEmissive(0.55, 0.38, 0.22));
  root.addChild(rim);
  return root;
}

function makeFlowerKindStack(kind: number, seed: number) {
  const root = new Entity(`KindStack_${kind}`);
  const bucket = new Entity('Bucket');
  bucket.addComponent('render', { type: 'cylinder' });
  bucket.setLocalScale(0.4, 0.35, 0.4);
  bucket.setLocalPosition(0, 0.2, 0);
  applyMat(bucket, softEmissive(0.45, 0.5, 0.55));
  root.addChild(bucket);

  const kindCols: Array<[number, number, number]> = [
    [0.98, 0.4, 0.55], // rose
    [0.98, 0.85, 0.3], // sunflower-ish
    [0.9, 0.55, 0.95], // lilac
    [0.55, 0.8, 0.98], // bluebell
    [0.98, 0.7, 0.85], // peony
  ];
  const col = kindCols[kind % kindCols.length]!;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const bloom = makeBloomColored(seed * 7 + i, col);
    bloom.setLocalPosition(Math.cos(a) * 0.14, 0.5 + (i % 3) * 0.1, Math.sin(a) * 0.14);
    bloom.setLocalScale(0.85, 0.85, 0.85);
    root.addChild(bloom);
  }
  // tall stems
  for (let i = 0; i < 3; i++) {
    const stem = new Entity(`Stem_${i}`);
    stem.addComponent('render', { type: 'cylinder' });
    stem.setLocalScale(0.04, 0.35, 0.04);
    stem.setLocalPosition((i - 1) * 0.08, 0.55, 0);
    applyMat(stem, softEmissive(0.3, 0.55, 0.3));
    root.addChild(stem);
  }
  return root;
}

function makeBloomColored(seed: number, col: [number, number, number]) {
  const root = new Entity(`BloomC_${seed}`);
  const center = new Entity('Center');
  center.addComponent('render', { type: 'sphere' });
  center.setLocalScale(0.12, 0.12, 0.12);
  applyMat(center, softEmissive(0.98, 0.9, 0.4));
  root.addChild(center);
  for (let i = 0; i < 5; i++) {
    const petal = new Entity(`Petal_${i}`);
    petal.addComponent('render', { type: 'sphere' });
    petal.setLocalScale(0.15, 0.1, 0.2);
    const a = (i / 5) * Math.PI * 2;
    petal.setLocalPosition(Math.cos(a) * 0.13, 0.02, Math.sin(a) * 0.13);
    applyMat(petal, softEmissive(...col));
    root.addChild(petal);
  }
  return root;
}

function makePottedPlantStack(seed: number) {
  const root = new Entity(`PlantPot_${seed}`);
  const pot = new Entity('Pot');
  pot.addComponent('render', { type: 'cylinder' });
  pot.setLocalScale(0.32, 0.22, 0.32);
  pot.setLocalPosition(0, 0.12, 0);
  applyMat(pot, softEmissive(0.75, 0.45, 0.35));
  root.addChild(pot);
  const dirt = new Entity('Dirt');
  dirt.addComponent('render', { type: 'cylinder' });
  dirt.setLocalScale(0.28, 0.04, 0.28);
  dirt.setLocalPosition(0, 0.24, 0);
  applyMat(dirt, softEmissive(0.35, 0.25, 0.15));
  root.addChild(dirt);
  // leafy top
  for (let i = 0; i < 4; i++) {
    const leaf = new Entity(`Leaf_${i}`);
    leaf.addComponent('render', { type: 'sphere' });
    leaf.setLocalScale(0.28, 0.35, 0.2);
    const a = (i / 4) * Math.PI * 2;
    leaf.setLocalPosition(Math.cos(a) * 0.1, 0.45, Math.sin(a) * 0.1);
    applyMat(leaf, softEmissive(0.3 + (i % 2) * 0.1, 0.65, 0.35));
    root.addChild(leaf);
  }
  if (seed % 2 === 0) {
    const bloom = makeBloom(seed + 30);
    bloom.setLocalPosition(0, 0.65, 0);
    bloom.setLocalScale(0.8, 0.8, 0.8);
    root.addChild(bloom);
  }
  return root;
}

function makeBloom(seed: number) {
  const root = new Entity(`Bloom_${seed}`);
  const palette: Array<[number, number, number]> = [
    [0.98, 0.55, 0.7],
    [0.95, 0.75, 0.85],
    [0.85, 0.55, 0.95],
    [0.98, 0.85, 0.45],
    [0.55, 0.75, 0.95],
  ];
  const col = palette[seed % palette.length]!;
  const center = new Entity('Center');
  center.addComponent('render', { type: 'sphere' });
  center.setLocalScale(0.09, 0.09, 0.09);
  applyMat(center, softEmissive(0.98, 0.9, 0.4));
  root.addChild(center);
  for (let i = 0; i < 5; i++) {
    const petal = new Entity(`Petal_${i}`);
    petal.addComponent('render', { type: 'sphere' });
    petal.setLocalScale(0.1, 0.06, 0.12);
    const a = (i / 5) * Math.PI * 2;
    petal.setLocalPosition(Math.cos(a) * 0.09, 0.015, Math.sin(a) * 0.09);
    applyMat(petal, softEmissive(...col));
    root.addChild(petal);
  }
  return root;
}

function makeHangingBasket(seed: number) {
  const root = new Entity(`HangBasket_${seed}`);
  root.setLocalPosition(0, -0.55, 0);
  const pot = new Entity('Pot');
  pot.addComponent('render', { type: 'cylinder' });
  pot.setLocalScale(0.32, 0.18, 0.32);
  applyMat(pot, softEmissive(0.55, 0.35, 0.25));
  root.addChild(pot);
  for (let i = 0; i < 4; i++) {
    const bloom = makeBloom(seed * 4 + i);
    bloom.setLocalPosition((i % 2) * 0.16 - 0.08, 0.22, (i < 2 ? -0.08 : 0.08));
    bloom.setLocalScale(0.9, 0.9, 0.9);
    root.addChild(bloom);
  }
  return root;
}

/** Pink walls + RED GLASS A-frame shed roof (replaces opaque tile roof). */
function paintBakeryCute(
  house: Entity,
  cx: number,
  cz: number,
  widthCells: number,
  depthCells: number,
) {
  // Hide opaque red tile roof — replace with red glass A-frame shed
  hideBakeryTileRoof(house);
  tintTree(house, (name) => {
    const n = name.toLowerCase();
    if (n.includes('door') || n.includes('frame')) return [0.75, 0.35, 0.4] as const;
    if (n.includes('shutter') || n.includes('window')) return [0.85, 0.55, 0.6] as const;
    return [0.98, 0.92, 0.94] as const;
  });

  const w = widthCells * CELL;
  const d = depthCells * CELL;
  const redGlass = glassMat(0.92, 0.2, 0.26, 0.4);
  const redGlassDark = glassMat(0.72, 0.1, 0.16, 0.48);
  const woodFrame = softEmissive(0.42, 0.26, 0.16);
  const trimPink = softEmissive(0.95, 0.7, 0.78);

  // Steep red-glass A-frame roof panes
  for (const side of [-1, 1] as const) {
    const pane = new Entity(`RedGlassRoof_${side}`);
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(w * 0.78, 0.07, d * 1.05);
    pane.setLocalPosition(cx + side * w * 0.3, 4.4, cz);
    pane.setLocalEulerAngles(0, 0, side * -44);
    applyMat(pane, side < 0 ? redGlass : redGlassDark);
    house.addChild(pane);
  }

  // Front / back gable glass
  for (const end of [-1, 1] as const) {
    const gable = new Entity(`RedGlassGable_${end}`);
    gable.addComponent('render', { type: 'box' });
    gable.setLocalScale(w * 1.02, 2.4, 0.06);
    gable.setLocalPosition(cx, 4.0, cz + end * (d * 0.52));
    applyMat(gable, redGlass);
    house.addChild(gable);
  }

  // Wood ridge + rafters (shed skeleton under glass)
  const ridge = new Entity('RedGlassRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.16, 0.16, d * 1.05);
  ridge.setLocalPosition(cx, 5.45, cz);
  applyMat(ridge, woodFrame);
  house.addChild(ridge);

  for (let i = 0; i < 5; i++) {
    const z = cz - d * 0.42 + (i / 4) * d * 0.84;
    for (const side of [-1, 1] as const) {
      const rafter = new Entity(`Rafter_${i}_${side}`);
      rafter.addComponent('render', { type: 'box' });
      rafter.setLocalScale(w * 0.58, 0.09, 0.09);
      rafter.setLocalPosition(cx + side * w * 0.14, 4.25, z);
      rafter.setLocalEulerAngles(0, 0, side * -44);
      applyMat(rafter, woodFrame);
      house.addChild(rafter);
    }
  }

  for (const side of [-1, 1] as const) {
    const eave = new Entity(`Eave_${side}`);
    eave.addComponent('render', { type: 'box' });
    eave.setLocalScale(0.14, 0.12, d * 1.02);
    eave.setLocalPosition(cx + side * w * 0.55, 3.1, cz);
    applyMat(eave, trimPink);
    house.addChild(eave);
  }

  // Soft pink service awning
  const awning = new Entity('BakeryAwning');
  awning.addComponent('render', { type: 'box' });
  awning.setLocalScale(w * 0.95, 0.1, 1.35);
  awning.setLocalPosition(cx, 2.55, -1.5);
  applyMat(awning, softEmissive(0.95, 0.45, 0.55));
  house.addChild(awning);
  for (let i = 0; i < 6; i++) {
    const s = new Entity(`CandyStripe_${i}`);
    s.addComponent('render', { type: 'box' });
    s.setLocalScale(w * 0.13, 0.11, 1.3);
    s.setLocalPosition(cx - w * 0.38 + i * (w * 0.15), 2.56, -1.5);
    const pink = i % 2 === 0;
    applyMat(s, softEmissive(pink ? 0.98 : 0.85, pink ? 0.55 : 0.25, pink ? 0.7 : 0.3));
    house.addChild(s);
  }

  // Cakes hanging under red glass
  for (let i = 0; i < 5; i++) {
    const chain = hangChain(house, cx - 1.6 + i * 0.8, 4.7, cz - d * 0.08, 0.45 + (i % 2) * 0.15, 'pastel');
    if (i % 2 === 0) chain.addChild(makeLayerCake(i));
    else chain.addChild(makeCupcake(i));
  }

  const ledge = new Entity('CakeLedge');
  ledge.addComponent('render', { type: 'box' });
  ledge.setLocalScale(w * 0.85, 0.12, 0.55);
  ledge.setLocalPosition(cx, 1.15, -1.85);
  applyMat(ledge, softEmissive(0.98, 0.92, 0.94));
  house.addChild(ledge);
  for (let i = 0; i < 4; i++) {
    const cake = i % 2 === 0 ? makeLayerCake(i + 3) : makeCupcake(i + 3);
    cake.setLocalPosition(cx - 1.4 + i * 0.95, 1.45, -1.85);
    cake.setLocalScale(0.85, 0.85, 0.85);
    house.addChild(cake);
  }

  // Side red-glass sweets cabin
  makeGlassCakeShed(house, cx + w * 0.75, 0, cz + 0.3, 1.05);
}

function hideBakeryTileRoof(house: Entity) {
  const stack: Entity[] = [house];
  while (stack.length) {
    const cur = stack.pop()!;
    const n = cur.name.toLowerCase();
    if (
      n.includes('_roof') ||
      n.includes('dormer') ||
      n.includes('chimney') ||
      n.includes('overhang') ||
      n.endsWith('_awning')
    ) {
      cur.enabled = false;
    }
    for (const c of cur.children) stack.push(c as Entity);
  }
}

function makeLayerCake(seed: number) {
  const root = new Entity(`LayerCake_${seed}`);
  root.setLocalPosition(0, -0.55, 0);
  const pink = seed % 2 === 0;
  const frosting: [number, number, number] = pink ? [0.98, 0.7, 0.82] : [0.65, 0.82, 0.98];
  const sponge: [number, number, number] = [0.96, 0.88, 0.72];
  const tiers = [
    { y: 0, s: 0.55 },
    { y: 0.22, s: 0.4 },
    { y: 0.4, s: 0.28 },
  ];
  for (let t = 0; t < tiers.length; t++) {
    const tier = tiers[t]!;
    const body = new Entity(`Tier_${t}`);
    body.addComponent('render', { type: 'cylinder' });
    body.setLocalScale(tier.s, 0.12, tier.s);
    body.setLocalPosition(0, tier.y, 0);
    applyMat(body, softEmissive(...(t % 2 === 0 ? frosting : sponge)));
    root.addChild(body);
    const icing = new Entity(`Icing_${t}`);
    icing.addComponent('render', { type: 'cylinder' });
    icing.setLocalScale(tier.s * 1.05, 0.04, tier.s * 1.05);
    icing.setLocalPosition(0, tier.y + 0.08, 0);
    applyMat(icing, softEmissive(...frosting));
    root.addChild(icing);
  }
  const cherry = new Entity('Cherry');
  cherry.addComponent('render', { type: 'sphere' });
  cherry.setLocalScale(0.12, 0.12, 0.12);
  cherry.setLocalPosition(0, 0.55, 0);
  applyMat(cherry, softEmissive(0.95, 0.35, 0.45));
  root.addChild(cherry);
  return root;
}

function makeCupcake(seed: number) {
  const root = new Entity(`Cupcake_${seed}`);
  root.setLocalPosition(0, -0.4, 0);
  const liner = new Entity('Liner');
  liner.addComponent('render', { type: 'cylinder' });
  liner.setLocalScale(0.28, 0.14, 0.28);
  liner.setLocalPosition(0, 0, 0);
  applyMat(liner, softEmissive(0.7, 0.85, 0.98));
  root.addChild(liner);
  const swirl = new Entity('Swirl');
  swirl.addComponent('render', { type: 'sphere' });
  swirl.setLocalScale(0.32, 0.28, 0.32);
  swirl.setLocalPosition(0, 0.2, 0);
  applyMat(swirl, softEmissive(seed % 2 === 0 ? 0.98 : 0.75, seed % 2 === 0 ? 0.75 : 0.88, seed % 2 === 0 ? 0.85 : 0.98));
  root.addChild(swirl);
  const top = new Entity('Sprinkle');
  top.addComponent('render', { type: 'sphere' });
  top.setLocalScale(0.08, 0.08, 0.08);
  top.setLocalPosition(0, 0.38, 0);
  applyMat(top, softEmissive(0.95, 0.45, 0.55));
  root.addChild(top);
  return root;
}

/** Red glass bakery shed — ruby panes, wood frame, cakes inside. */
function makeGlassCakeShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('GlassCakeShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const wood = softEmissive(0.42, 0.26, 0.16);
  const redGlass = glassMat(0.92, 0.18, 0.24, 0.38);
  const redGlassDeep = glassMat(0.7, 0.08, 0.14, 0.45);
  const shelfMat = softEmissive(0.98, 0.92, 0.94);

  const base = new Entity('ShedBase');
  base.addComponent('render', { type: 'box' });
  base.setLocalScale(2.5, 0.14, 1.8);
  base.setLocalPosition(0, 0.07, 0);
  applyMat(base, softEmissive(0.9, 0.75, 0.78));
  shed.addChild(base);

  // Posts
  for (const [px, pz] of [
    [-1.1, -0.75],
    [1.1, -0.75],
    [-1.1, 0.75],
    [1.1, 0.75],
  ] as Array<[number, number]>) {
    const post = new Entity('ShedPost');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.1, 1.35, 0.1);
    post.setLocalPosition(px, 0.75, pz);
    applyMat(post, wood);
    shed.addChild(post);
  }

  // Red glass side walls (lower)
  for (const [px, pz, sx, sz] of [
    [0, -0.82, 2.15, 0.05],
    [0, 0.82, 2.15, 0.05],
    [-1.15, 0, 0.05, 1.5],
    [1.15, 0, 0.05, 1.5],
  ] as Array<[number, number, number, number]>) {
    const pane = new Entity('RedWall');
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(sx, 1.2, sz);
    pane.setLocalPosition(px, 0.85, pz);
    applyMat(pane, redGlass);
    shed.addChild(pane);
  }

  // Steep red glass A-frame roof (this is the “red glass shed” look)
  for (const side of [-1, 1] as const) {
    const roof = new Entity(`RedShedRoof_${side}`);
    roof.addComponent('render', { type: 'box' });
    roof.setLocalScale(1.45, 0.06, 1.85);
    roof.setLocalPosition(side * 0.55, 2.15, 0);
    roof.setLocalEulerAngles(0, 0, side * -48);
    applyMat(roof, side < 0 ? redGlass : redGlassDeep);
    shed.addChild(roof);
  }
  const ridge = new Entity('ShedRidge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.12, 0.12, 1.85);
  ridge.setLocalPosition(0, 2.65, 0);
  applyMat(ridge, wood);
  shed.addChild(ridge);

  // Front/back red glass gables
  for (const end of [-1, 1] as const) {
    const g = new Entity('ShedGable');
    g.addComponent('render', { type: 'box' });
    g.setLocalScale(2.3, 1.35, 0.05);
    g.setLocalPosition(0, 2.0, end * 0.9);
    applyMat(g, redGlass);
    shed.addChild(g);
  }

  for (const shelfY of [0.5, 1.0]) {
    const shelf = new Entity('Shelf');
    shelf.addComponent('render', { type: 'box' });
    shelf.setLocalScale(2.0, 0.06, 1.25);
    shelf.setLocalPosition(0, shelfY, 0);
    applyMat(shelf, shelfMat);
    shed.addChild(shelf);
  }

  for (let i = 0; i < 3; i++) {
    const cake = i === 1 ? makeLayerCake(20 + i) : makeCupcake(20 + i);
    cake.setLocalPosition(-0.7 + i * 0.7, 0.72, -0.1);
    cake.setLocalScale(0.72, 0.72, 0.72);
    shed.addChild(cake);
  }
  for (let i = 0; i < 3; i++) {
    const croissant = makeCroissant(i);
    croissant.setLocalPosition(-0.65 + i * 0.55, 1.18, 0.15);
    shed.addChild(croissant);
  }
  for (let i = 0; i < 4; i++) {
    const mac = makeMacaron(i);
    mac.setLocalPosition(0.6, 1.15 + i * 0.1, -0.25);
    shed.addChild(mac);
  }

  const plaque = new Entity('ShedPlaque');
  plaque.addComponent('render', { type: 'box' });
  plaque.setLocalScale(0.95, 0.3, 0.06);
  plaque.setLocalPosition(0, 1.55, -0.95);
  applyMat(plaque, softEmissive(0.85, 0.25, 0.32));
  shed.addChild(plaque);

  return shed;
}

function makeCroissant(seed: number) {
  const root = new Entity(`Croissant_${seed}`);
  const body = new Entity('Body');
  body.addComponent('render', { type: 'capsule' });
  body.setLocalScale(0.35, 0.1, 0.16);
  body.setLocalEulerAngles(0, 25 + seed * 10, 15);
  applyMat(body, softEmissive(0.92, 0.7, 0.42));
  root.addChild(body);
  return root;
}

function makeMacaron(seed: number) {
  const root = new Entity(`Macaron_${seed}`);
  const colors: Array<[number, number, number]> = [
    [0.98, 0.7, 0.82],
    [0.7, 0.85, 0.98],
    [0.95, 0.85, 0.55],
    [0.85, 0.7, 0.95],
  ];
  const col = colors[seed % colors.length]!;
  const top = new Entity('Top');
  top.addComponent('render', { type: 'cylinder' });
  top.setLocalScale(0.16, 0.04, 0.16);
  top.setLocalPosition(0, 0.04, 0);
  applyMat(top, softEmissive(...col));
  root.addChild(top);
  const mid = new Entity('Cream');
  mid.addComponent('render', { type: 'cylinder' });
  mid.setLocalScale(0.14, 0.03, 0.14);
  mid.setLocalPosition(0, 0, 0);
  applyMat(mid, softEmissive(0.98, 0.95, 0.9));
  root.addChild(mid);
  const bot = new Entity('Bot');
  bot.addComponent('render', { type: 'cylinder' });
  bot.setLocalScale(0.16, 0.04, 0.16);
  bot.setLocalPosition(0, -0.04, 0);
  applyMat(bot, softEmissive(...col));
  root.addChild(bot);
  return root;
}

function glassMat(r: number, g: number, b: number, opacity: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.emissive = new Color(r * 0.35, g * 0.4, b * 0.45);
  m.emissiveIntensity = 0.35;
  m.opacity = opacity;
  m.blendType = BLEND_NORMAL;
  m.useLighting = false;
  m.depthWrite = false;
  m.update();
  return m;
}

function hangChain(
  parent: Entity,
  x: number,
  y: number,
  z: number,
  len: number,
  vibe: 'metal' | 'pastel' | 'vine' = 'metal',
) {
  const root = new Entity('Hang');
  root.setLocalPosition(x, y, z);
  parent.addChild(root);
  const chain = new Entity('Chain');
  chain.addComponent('render', { type: 'cylinder' });
  chain.setLocalScale(0.035, len, 0.035);
  chain.setLocalPosition(0, -len * 0.5, 0);
  applyMat(
    chain,
    vibe === 'pastel'
      ? softEmissive(0.85, 0.75, 0.9)
      : vibe === 'vine'
        ? softEmissive(0.4, 0.62, 0.35)
        : solid(0.45, 0.45, 0.42),
  );
  root.addChild(chain);
  return root;
}

/** Blue glass florist shed — flower designs covering every pane. */
function makeGlassBloomShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('BlueFlowerShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const wood = softEmissive(0.3, 0.4, 0.55);
  const blueGlass = glassMat(0.25, 0.5, 0.95, 0.55);
  const blueDeep = glassMat(0.15, 0.35, 0.88, 0.62);
  const blueTrim = softEmissive(0.4, 0.7, 1.0);
  const cream = softEmissive(0.92, 0.95, 0.98);

  const base = new Entity('ShedBase');
  base.addComponent('render', { type: 'box' });
  base.setLocalScale(2.7, 0.16, 2.0);
  base.setLocalPosition(0, 0.08, 0);
  applyMat(base, softEmissive(0.55, 0.7, 0.95));
  shed.addChild(base);

  for (const [px, pz] of [
    [-1.2, -0.85],
    [1.2, -0.85],
    [-1.2, 0.85],
    [1.2, 0.85],
  ] as Array<[number, number]>) {
    const post = new Entity('Post');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.11, 1.45, 0.11);
    post.setLocalPosition(px, 0.8, pz);
    applyMat(post, wood);
    shed.addChild(post);
  }

  // Blue glass walls
  const walls: Array<[number, number, number, number, boolean]> = [
    [2.45, 0.07, 0, -0.92, false],
    [2.45, 0.07, 0, 0.92, true],
    [0.07, 1.75, -1.28, 0, false],
    [0.07, 1.75, 1.28, 0, true],
  ];
  for (const [sx, sz, rx, rz, deep] of walls) {
    const pane = new Entity('BluePane');
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(sx, 1.65, sz);
    pane.setLocalPosition(rx, 0.95, rz);
    applyMat(pane, deep ? blueDeep : blueGlass);
    shed.addChild(pane);
  }

  // Peaked blue glass roof
  for (const side of [-1, 1] as const) {
    const roof = new Entity(`BlueRoof_${side}`);
    roof.addComponent('render', { type: 'box' });
    roof.setLocalScale(1.4, 0.07, 1.95);
    roof.setLocalPosition(side * 0.62, 2.1, 0);
    roof.setLocalEulerAngles(0, 0, side * -34);
    applyMat(roof, blueGlass);
    shed.addChild(roof);
  }

  const ridge = new Entity('Ridge');
  ridge.addComponent('render', { type: 'box' });
  ridge.setLocalScale(0.14, 0.14, 1.95);
  ridge.setLocalPosition(0, 2.55, 0);
  applyMat(ridge, blueTrim);
  shed.addChild(ridge);

  // Flower designs on blue glass (spaced so BLUE still reads)
  const flowerSpots: Array<[number, number, number, number]> = [
    [-0.7, 1.1, -0.98, 1],
    [0, 1.35, -0.98, 2],
    [0.7, 1.1, -0.98, 3],
    [-0.9, 0.7, 0.98, 4],
    [0.9, 0.7, 0.98, 5],
    [-1.32, 1.0, 0, 6],
    [1.32, 1.0, 0, 7],
    [-0.5, 2.0, 0.2, 8],
    [0.5, 2.0, -0.2, 9],
  ];

  for (const [fx, fy, fz, seed] of flowerSpots) {
    const bloom = makeBloom(Math.abs(seed | 0) + 90);
    bloom.setLocalPosition(fx, fy, fz);
    bloom.setLocalScale(1.15, 1.15, 1.15);
    shed.addChild(bloom);
  }

  // Interior shelves
  for (let row = 0; row < 2; row++) {
    const shelf = new Entity(`Shelf_${row}`);
    shelf.addComponent('render', { type: 'box' });
    shelf.setLocalScale(2.1, 0.08, 0.5);
    shelf.setLocalPosition(0, 0.45 + row * 0.55, 0.2);
    applyMat(shelf, cream);
    shed.addChild(shelf);
    for (let i = 0; i < 3; i++) {
      const bloom = makeBloom(row * 3 + i + 40);
      bloom.setLocalPosition(-0.6 + i * 0.6, 0.62 + row * 0.55, 0.2);
      bloom.setLocalScale(0.9, 0.9, 0.9);
      shed.addChild(bloom);
    }
  }

  for (let i = 0; i < 2; i++) {
    const bucket = makeFlowerBucket(i + 7);
    bucket.setLocalPosition(-0.45 + i * 0.9, 0.2, -0.35);
    shed.addChild(bucket);
  }

  const plaque = new Entity('ShedPlaque');
  plaque.addComponent('render', { type: 'box' });
  plaque.setLocalScale(1.05, 0.32, 0.06);
  plaque.setLocalPosition(0, 1.7, -1.0);
  applyMat(plaque, softEmissive(0.4, 0.65, 0.95));
  shed.addChild(plaque);

  return shed;
}

function makeFlowerBucket(seed: number) {
  const root = new Entity(`FlowerBucket_${seed}`);
  const pot = new Entity('Bucket');
  pot.addComponent('render', { type: 'cylinder' });
  pot.setLocalScale(0.38, 0.28, 0.38);
  pot.setLocalPosition(0, 0.14, 0);
  applyMat(pot, softEmissive(0.55, 0.38, 0.28));
  root.addChild(pot);
  for (let i = 0; i < 5; i++) {
    const bloom = makeBloom(seed * 5 + i);
    const a = (i / 5) * Math.PI * 2;
    bloom.setLocalPosition(Math.cos(a) * 0.12, 0.42 + (i % 2) * 0.08, Math.sin(a) * 0.12);
    bloom.setLocalScale(0.75, 0.75, 0.75);
    root.addChild(bloom);
  }
  return root;
}

/** Amber glass dining pavilion — lanterns + set tables (restaurant shed). */
function makeDiningLanternShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('DiningLanternShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const wood = softEmissive(0.42, 0.24, 0.14);
  const amber = glassMat(0.95, 0.55, 0.22, 0.4);
  const amberDeep = glassMat(0.78, 0.32, 0.12, 0.48);

  const base = new Entity('ShedBase');
  base.addComponent('render', { type: 'box' });
  base.setLocalScale(2.6, 0.14, 2.0);
  base.setLocalPosition(0, 0.07, 0);
  applyMat(base, softEmissive(0.55, 0.35, 0.25));
  shed.addChild(base);

  for (const [px, pz] of [
    [-1.1, -0.8],
    [1.1, -0.8],
    [-1.1, 0.8],
    [1.1, 0.8],
  ] as Array<[number, number]>) {
    const post = new Entity('Post');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.1, 1.4, 0.1);
    post.setLocalPosition(px, 0.8, pz);
    applyMat(post, wood);
    shed.addChild(post);
  }

  for (const [px, pz, sx, sz] of [
    [0, -0.9, 2.3, 0.05],
    [0, 0.9, 2.3, 0.05],
    [-1.2, 0, 0.05, 1.6],
    [1.2, 0, 0.05, 1.6],
  ] as Array<[number, number, number, number]>) {
    const pane = new Entity('AmberWall');
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(sx, 1.25, sz);
    pane.setLocalPosition(px, 0.9, pz);
    applyMat(pane, amber);
    shed.addChild(pane);
  }

  for (const side of [-1, 1] as const) {
    const roof = new Entity(`AmberRoof_${side}`);
    roof.addComponent('render', { type: 'box' });
    roof.setLocalScale(1.5, 0.06, 2.0);
    roof.setLocalPosition(side * 0.55, 2.2, 0);
    roof.setLocalEulerAngles(0, 0, side * -48);
    applyMat(roof, side < 0 ? amber : amberDeep);
    shed.addChild(roof);
  }

  // Mini dining table inside
  const table = new Entity('MiniTable');
  table.addComponent('render', { type: 'box' });
  table.setLocalScale(1.3, 0.55, 0.8);
  table.setLocalPosition(0, 0.45, 0);
  applyMat(table, wood);
  shed.addChild(table);
  for (const ox of [-0.3, 0.3]) {
    const plate = makeDinnerPlate(ox > 0 ? 1 : 2);
    plate.setLocalPosition(ox, 0.8, 0);
    shed.addChild(plate);
  }
  for (let i = 0; i < 3; i++) {
    const lamp = makeDiningLantern(i);
    lamp.setLocalPosition(-0.6 + i * 0.6, 1.85, 0);
    shed.addChild(lamp);
  }

  const plaque = new Entity('Plaque');
  plaque.addComponent('render', { type: 'box' });
  plaque.setLocalScale(1.0, 0.3, 0.06);
  plaque.setLocalPosition(0, 1.6, -1.0);
  applyMat(plaque, softEmissive(0.85, 0.35, 0.22));
  shed.addChild(plaque);

  // Signature topper — plate + cutlery on the ridge
  const topper = makePlateWithCutlery();
  topper.setLocalPosition(0, 2.85, 0);
  topper.setLocalScale(1.35, 1.35, 1.35);
  shed.addChild(topper);
  return shed;
}

/** Mint glass coffee shed — cups + pastries. */
function makeCoffeeGlassShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('CoffeeGlassShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const wood = softEmissive(0.4, 0.28, 0.18);
  const mint = glassMat(0.45, 0.85, 0.7, 0.38);
  const mintDeep = glassMat(0.28, 0.65, 0.55, 0.46);

  const base = new Entity('ShedBase');
  base.addComponent('render', { type: 'box' });
  base.setLocalScale(2.5, 0.14, 1.85);
  base.setLocalPosition(0, 0.07, 0);
  applyMat(base, softEmissive(0.82, 0.9, 0.84));
  shed.addChild(base);

  for (const [px, pz] of [
    [-1.05, -0.75],
    [1.05, -0.75],
    [-1.05, 0.75],
    [1.05, 0.75],
  ] as Array<[number, number]>) {
    const post = new Entity('Post');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.09, 1.3, 0.09);
    post.setLocalPosition(px, 0.75, pz);
    applyMat(post, wood);
    shed.addChild(post);
  }

  for (const [px, pz, sx, sz] of [
    [0, -0.85, 2.15, 0.05],
    [0, 0.85, 2.15, 0.05],
    [-1.15, 0, 0.05, 1.5],
    [1.15, 0, 0.05, 1.5],
  ] as Array<[number, number, number, number]>) {
    const pane = new Entity('MintWall');
    pane.addComponent('render', { type: 'box' });
    pane.setLocalScale(sx, 1.15, sz);
    pane.setLocalPosition(px, 0.85, pz);
    applyMat(pane, mint);
    shed.addChild(pane);
  }

  for (const side of [-1, 1] as const) {
    const roof = new Entity(`MintRoof_${side}`);
    roof.addComponent('render', { type: 'box' });
    roof.setLocalScale(1.4, 0.06, 1.85);
    roof.setLocalPosition(side * 0.52, 2.1, 0);
    roof.setLocalEulerAngles(0, 0, side * -48);
    applyMat(roof, side < 0 ? mint : mintDeep);
    shed.addChild(roof);
  }

  for (const shelfY of [0.5, 1.0]) {
    const shelf = new Entity('Shelf');
    shelf.addComponent('render', { type: 'box' });
    shelf.setLocalScale(2.0, 0.06, 1.2);
    shelf.setLocalPosition(0, shelfY, 0);
    applyMat(shelf, softEmissive(0.9, 0.94, 0.88));
    shed.addChild(shelf);
  }
  for (let i = 0; i < 4; i++) {
    const cup = makeCoffeeCup(i);
    cup.setLocalPosition(-0.75 + i * 0.5, 0.7, 0);
    shed.addChild(cup);
  }
  for (let i = 0; i < 3; i++) {
    const pastry = makeCroissant(70 + i);
    pastry.setLocalPosition(-0.5 + i * 0.5, 1.18, 0.1);
    shed.addChild(pastry);
  }

  const plaque = new Entity('Plaque');
  plaque.addComponent('render', { type: 'box' });
  plaque.setLocalScale(0.95, 0.28, 0.06);
  plaque.setLocalPosition(0, 1.55, -0.95);
  applyMat(plaque, softEmissive(0.55, 0.75, 0.62));
  shed.addChild(plaque);

  // Signature topper — iced drink + straw on the ridge
  const topper = makeDrinkWithStraw();
  topper.setLocalPosition(0, 2.75, 0);
  topper.setLocalScale(1.4, 1.4, 1.4);
  shed.addChild(topper);
  return shed;
}

/** Rainbow toy-block shed packed with toys. */
function makeToyBlockShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('ToyBlockShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const colors: Array<[number, number, number]> = [
    [0.95, 0.4, 0.35],
    [0.4, 0.6, 0.95],
    [0.95, 0.8, 0.25],
    [0.45, 0.85, 0.5],
    [0.85, 0.5, 0.9],
  ];

  const base = new Entity('ShedBase');
  base.addComponent('render', { type: 'box' });
  base.setLocalScale(2.6, 0.2, 2.0);
  base.setLocalPosition(0, 0.1, 0);
  applyMat(base, softEmissive(0.95, 0.88, 0.7));
  shed.addChild(base);

  // Block walls
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      for (const face of [-1, 1] as const) {
        const brick = new Entity('Brick');
        brick.addComponent('render', { type: 'box' });
        brick.setLocalScale(0.55, 0.4, 0.2);
        brick.setLocalPosition(-0.85 + col * 0.55, 0.45 + row * 0.42, face * 0.95);
        applyMat(brick, softEmissive(...colors[(row + col) % colors.length]!));
        shed.addChild(brick);
      }
    }
  }
  // Side walls
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      for (const face of [-1, 1] as const) {
        const brick = new Entity('SideBrick');
        brick.addComponent('render', { type: 'box' });
        brick.setLocalScale(0.2, 0.4, 0.55);
        brick.setLocalPosition(face * 1.2, 0.45 + row * 0.42, -0.55 + col * 0.55);
        applyMat(brick, softEmissive(...colors[(row * 2 + col) % colors.length]!));
        shed.addChild(brick);
      }
    }
  }

  // Flat colorful roof of big blocks
  for (let i = 0; i < 5; i++) {
    const roof = new Entity(`RoofBlock_${i}`);
    roof.addComponent('render', { type: 'box' });
    roof.setLocalScale(0.5, 0.35, 2.0);
    roof.setLocalPosition(-1.0 + i * 0.5, 1.85, 0);
    applyMat(roof, softEmissive(...colors[i % colors.length]!));
    shed.addChild(roof);
  }

  // Toys inside
  for (let i = 0; i < 6; i++) {
    const toy = makeHangingToy(100 + i, colors[i % colors.length]!);
    toy.setLocalPosition(-0.7 + (i % 3) * 0.7, 0.55 + Math.floor(i / 3) * 0.55, 0);
    shed.addChild(toy);
  }

  const plaque = new Entity('Plaque');
  plaque.addComponent('render', { type: 'box' });
  plaque.setLocalScale(1.1, 0.32, 0.06);
  plaque.setLocalPosition(0, 1.45, -1.1);
  applyMat(plaque, softEmissive(0.95, 0.7, 0.25));
  shed.addChild(plaque);

  // Signature topper — big teddy bear on the roof
  const teddy = makeTeddyBear();
  teddy.setLocalPosition(0, 2.45, 0);
  teddy.setLocalScale(1.5, 1.5, 1.5);
  shed.addChild(teddy);
  return shed;
}

/** Open market stall shed — green stripe canopy + crates. */
function makeMarketStallShed(parent: Entity, x: number, y: number, z: number, scale = 1) {
  const shed = new Entity('MarketStallShed');
  shed.setLocalPosition(x, y, z);
  shed.setLocalScale(scale, scale, scale);
  parent.addChild(shed);

  const wood = softEmissive(0.45, 0.32, 0.18);

  // Posts
  for (const [px, pz] of [
    [-1.2, -0.7],
    [1.2, -0.7],
    [-1.2, 0.7],
    [1.2, 0.7],
  ] as Array<[number, number]>) {
    const post = new Entity('Post');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.1, 1.5, 0.1);
    post.setLocalPosition(px, 0.85, pz);
    applyMat(post, wood);
    shed.addChild(post);
  }

  // Striped canopy
  const canopy = new Entity('Canopy');
  canopy.addComponent('render', { type: 'box' });
  canopy.setLocalScale(2.7, 0.08, 1.9);
  canopy.setLocalPosition(0, 1.75, 0);
  canopy.setLocalEulerAngles(-8, 0, 0);
  applyMat(canopy, softEmissive(0.35, 0.55, 0.38));
  shed.addChild(canopy);
  for (let i = 0; i < 6; i++) {
    const stripe = new Entity(`CanopyStripe_${i}`);
    stripe.addComponent('render', { type: 'box' });
    stripe.setLocalScale(0.38, 0.09, 1.85);
    stripe.setLocalPosition(-1.1 + i * 0.42, 1.76, 0);
    stripe.setLocalEulerAngles(-8, 0, 0);
    applyMat(
      stripe,
      softEmissive(i % 2 === 0 ? 0.38 : 0.92, i % 2 === 0 ? 0.58 : 0.9, i % 2 === 0 ? 0.4 : 0.75),
    );
    shed.addChild(stripe);
  }

  // Counter + crates of produce
  const counter = new Entity('StallCounter');
  counter.addComponent('render', { type: 'box' });
  counter.setLocalScale(2.4, 0.7, 0.9);
  counter.setLocalPosition(0, 0.4, 0.1);
  applyMat(counter, wood);
  shed.addChild(counter);

  for (let i = 0; i < 5; i++) {
    const crate = makeMarketCrate(i);
    crate.setLocalPosition(-0.9 + i * 0.45, 0.9, 0.1);
    shed.addChild(crate);
  }
  for (let i = 0; i < 3; i++) {
    const sack = makeProduceSack(i);
    sack.setLocalPosition(-0.6 + i * 0.6, 0.35, -0.55);
    shed.addChild(sack);
  }

  const plaque = new Entity('Plaque');
  plaque.addComponent('render', { type: 'box' });
  plaque.setLocalScale(1.05, 0.3, 0.06);
  plaque.setLocalPosition(0, 1.5, -0.85);
  applyMat(plaque, softEmissive(0.4, 0.55, 0.35));
  shed.addChild(plaque);
  return shed;
}

function makeDiningLantern(seed: number) {
  const root = new Entity(`DinLantern_${seed}`);
  root.setLocalPosition(0, -0.55, 0);
  const cage = new Entity('Cage');
  cage.addComponent('render', { type: 'cylinder' });
  cage.setLocalScale(0.18, 0.28, 0.18);
  applyMat(cage, softEmissive(0.45, 0.3, 0.18));
  root.addChild(cage);
  const glow = new Entity('Glow');
  glow.addComponent('render', { type: 'sphere' });
  glow.setLocalScale(0.14, 0.16, 0.14);
  glow.setLocalPosition(0, 0, 0);
  applyMat(glow, softEmissive(1, 0.75, 0.35));
  root.addChild(glow);
  return root;
}

function makeDinnerPlate(seed: number) {
  const root = new Entity(`Plate_${seed}`);
  const plate = new Entity('Dish');
  plate.addComponent('render', { type: 'cylinder' });
  plate.setLocalScale(0.32, 0.04, 0.32);
  applyMat(plate, softEmissive(0.95, 0.92, 0.88));
  root.addChild(plate);
  const food = new Entity('Food');
  food.addComponent('render', { type: seed % 2 === 0 ? 'sphere' : 'box' });
  food.setLocalScale(0.16, 0.08, 0.16);
  food.setLocalPosition(0, 0.06, 0);
  applyMat(
    food,
    softEmissive(seed % 3 === 0 ? 0.85 : 0.55, seed % 3 === 1 ? 0.45 : 0.7, seed % 3 === 2 ? 0.35 : 0.4),
  );
  root.addChild(food);
  return root;
}

/** Roof topper for restaurant shed — plate with fork + knife. */
function makePlateWithCutlery() {
  const root = new Entity('PlateCutleryTopper');
  const plate = new Entity('Plate');
  plate.addComponent('render', { type: 'cylinder' });
  plate.setLocalScale(0.55, 0.05, 0.55);
  applyMat(plate, softEmissive(0.96, 0.94, 0.9));
  root.addChild(plate);
  const rim = new Entity('Rim');
  rim.addComponent('render', { type: 'cylinder' });
  rim.setLocalScale(0.58, 0.03, 0.58);
  rim.setLocalPosition(0, 0.02, 0);
  applyMat(rim, softEmissive(0.9, 0.88, 0.84));
  root.addChild(rim);
  // Food mound
  const food = new Entity('Food');
  food.addComponent('render', { type: 'sphere' });
  food.setLocalScale(0.22, 0.12, 0.22);
  food.setLocalPosition(0, 0.08, 0);
  applyMat(food, softEmissive(0.85, 0.4, 0.28));
  root.addChild(food);

  const silver = softEmissive(0.78, 0.8, 0.85);
  // Fork (left)
  const fork = new Entity('Fork');
  fork.setLocalPosition(-0.42, 0.06, 0);
  fork.setLocalEulerAngles(0, 0, 12);
  root.addChild(fork);
  const forkHandle = new Entity('Handle');
  forkHandle.addComponent('render', { type: 'box' });
  forkHandle.setLocalScale(0.06, 0.04, 0.38);
  forkHandle.setLocalPosition(0, 0, 0.05);
  applyMat(forkHandle, silver);
  fork.addChild(forkHandle);
  for (let i = 0; i < 3; i++) {
    const tine = new Entity(`Tine_${i}`);
    tine.addComponent('render', { type: 'box' });
    tine.setLocalScale(0.035, 0.035, 0.16);
    tine.setLocalPosition(-0.05 + i * 0.05, 0, -0.2);
    applyMat(tine, silver);
    fork.addChild(tine);
  }
  // Knife (right)
  const knife = new Entity('Knife');
  knife.setLocalPosition(0.42, 0.06, 0);
  knife.setLocalEulerAngles(0, 0, -12);
  root.addChild(knife);
  const knifeHandle = new Entity('KHandle');
  knifeHandle.addComponent('render', { type: 'box' });
  knifeHandle.setLocalScale(0.07, 0.04, 0.22);
  knifeHandle.setLocalPosition(0, 0, 0.12);
  applyMat(knifeHandle, softEmissive(0.45, 0.28, 0.16));
  knife.addChild(knifeHandle);
  const blade = new Entity('Blade');
  blade.addComponent('render', { type: 'box' });
  blade.setLocalScale(0.05, 0.02, 0.32);
  blade.setLocalPosition(0, 0, -0.12);
  applyMat(blade, silver);
  knife.addChild(blade);

  return root;
}

/** Roof topper for café shed — tall drink cup with straw. */
function makeDrinkWithStraw() {
  const root = new Entity('DrinkStrawTopper');
  // Cup body
  const cup = new Entity('Cup');
  cup.addComponent('render', { type: 'cylinder' });
  cup.setLocalScale(0.32, 0.42, 0.32);
  cup.setLocalPosition(0, 0.22, 0);
  applyMat(cup, softEmissive(0.95, 0.55, 0.7));
  root.addChild(cup);
  // Lid
  const lid = new Entity('Lid');
  lid.addComponent('render', { type: 'cylinder' });
  lid.setLocalScale(0.34, 0.06, 0.34);
  lid.setLocalPosition(0, 0.46, 0);
  applyMat(lid, softEmissive(0.98, 0.95, 0.92));
  root.addChild(lid);
  // Dome tip
  const dome = new Entity('Dome');
  dome.addComponent('render', { type: 'sphere' });
  dome.setLocalScale(0.28, 0.12, 0.28);
  dome.setLocalPosition(0, 0.52, 0);
  applyMat(dome, softEmissive(0.98, 0.95, 0.92));
  root.addChild(dome);
  // Drink liquid peek
  const liquid = new Entity('Liquid');
  liquid.addComponent('render', { type: 'cylinder' });
  liquid.setLocalScale(0.28, 0.08, 0.28);
  liquid.setLocalPosition(0, 0.35, 0);
  applyMat(liquid, softEmissive(0.55, 0.85, 0.95));
  root.addChild(liquid);
  // Bent straw
  const strawA = new Entity('StrawBase');
  strawA.addComponent('render', { type: 'cylinder' });
  strawA.setLocalScale(0.045, 0.35, 0.045);
  strawA.setLocalPosition(0.08, 0.7, 0);
  applyMat(strawA, softEmissive(0.35, 0.85, 0.55));
  root.addChild(strawA);
  const strawB = new Entity('StrawBend');
  strawB.addComponent('render', { type: 'cylinder' });
  strawB.setLocalScale(0.04, 0.22, 0.04);
  strawB.setLocalPosition(0.18, 0.95, 0);
  strawB.setLocalEulerAngles(0, 0, 42);
  applyMat(strawB, softEmissive(0.95, 0.85, 0.3));
  root.addChild(strawB);
  // Tiny ice cubes
  for (let i = 0; i < 2; i++) {
    const ice = new Entity(`Ice_${i}`);
    ice.addComponent('render', { type: 'box' });
    ice.setLocalScale(0.08, 0.08, 0.08);
    ice.setLocalPosition(-0.08 + i * 0.12, 0.42, 0.06);
    applyMat(ice, softEmissive(0.9, 0.95, 1.0));
    root.addChild(ice);
  }
  return root;
}

/** Roof topper for toy shed — soft teddy bear. */
function makeTeddyBear() {
  const root = new Entity('TeddyBearTopper');
  const fur = softEmissive(0.72, 0.48, 0.28);
  const belly = softEmissive(0.92, 0.82, 0.65);
  const snout = softEmissive(0.88, 0.75, 0.55);
  const ink = softEmissive(0.15, 0.1, 0.08);

  const body = new Entity('Body');
  body.addComponent('render', { type: 'sphere' });
  body.setLocalScale(0.55, 0.5, 0.48);
  body.setLocalPosition(0, 0.35, 0);
  applyMat(body, fur);
  root.addChild(body);

  const tum = new Entity('Belly');
  tum.addComponent('render', { type: 'sphere' });
  tum.setLocalScale(0.35, 0.32, 0.2);
  tum.setLocalPosition(0, 0.32, 0.2);
  applyMat(tum, belly);
  root.addChild(tum);

  const head = new Entity('Head');
  head.addComponent('render', { type: 'sphere' });
  head.setLocalScale(0.42, 0.4, 0.4);
  head.setLocalPosition(0, 0.78, 0.05);
  applyMat(head, fur);
  root.addChild(head);

  const muzzle = new Entity('Muzzle');
  muzzle.addComponent('render', { type: 'sphere' });
  muzzle.setLocalScale(0.22, 0.16, 0.18);
  muzzle.setLocalPosition(0, 0.7, 0.22);
  applyMat(muzzle, snout);
  root.addChild(muzzle);

  const nose = new Entity('Nose');
  nose.addComponent('render', { type: 'sphere' });
  nose.setLocalScale(0.08, 0.06, 0.06);
  nose.setLocalPosition(0, 0.74, 0.32);
  applyMat(nose, ink);
  root.addChild(nose);

  for (const side of [-1, 1] as const) {
    const ear = new Entity(`Ear_${side}`);
    ear.addComponent('render', { type: 'sphere' });
    ear.setLocalScale(0.16, 0.16, 0.1);
    ear.setLocalPosition(side * 0.28, 0.98, 0);
    applyMat(ear, fur);
    root.addChild(ear);
    const inner = new Entity('Inner');
    inner.addComponent('render', { type: 'sphere' });
    inner.setLocalScale(0.09, 0.09, 0.06);
    inner.setLocalPosition(side * 0.28, 0.98, 0.04);
    applyMat(inner, snout);
    root.addChild(inner);

    const eye = new Entity(`Eye_${side}`);
    eye.addComponent('render', { type: 'sphere' });
    eye.setLocalScale(0.07, 0.08, 0.06);
    eye.setLocalPosition(side * 0.12, 0.82, 0.22);
    applyMat(eye, ink);
    root.addChild(eye);

    const arm = new Entity(`Arm_${side}`);
    arm.addComponent('render', { type: 'sphere' });
    arm.setLocalScale(0.18, 0.28, 0.16);
    arm.setLocalPosition(side * 0.38, 0.38, 0.05);
    arm.setLocalEulerAngles(0, 0, side * -25);
    applyMat(arm, fur);
    root.addChild(arm);

    const leg = new Entity(`Leg_${side}`);
    leg.addComponent('render', { type: 'sphere' });
    leg.setLocalScale(0.2, 0.22, 0.22);
    leg.setLocalPosition(side * 0.18, 0.12, 0.05);
    applyMat(leg, fur);
    root.addChild(leg);
  }

  // Tiny red bow
  const bow = new Entity('Bow');
  bow.addComponent('render', { type: 'sphere' });
  bow.setLocalScale(0.14, 0.1, 0.08);
  bow.setLocalPosition(0, 0.55, 0.22);
  applyMat(bow, softEmissive(0.9, 0.25, 0.3));
  root.addChild(bow);

  return root;
}

function makeCoffeeCup(seed: number) {
  const root = new Entity(`CoffeeCup_${seed}`);
  root.setLocalPosition(0, -0.55, 0);
  const cup = new Entity('Cup');
  cup.addComponent('render', { type: 'cylinder' });
  cup.setLocalScale(0.16, 0.16, 0.16);
  applyMat(cup, softEmissive(0.95, 0.92, 0.88));
  root.addChild(cup);
  const coffee = new Entity('Coffee');
  coffee.addComponent('render', { type: 'cylinder' });
  coffee.setLocalScale(0.13, 0.04, 0.13);
  coffee.setLocalPosition(0, 0.1, 0);
  applyMat(coffee, softEmissive(0.35, 0.22, 0.14));
  root.addChild(coffee);
  const steam = new Entity('Steam');
  steam.addComponent('render', { type: 'sphere' });
  steam.setLocalScale(0.08, 0.12, 0.08);
  steam.setLocalPosition(0, 0.22, 0);
  applyMat(steam, softEmissive(0.92, 0.92, 0.9));
  root.addChild(steam);
  return root;
}

function makeHangingToy(seed: number, col: [number, number, number]) {
  const root = new Entity(`HangToy_${seed}`);
  root.setLocalPosition(0, -0.55, 0);
  const body = new Entity('Body');
  body.addComponent('render', { type: seed % 3 === 0 ? 'sphere' : seed % 3 === 1 ? 'box' : 'cylinder' });
  body.setLocalScale(0.26, 0.26, 0.26);
  applyMat(body, softEmissive(...col));
  root.addChild(body);
  if (seed % 2 === 0) {
    const eye = new Entity('Eye');
    eye.addComponent('render', { type: 'sphere' });
    eye.setLocalScale(0.06, 0.06, 0.06);
    eye.setLocalPosition(0.05, 0.05, 0.12);
    applyMat(eye, softEmissive(0.15, 0.12, 0.1));
    root.addChild(eye);
  }
  return root;
}

function makeProduceSack(seed: number) {
  const root = new Entity(`Sack_${seed}`);
  root.setLocalPosition(0, -0.45, 0);
  const bag = new Entity('Bag');
  bag.addComponent('render', { type: 'sphere' });
  bag.setLocalScale(0.28, 0.32, 0.28);
  applyMat(bag, softEmissive(0.7, 0.58, 0.35));
  root.addChild(bag);
  const top = new Entity('Tie');
  top.addComponent('render', { type: 'cylinder' });
  top.setLocalScale(0.1, 0.08, 0.1);
  top.setLocalPosition(0, 0.18, 0);
  applyMat(top, softEmissive(0.4, 0.3, 0.18));
  root.addChild(top);
  return root;
}

function makeMarketCrate(seed: number) {
  const root = new Entity(`MarketCrate_${seed}`);
  const box = new Entity('Box');
  box.addComponent('render', { type: 'box' });
  box.setLocalScale(0.4, 0.28, 0.35);
  applyMat(box, softEmissive(0.55, 0.38, 0.22));
  root.addChild(box);
  const produceCols: Array<[number, number, number]> = [
    [0.9, 0.35, 0.25],
    [0.95, 0.75, 0.2],
    [0.45, 0.75, 0.35],
    [0.85, 0.5, 0.7],
  ];
  const col = produceCols[seed % produceCols.length]!;
  for (let i = 0; i < 3; i++) {
    const fruit = new Entity(`Fruit_${i}`);
    fruit.addComponent('render', { type: 'sphere' });
    fruit.setLocalScale(0.12, 0.12, 0.12);
    fruit.setLocalPosition(-0.1 + i * 0.1, 0.18, (i % 2) * 0.06 - 0.03);
    applyMat(fruit, softEmissive(...col));
    root.addChild(fruit);
  }
  return root;
}

export async function dressShopExterior(
  lib: AssetLibrary,
  parent: Entity,
  style: ShopStyle,
  x: number,
  z: number,
  preview: boolean,
  app?: Application,
): Promise<Entity> {
  const group = new Entity(preview ? 'ShopPreviewYard' : `ShopYard_${style}_${Math.floor(x)}`);
  group.setPosition(x, preview ? 0.08 : 0, z);
  parent.addChild(group);
  const lite = isLitePlay();

  const place = async (
    url: string,
    name: string,
    local: [number, number, number],
    rot = 0,
    sc: number | [number, number, number] = 1,
  ) => {
    const ent = await lib.spawn(url, name, [0, 0, 0], { parent: group, rotationY: rot, scale: sc });
    if (ent) ent.setLocalPosition(local[0], local[1], local[2]);
    return ent;
  };

  const pad = new Entity('ShopPad');
  pad.addComponent('render', { type: 'box' });
  pad.setLocalScale(6.8, 0.05, 4.8);
  pad.setLocalPosition(0, 0.025, 1.2);
  const padCol = yardPadColor(style);
  applyMat(
    pad,
    style === 'bookshop' || style === 'restaurant' || style === 'general'
      ? solid(...padCol)
      : softEmissive(...padCol),
  );
  group.addChild(pad);

  if (preview) {
    const shell = new Entity('PrevShell');
    shell.addComponent('render', { type: 'box' });
    shell.setLocalScale(4.2, 2.5, 3.6);
    shell.setLocalPosition(0, 1.3, -0.4);
    applyMat(shell, softEmissive(...previewShellColor(style)));
    group.addChild(shell);
    paintShopBuilding(group, style, 4, 4);
    if (app) hangCuteShopSign(app, group, style, 4);
  }

  if (style === 'bakery') {
    await place(F('tableRound'), 'T', [2.2, 0, 2.0], 0, 0.145);
    await place(F('chair'), 'A', [2.75, 0, 2.35], -30, 0.14);
    await place(F('chair'), 'B', [1.65, 0, 2.45], 22, 0.14);
    await place(P('lantern'), 'L', [2.9, 0, 0.2], 0, 1.1);
    makeGlassCakeShed(group, -1.6, 0, 2.35, 1.15);
    for (const [bx, bz, col] of [
      [2.6, 0.8, [0.98, 0.65, 0.8]],
      [-2.9, 0.2, [0.6, 0.78, 0.98]],
    ] as Array<[number, number, [number, number, number]]>) {
      const balloon = new Entity('CuteOrb');
      balloon.addComponent('render', { type: 'sphere' });
      balloon.setLocalScale(0.35, 0.4, 0.35);
      balloon.setLocalPosition(bx, 1.5, bz);
      applyMat(balloon, softEmissive(...col));
      group.addChild(balloon);
    }
  } else if (style === 'flower') {
    await place(N('Flower_3_Group'), 'A', [-3.2, 0, 2.4], -12, 1.2);
    await place(N('Flower_4_Group'), 'B', [3.2, 0, 2.5], 18, 1.15);
    await place(F('bench'), 'Seat', [-3.0, 0, 1.0], 70, 0.14);
    await place(P('lantern'), 'L', [3.1, 0, 0.8], 0, 1.05);
    makeGlassBloomShed(group, 3.4, 0, 1.6, 1.2);
  } else if (style === 'bookshop') {
    await place(F('loungeChair'), 'Chair', [2.6, 0, 2.4], -22, 0.14);
    await place(F('lampRoundFloor'), 'Lamp', [2.0, 0, 1.5], 0, 0.13);
    await place(P('lantern'), 'L', [3.0, 0, 0.2], 0, 1.05);
    makeGiantBookShed(group, -2.4, 0, -2.2, 1.35);
  } else if (style === 'restaurant') {
    await place(F('tableCloth'), 'OutA', [-2.2, 0, 2.2], 0, 0.14);
    await place(F('chair'), 'CA', [-2.2, 0, 2.85], 180, 0.14);
    await place(F('chair'), 'CB', [-2.2, 0, 1.55], 0, 0.14);
    await place(F('tableCloth'), 'OutB', [2.4, 0, 2.35], 12, 0.14);
    await place(F('chair'), 'CC', [2.4, 0, 3.0], 180, 0.14);
    await place(F('chair'), 'CD', [2.4, 0, 1.7], 0, 0.14);
    await place(P('lantern'), 'L1', [-3.0, 0, 0.4], 0, 1.05);
    await place(P('lantern'), 'L2', [3.0, 0, 0.4], 0, 1.05);
    // Amber dining pavilion shed — signature restaurant look
    makeDiningLanternShed(group, -2.6, 0, -2.0, 1.2);
  } else if (style === 'cafe') {
    await place(F('tableRound'), 'Patio', [2.2, 0, 2.1], 0, 0.14);
    await place(F('chair'), 'A', [2.7, 0, 2.5], -25, 0.13);
    await place(F('chair'), 'B', [1.7, 0, 2.55], 20, 0.13);
    await place(F('tableRound'), 'Patio2', [-2.3, 0, 2.2], 15, 0.13);
    await place(F('chair'), 'C', [-2.7, 0, 2.6], 30, 0.12);
    await place(F('pottedPlant'), 'Herb', [-3.0, 0, 1.0], 0, 0.14);
    await place(P('lantern'), 'L', [2.9, 0, 0.3], 0, 1.05);
    // Mint coffee glass shed
    makeCoffeeGlassShed(group, -2.5, 0, -2.1, 1.15);
  } else if (style === 'toystore') {
    await place(F('bench'), 'Play', [0.2, 0, 2.5], 0, 0.14);
    await place(V('Prop_Crate'), 'Toys', [2.5, 0, 1.9], 15, 0.55);
    await place(V('Prop_Crate'), 'Toys2', [-2.6, 0, 2.0], -10, 0.5);
    await place(P('lantern'), 'L', [2.8, 0, 0.2], 0, 1.05);
    for (const [bx, bz, col] of [
      [2.5, 0.6, [0.95, 0.45, 0.35]],
      [-2.7, 0.5, [0.4, 0.6, 0.95]],
      [0.3, 0.8, [0.95, 0.85, 0.3]],
    ] as Array<[number, number, [number, number, number]]>) {
      const balloon = new Entity('ToyOrb');
      balloon.addComponent('render', { type: 'sphere' });
      balloon.setLocalScale(0.32, 0.36, 0.32);
      balloon.setLocalPosition(bx, 1.45, bz);
      applyMat(balloon, softEmissive(...col));
      group.addChild(balloon);
    }
    // Rainbow block toy shed
    makeToyBlockShed(group, -2.5, 0, -2.0, 1.15);
  } else if (style === 'general') {
    await place(V('Prop_Crate'), 'C1', [-2.5, 0, 2.1], 8, 0.55);
    await place(V('Prop_Crate'), 'C2', [-1.6, 0, 2.4], -12, 0.48);
    await place(V('Prop_Crate'), 'C3', [2.4, 0, 2.2], 18, 0.52);
    await place(V('Prop_Crate'), 'C4', [1.6, 0, 2.5], -6, 0.45);
    await place(F('bench'), 'Seat', [0.2, 0, 2.6], 0, 0.14);
    await place(P('lantern'), 'L', [3.0, 0, 0.3], 0, 1.05);
    // Market stall shed with canopy + produce
    makeMarketStallShed(group, -2.55, 0, -2.0, 1.15);
  }

  if (!lite && !preview) {
    const glow = new Entity('YardGlow');
    const g = yardGlowColor(style);
    glow.addComponent('light', {
      type: 'point',
      color: new Color(g[0], g[1], g[2]),
      intensity: 0.55,
      range: 6,
      castShadows: false,
    });
    glow.setLocalPosition(0, 1.4, 0.6);
    group.addChild(glow);
  }

  return group;
}

/** Big readable street board for every shop style. */
export function hangCuteShopSign(app: Application, house: Entity, style: ShopStyle, widthCells: number) {
  const midX = Math.floor(widthCells / 2) * CELL;
  const meta = shopSignMeta(style);

  const root = new Entity('ShopNameBoard');
  root.setLocalPosition(midX, 3.05, style === 'flower' ? -3.6 : -2.95);
  house.addChild(root);

  for (const ox of [-1.7, 1.7]) {
    const post = new Entity('Post');
    post.addComponent('render', { type: 'cylinder' });
    post.setLocalScale(0.1, 1.35, 0.1);
    post.setLocalPosition(ox, 0.15, 0);
    applyMat(
      post,
      style === 'bookshop' || style === 'restaurant' || style === 'general'
        ? solid(...meta.post)
        : softEmissive(...meta.post),
    );
    root.addChild(post);
  }

  const board = new Entity('Board');
  board.addComponent('render', { type: 'box' });
  board.setLocalScale(3.9, 1.8, 0.16);
  board.setLocalPosition(0, 0.1, 0);
  applyMat(
    board,
    style === 'bookshop'
      ? solid(...meta.board)
      : softEmissive(...meta.board),
  );
  root.addChild(board);

  if (style === 'flower') {
    for (const [ox, oy] of [
      [-1.7, 0.75],
      [1.7, 0.75],
      [-1.7, -0.55],
      [1.7, -0.55],
    ] as Array<[number, number]>) {
      const bloom = makeBloom(Math.abs(ox * 10 + oy * 3) | 0);
      bloom.setLocalPosition(ox, oy, -0.2);
      bloom.setLocalScale(0.7, 0.7, 0.7);
      root.addChild(bloom);
    }
  }

  const face = new Entity('Face');
  face.addComponent('render', { type: 'box' });
  face.setLocalScale(3.6, 1.55, 0.06);
  face.setLocalPosition(0, 0.1, -0.12);
  face.setLocalEulerAngles(0, 180, 0);
  applyMat(face, makeSign(app, meta.title, meta.sub, meta.ink, meta.wood, meta.theme));
  root.addChild(face);
}

function makeSign(
  app: Application,
  title: string,
  sub: string,
  ink: string,
  wood: string,
  theme: 'plain' | 'bakery' | 'florist' | 'restaurant' | 'cafe' | 'toy' | 'general' = 'plain',
) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 768, 384);
  if (theme === 'bakery') {
    g.addColorStop(0, '#f7a8c8');
    g.addColorStop(0.5, '#c45a8a');
    g.addColorStop(1, '#7eb6ef');
  } else if (theme === 'florist') {
    g.addColorStop(0, '#c8e8a8');
    g.addColorStop(0.45, '#5a9a62');
    g.addColorStop(1, '#e890a8');
  } else if (theme === 'restaurant') {
    g.addColorStop(0, '#e87850');
    g.addColorStop(0.5, '#8a3428');
    g.addColorStop(1, '#c45a3a');
  } else if (theme === 'cafe') {
    g.addColorStop(0, '#d8f0e0');
    g.addColorStop(0.5, '#6aaa88');
    g.addColorStop(1, '#4a6b58');
  } else if (theme === 'toy') {
    g.addColorStop(0, '#f0c050');
    g.addColorStop(0.5, '#e87840');
    g.addColorStop(1, '#5a8ae8');
  } else if (theme === 'general') {
    g.addColorStop(0, '#88b878');
    g.addColorStop(0.5, '#3d6b45');
    g.addColorStop(1, '#2f5a38');
  } else {
    g.addColorStop(0, wood);
    g.addColorStop(1, '#1a1008');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 384);
  ctx.strokeStyle =
    theme === 'bakery'
      ? '#fff0f8'
      : theme === 'florist'
        ? '#fff4e8'
        : theme === 'toy'
          ? '#fff8e0'
          : '#e8c48a';
  ctx.lineWidth = 16;
  ctx.strokeRect(18, 18, 732, 348);
  if (theme === 'bakery') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(60 + i * 55, 50 + (i % 3) * 20, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'florist') {
    const petals = ['#ffe0ec', '#fff0c8', '#d8f0ff', '#e8ffd0', '#f0d8ff'];
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = petals[i % petals.length]!;
      ctx.beginPath();
      ctx.arc(55 + i * 48, 48 + (i % 4) * 18, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'toy') {
    const dots = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c'];
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = dots[i % dots.length]!;
      ctx.beginPath();
      ctx.arc(70 + i * 65, 52 + (i % 2) * 22, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = title.length > 8 ? 'bold 88px Georgia, serif' : 'bold 110px Georgia, serif';
  ctx.fillText(title, 384, 175);
  ctx.font = '36px Georgia, serif';
  ctx.fillStyle = 'rgba(255,248,240,0.95)';
  ctx.fillText(sub, 384, 270);

  const tex = new Texture(app.graphicsDevice, {
    width: 768,
    height: 384,
    format: PIXELFORMAT_RGBA8,
    magFilter: FILTER_LINEAR,
    minFilter: FILTER_LINEAR,
    addressU: ADDRESS_CLAMP_TO_EDGE,
    addressV: ADDRESS_CLAMP_TO_EDGE,
  });
  tex.setSource(c);
  const mat = new StandardMaterial();
  mat.diffuseMap = tex;
  mat.emissiveMap = tex;
  mat.emissive = new Color(0.5, 0.45, 0.35);
  mat.useLighting = false;
  mat.blendType = BLEND_NORMAL;
  mat.update();
  return mat;
}

function awningColor(style: ShopStyle): [number, number, number] {
  if (style === 'flower') return [0.82, 0.58, 0.68];
  if (style === 'restaurant') return [0.85, 0.3, 0.22];
  if (style === 'cafe') return [0.7, 0.85, 0.75];
  if (style === 'toystore') return [0.95, 0.7, 0.25];
  if (style === 'general') return [0.35, 0.55, 0.38];
  return [0.42, 0.4, 0.55];
}
function awningStripe(style: ShopStyle): [number, number, number] {
  if (style === 'flower') return [0.62, 0.78, 0.62];
  if (style === 'restaurant') return [0.95, 0.88, 0.78];
  if (style === 'cafe') return [0.92, 0.95, 0.9];
  if (style === 'toystore') return [0.4, 0.55, 0.9];
  if (style === 'general') return [0.9, 0.88, 0.72];
  return [0.82, 0.74, 0.55];
}

function tintTree(root: Entity, pick: (name: string) => readonly [number, number, number]) {
  const stack: Entity[] = [root];
  while (stack.length) {
    const cur = stack.pop()!;
    try {
      const mis = cur.render?.meshInstances;
      if (mis?.length) {
        const [r, g, b] = pick(cur.name || '');
        for (const mi of mis) {
          const src = mi.material as StandardMaterial | null;
          if (!src || typeof (src as StandardMaterial).clone !== 'function') continue;
          const m = src.clone() as StandardMaterial;
          m.diffuse = new Color(r, g, b);
          m.update();
          mi.material = m;
        }
      }
    } catch {
      /* skip bad mesh */
    }
    for (const c of cur.children) stack.push(c as Entity);
  }
}

function solid(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.useLighting = false;
  m.update();
  return m;
}

function softEmissive(r: number, g: number, b: number) {
  const m = new StandardMaterial();
  m.diffuse = new Color(r, g, b);
  m.emissive = new Color(r * 0.45, g * 0.45, b * 0.4);
  m.emissiveIntensity = 0.55;
  m.useLighting = false;
  m.update();
  return m;
}

function applyMat(ent: Entity, mat: StandardMaterial) {
  const mi = ent.render?.meshInstances?.[0];
  if (mi) mi.material = mat;
}
