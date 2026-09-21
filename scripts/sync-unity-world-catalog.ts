#!/usr/bin/env npx tsx
/** Exports API world catalog JSON for Unity GameDatabase sync. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLD_CATALOG } from '../services/api/prisma/world-catalog.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(
  __dirname,
  '../apps/unity/WonderRankGame/Assets/StreamingAssets/world-catalog.json',
);

const entries = WORLD_CATALOG.filter(
  (e) => e.zone === 'land' || e.zone === 'arena' || e.zone === 'interior',
).map(
  (e) => ({
    slug: e.slug,
    name: e.name,
    category: e.category,
    zone: e.zone,
    coinPrice: e.coinPrice,
    unlockLevel: e.unlockLevel,
    assetKey: e.assetKey,
    modelGlb: e.modelGlb ?? '',
    width: e.width,
    height: e.height,
    hasInterior: Boolean(e.hasInterior),
  }),
);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ version: 1, entries }, null, 2));
console.log(`✓ world-catalog.json → ${OUT} (${entries.length} land+arena+interior entries)`);
