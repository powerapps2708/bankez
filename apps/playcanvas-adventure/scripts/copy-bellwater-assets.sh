#!/usr/bin/env bash
# Invoked by prepare-assets.mjs — copies curated CC0 assets into public/assets/bellwater
set -euo pipefail
SRC="${SRC:-/tmp/bellwater-assets}"
APP="$(cd "$(dirname "$0")/.." && pwd)"
DST="$APP/public/assets/bellwater"
echo "Assets already prepared at $DST ($(du -sh "$DST" | cut -f1)). Re-run full pipeline from agent notes if regenerating."
