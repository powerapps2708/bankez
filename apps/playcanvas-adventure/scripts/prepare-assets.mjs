#!/usr/bin/env node
/**
 * Rebuild public/assets/bellwater from unpacked Quaternius/Kenney sources in /tmp/bellwater-assets.
 * Run after downloading packs (see README). Not required for normal play if assets already exist.
 */
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const SRC = process.env.BELLWATER_ASSET_SRC || '/tmp/bellwater-assets';
if (!existsSync(`${SRC}/unpack/village`) || !existsSync(`${SRC}/unpack/nature`)) {
  console.error('Missing unpacked sources at', SRC);
  console.error('Download Medieval Village + Stylized Nature MegaKit (Standard) from OpenGameArt / Quaternius, unzip into unpack/village and unpack/nature.');
  process.exit(1);
}

execSync('bash scripts/copy-bellwater-assets.sh', {
  cwd: new URL('..', import.meta.url).pathname,
  stdio: 'inherit',
  env: { ...process.env, SRC },
});
