#!/usr/bin/env node
/**
 * Copies Kenney FBX + textures from .asset-cache into Unity project.
 * Run after: npm run import:world-assets
 * Then: npm run unity:import:kenney (Unity batchmode prefab build)
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CACHE = join(ROOT, '.asset-cache/city-suburban/Models/FBX format');
const UNITY_KENNEY = join(ROOT, 'apps/unity/WonderRankGame/Assets/Environment/Models/Kenney');
const TEXTURES_SRC = join(CACHE, 'Textures');
const TEXTURES_DST = join(UNITY_KENNEY, 'Textures');

function slugify(name) {
  return name.replace(/\.fbx$/i, '').toLowerCase();
}

function classify(slug) {
  if (/^building-type-/.test(slug)) return 'buildings';
  if (/tree|planter|bush|rock|flower|plant/.test(slug)) return 'nature';
  return 'props';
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
  if (!existsSync(CACHE)) {
    console.error('Missing Kenney cache. Run: npm run import:world-assets');
    process.exit(1);
  }

  const fbxFiles = readdirSync(CACHE).filter((f) => f.toLowerCase().endsWith('.fbx'));
  console.log(`→ Copying ${fbxFiles.length} Kenney FBX models to Unity…`);

  let copied = 0;
  for (const file of fbxFiles) {
    const slug = slugify(file);
    const sub = classify(slug);
    const destDir = join(UNITY_KENNEY, sub);
    mkdirSync(destDir, { recursive: true });
    const dest = join(destDir, file);
    if (!existsSync(dest)) {
      copyFileSync(join(CACHE, file), dest);
      copied++;
    }
  }

  if (existsSync(TEXTURES_SRC)) {
    copyTree(TEXTURES_SRC, TEXTURES_DST);
    console.log('→ Copied Kenney textures');
  }

  console.log(`✓ Unity Kenney models ready (${copied} new, ${fbxFiles.length} total)`);
  console.log(`  ${UNITY_KENNEY}`);
}

main();
