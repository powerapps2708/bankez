#!/usr/bin/env bash
# Verifies Android MVP prerequisites without running EAS cloud build.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "→ Checking Expo Android config…"
grep -q "com.wonderrank.app" "${ROOT}/apps/mobile/app.config.ts" && echo "  android package OK"

echo "→ Checking R3F renderer…"
grep -q "worldRenderer" "${ROOT}/apps/mobile/lib/worldRenderer.ts" && echo "  worldRenderer module OK"

echo "→ Checking EAS preview profile…"
test -f "${ROOT}/apps/mobile/eas.json" && echo "  eas.json present"

echo "→ Typecheck API…"
npm run typecheck --workspace=@wonderrank/api

echo ""
echo "Android MVP verify OK. For device test:"
echo "  npm run api              # terminal 1"
echo "  npm run mobile:android   # terminal 2"
echo ""
echo "For preview APK (requires EAS login):"
echo "  cd apps/mobile && npx eas-cli build -p android --profile preview"
