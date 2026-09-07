#!/usr/bin/env node
/**
 * Downloads CC0 Kenney packs and copies GLB/glTF models into apps/mobile/assets/models/.
 * License: CC0 1.0 — https://kenney.nl/assets
 * Run: node scripts/import-kenney-world-assets.mjs
 */
import { createWriteStream, existsSync, mkdirSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { execSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'apps/mobile/assets/models');
const TMP = join(ROOT, '.asset-cache');

const PACKS = [
  {
    name: 'city-suburban',
    url: 'https://opengameart.org/sites/default/files/kenney_city-kit-suburban_2.0.zip',
    license: 'CC0 1.0 — Kenney.nl City Kit Suburban',
  },
  {
    name: 'nature-kit',
    url: 'https://opengameart.org/sites/default/files/kenney_nature-kit.zip',
    license: 'CC0 1.0 — Kenney.nl Nature Kit',
  },
];

async function download(url, dest) {
  console.log(`→ Downloading ${basename(dest)}…`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  await pipeline(res.body, createWriteStream(dest));
}

function findModels(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) findModels(p, acc);
    else if (/\.(glb|gltf)$/i.test(name)) acc.push(p);
  }
  return acc;
}

function slugify(name) {
  return name.replace(/\.(glb|gltf)$/i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
}

async function main() {
  mkdirSync(TMP, { recursive: true });
  mkdirSync(join(OUT, 'buildings'), { recursive: true });
  mkdirSync(join(OUT, 'props'), { recursive: true });
  mkdirSync(join(OUT, 'nature'), { recursive: true });

  const manifest = { buildings: {}, props: {}, nature: {}, licenses: [] };

  for (const pack of PACKS) {
    const zipPath = join(TMP, `${pack.name}.zip`);
    if (!existsSync(zipPath)) {
      try {
        await download(pack.url, zipPath);
      } catch (err) {
        console.warn(`⚠ Skipped ${pack.name}: ${err.message}`);
        continue;
      }
    }

    const extractDir = join(TMP, pack.name);
    mkdirSync(extractDir, { recursive: true });
    try {
      execSync(`unzip -o -q "${zipPath}" -d "${extractDir}"`, { stdio: 'pipe' });
    } catch {
      console.warn(`⚠ unzip failed for ${pack.name}`);
      continue;
    }

    manifest.licenses.push(pack.license);
    const models = findModels(extractDir);
    console.log(`  Found ${models.length} models in ${pack.name}`);

    for (const src of models) {
      const slug = slugify(basename(src));
      const ext = extname(src).toLowerCase();
      const sub =
        pack.name.includes('nature') || /tree|bush|rock|flower|plant/i.test(slug)
          ? 'nature'
          : /fence|bench|lamp|path|driveway|detail/i.test(slug)
            ? 'props'
            : 'buildings';
      const destName = `${slug}${ext === '.gltf' ? '.gltf' : '.glb'}`;
      const dest = join(OUT, sub, destName);
      if (!existsSync(dest)) copyFileSync(src, dest);
      manifest[sub][slug] = `${sub}/${destName}`;
    }
  }

  const manifestPath = join(OUT, 'manifest.json');
  const { writeFileSync } = await import('node:fs');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`\n✓ Asset manifest → ${manifestPath}`);
  console.log(`  buildings: ${Object.keys(manifest.buildings).length}`);
  console.log(`  props: ${Object.keys(manifest.props).length}`);
  console.log(`  nature: ${Object.keys(manifest.nature).length}`);
}

main().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
