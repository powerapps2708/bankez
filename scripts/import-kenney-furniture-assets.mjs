#!/usr/bin/env node
/**
 * Imports Kenney Furniture Kit (CC0) — isometric sprites for mobile + FBX for Unity.
 * Run: npm run import:furniture-assets
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const ZIP = join(ROOT, '.asset-cache/furniture-kit.zip');
const ZIP_URL = 'https://opengameart.org/sites/default/files/kenney_furniturePack.zip';
const EXTRACT = join(ROOT, '.asset-cache/furniture-kit');
const MOBILE_BUILDINGS = join(ROOT, 'apps/mobile/assets/world/buildings');
const MOBILE_MANIFEST = join(ROOT, 'apps/mobile/assets/models/interior/manifest.json');
const UNITY_INTERIOR = join(ROOT, 'apps/unity/WonderRankGame/Assets/Environment/Models/Kenney/interior');
const REGISTRY_OUT = join(ROOT, 'apps/mobile/lib/interiorModelRegistry.ts');

/** Interior catalog slug → Kenney model basename (camelCase) + mobile PNG filename stem. */
const INTERIOR_MAP = [
  { slug: 'interior-welcome', kenney: 'rugSquare', png: 'int-welcome' },
  { slug: 'interior-bed', kenney: 'bedDouble', png: 'int-bed' },
  { slug: 'interior-desk', kenney: 'desk', png: 'int-desk' },
  { slug: 'interior-chair', kenney: 'chair', png: 'int-chair' },
  { slug: 'interior-rug', kenney: 'rugRectangle', png: 'int-rug' },
  { slug: 'interior-lamp', kenney: 'lampRoundTable', png: 'int-lamp' },
  { slug: 'interior-painting', kenney: 'books', png: 'int-painting' },
  { slug: 'interior-painting-gold', kenney: 'paneling', png: 'int-art-gold' },
  { slug: 'interior-painting-master', kenney: 'bookcaseClosedDoors', png: 'int-art-master' },
  { slug: 'interior-marble-floor', kenney: 'floorFull', png: 'int-marble' },
  { slug: 'interior-wood-floor', kenney: 'floorHalf', png: 'int-wood' },
  { slug: 'interior-bookshelf', kenney: 'bookcaseClosed', png: 'int-shelf' },
  { slug: 'interior-bookshelf-tall', kenney: 'bookcaseClosedWide', png: 'int-shelf-tall' },
  { slug: 'interior-plant', kenney: 'plantSmall1', png: 'int-plant' },
  { slug: 'interior-plant-lux', kenney: 'pottedPlant', png: 'int-palm' },
  { slug: 'interior-pet-cat', kenney: 'bear', png: 'int-cat' },
  { slug: 'interior-pet-dog', kenney: 'bear', png: 'int-dog' },
  { slug: 'interior-shop-counter', kenney: 'kitchenBar', png: 'int-counter' },
  { slug: 'interior-npc-greeter', kenney: 'chairDesk', png: 'int-npc' },
  { slug: 'interior-sofa', kenney: 'loungeSofa', png: 'int-sofa' },
  { slug: 'interior-tv', kenney: 'televisionModern', png: 'int-tv' },
  { slug: 'interior-trophy-case', kenney: 'cabinetTelevision', png: 'int-trophy' },
  { slug: 'interior-chandelier', kenney: 'lampSquareCeiling', png: 'int-chandelier' },
];

async function downloadZip() {
  if (existsSync(ZIP)) return;
  mkdirSync(dirname(ZIP), { recursive: true });
  console.log('→ Downloading Kenney Furniture Kit…');
  const res = await fetch(ZIP_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading furniture kit`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(ZIP, buf);
}

function extractZip() {
  mkdirSync(EXTRACT, { recursive: true });
  execSync(`unzip -o -q "${ZIP}" -d "${EXTRACT}"`, { stdio: 'pipe' });
}

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else copyFileSync(from, to);
  }
}

function main() {
  if (!existsSync(ZIP)) {
    console.error('Missing furniture zip. Run with network or place at .asset-cache/furniture-kit.zip');
    process.exit(1);
  }

  extractZip();

  const isoDir = join(EXTRACT, 'Isometric');
  const modelsDir = join(EXTRACT, 'Models');
  mkdirSync(MOBILE_BUILDINGS, { recursive: true });
  mkdirSync(UNITY_INTERIOR, { recursive: true });

  const manifest = { items: {}, kenneyModels: {}, license: 'CC0 1.0 — Kenney.nl Furniture Kit' };
  let sprites = 0;
  let fbxCopied = 0;

  for (const entry of INTERIOR_MAP) {
    const isoSrc = join(isoDir, `${entry.kenney}_NE.png`);
    const isoDest = join(MOBILE_BUILDINGS, `${entry.png}.png`);
    if (existsSync(isoSrc)) {
      copyFileSync(isoSrc, isoDest);
      sprites++;
    } else {
      console.warn(`⚠ Missing isometric sprite: ${entry.kenney}_NE.png`);
    }

    const fbxSrc = join(modelsDir, `${entry.kenney}.fbx`);
    const fbxDest = join(UNITY_INTERIOR, `${entry.kenney}.fbx`);
    if (existsSync(fbxSrc)) {
      copyFileSync(fbxSrc, fbxDest);
      fbxCopied++;
    } else {
      console.warn(`⚠ Missing FBX: ${entry.kenney}.fbx`);
    }

    const modelGlb = `interior/${entry.kenney}.fbx`;
    manifest.items[entry.slug] = {
      modelGlb,
      kenneyModel: entry.kenney,
      sprite: `world/buildings/${entry.png}.png`,
    };
    manifest.kenneyModels[entry.kenney] = modelGlb;
  }

  // Copy all furniture FBX for Unity extras / future catalog expansion
  if (existsSync(modelsDir)) {
    for (const file of readdirSync(modelsDir)) {
      if (!file.toLowerCase().endsWith('.fbx')) continue;
      const dest = join(UNITY_INTERIOR, file);
      if (!existsSync(dest)) {
        copyFileSync(join(modelsDir, file), dest);
        fbxCopied++;
      }
    }
  }

  const texSrc = join(modelsDir, 'Textures');
  if (existsSync(texSrc)) {
    copyTree(texSrc, join(UNITY_INTERIOR, 'Textures'));
  }

  mkdirSync(dirname(MOBILE_MANIFEST), { recursive: true });
  writeFileSync(MOBILE_MANIFEST, JSON.stringify(manifest, null, 2));

  generateRegistry(manifest);

  console.log(`✓ Furniture import complete`);
  console.log(`  ${sprites} isometric sprites → ${MOBILE_BUILDINGS}`);
  console.log(`  ${fbxCopied} FBX models → ${UNITY_INTERIOR}`);
  console.log(`  manifest → ${MOBILE_MANIFEST}`);
}

function generateRegistry(manifest) {
  const lines = [
    '/** Auto-generated by scripts/import-kenney-furniture-assets.mjs */',
    'export const INTERIOR_MODEL_PATHS: Record<string, string> = {',
  ];
  for (const [slug, meta] of Object.entries(manifest.items)) {
    lines.push(`  '${slug}': '${meta.modelGlb}',`);
  }
  lines.push('};');
  lines.push('');
  lines.push('export function interiorModelPath(slug: string): string | undefined {');
  lines.push('  return INTERIOR_MODEL_PATHS[slug];');
  lines.push('}');
  writeFileSync(REGISTRY_OUT, lines.join('\n') + '\n');
  console.log(`  registry → ${REGISTRY_OUT}`);
}

main();
