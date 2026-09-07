#!/usr/bin/env bash
# Export Unity Android library for Expo Dev Client embed.
# Requires Unity 2022.3+ with Android Build Support installed.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
UNITY_PROJECT="$ROOT/apps/unity/BankezGame"
OUT_DIR="$ROOT/packages/expo-bankez-unity/android/unityLibrary"
UNITY_BIN="${UNITY_BIN:-}"

if [[ -z "$UNITY_BIN" ]]; then
  for candidate in \
    "$HOME/Unity/Hub/Editor/"*/Editor/Unity \
    "/opt/Unity/Editor/Unity"; do
    if [[ -x "$candidate" ]]; then
      UNITY_BIN="$candidate"
      break
    fi
  done
fi

if [[ -z "$UNITY_BIN" || ! -x "$UNITY_BIN" ]]; then
  echo "Set UNITY_BIN to your Unity editor executable, e.g.:"
  echo '  export UNITY_BIN="/home/you/Unity/Hub/Editor/2022.3.62f1/Editor/Unity"'
  echo ""
  echo "Manual steps:"
  echo "  1. Open $UNITY_PROJECT in Unity Hub"
  echo "  2. File → Build Settings → Android → Export Project"
  echo "  3. Export to: $OUT_DIR"
  echo "  4. Rebuild Expo Dev Client APK"
  exit 1
fi

mkdir -p "$OUT_DIR"

echo "Staging Kenney suburban models…"
npm run import:kenney-unity --silent 2>/dev/null || node scripts/import-kenney-unity-assets.mjs

echo "Staging Kenney furniture (interior)…"
npm run import:furniture-assets --silent 2>/dev/null || node scripts/import-kenney-furniture-assets.mjs

echo "Syncing world catalog JSON…"
npx tsx scripts/sync-unity-world-catalog.ts

echo "Preparing Unity project (Kenney prefabs + GameDatabase + scene validation)..."
"$UNITY_BIN" \
  -batchmode \
  -nographics \
  -quit \
  -projectPath "$UNITY_PROJECT" \
  -executeMethod Bankez.Build.BankezPhase2Prepare.PrepareForExport \
  -logFile "$ROOT/apps/unity/last-prepare.log" \
  || {
    echo "Unity prepare failed. See apps/unity/last-prepare.log"
    exit 1
  }

echo "Exporting Android unityLibrary..."
"$UNITY_BIN" \
  -batchmode \
  -nographics \
  -quit \
  -projectPath "$UNITY_PROJECT" \
  -buildTarget Android \
  -executeMethod Bankez.Build.AndroidExporter.Export \
  -logFile "$ROOT/apps/unity/last-export.log" \
  || {
    echo "Unity export failed. Configure Bankez.Build.AndroidExporter in Unity first."
    echo "See apps/unity/README.md"
    exit 1
  }

bash "$ROOT/scripts/unity/patch-unity-library.sh"

echo "Exported to $OUT_DIR — rebuild Dev Client: cd apps/mobile && npx expo run:android"
