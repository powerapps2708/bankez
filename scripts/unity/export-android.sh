#!/usr/bin/env bash
# Export Unity Android library for Expo Dev Client embed.
# Requires Unity 2022.3+ with Android Build Support installed.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
UNITY_PROJECT="$ROOT/apps/unity/BankezGame"
OUT_DIR="$ROOT/packages/expo-bankez-unity/android/unityLibrary"
UNITY_BIN="${UNITY_BIN:-}"

if [[ -z "$UNITY_BIN" ]]; then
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

echo "Exported to $OUT_DIR — rebuild Dev Client: cd apps/mobile && npx expo run:android"
