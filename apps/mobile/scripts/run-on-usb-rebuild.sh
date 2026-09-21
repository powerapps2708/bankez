#!/usr/bin/env bash
# Full native rebuild + install (slow Gradle). Prefer npm run usb:app for day-to-day testing.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
MOBILE="$ROOT/apps/mobile"
ADV="$ROOT/apps/playcanvas-adventure"
ADV_PORT="${ADV_PORT:-5179}"
METRO_PORT="${METRO_PORT:-8081}"
API_PORT="${API_PORT:-3000}"

echo "==> adb…"
adb start-server >/dev/null 2>&1 || true
adb wait-for-device
echo "    device: $(adb shell getprop ro.product.model | tr -d '\r')"

echo "==> Wonderland preview…"
cd "$ADV"
if ! curl -fsS "http://127.0.0.1:${ADV_PORT}/" >/dev/null 2>&1; then
  npm run build
  fuser -k "${ADV_PORT}/tcp" 2>/dev/null || true
  sleep 1
  npx vite preview --host 0.0.0.0 --port "$ADV_PORT" >/tmp/wonderrank-adv-preview.log 2>&1 &
  sleep 2
fi

adb reverse "tcp:${ADV_PORT}" "tcp:${ADV_PORT}"
adb reverse "tcp:${METRO_PORT}" "tcp:${METRO_PORT}"
adb reverse "tcp:${API_PORT}" "tcp:${API_PORT}"

cd "$MOBILE"
if grep -q '^EXPO_PUBLIC_ADVENTURE_URL=' .env 2>/dev/null; then
  sed -i "s|^EXPO_PUBLIC_ADVENTURE_URL=.*|EXPO_PUBLIC_ADVENTURE_URL=\"http://127.0.0.1:${ADV_PORT}/\"|" .env
else
  echo "EXPO_PUBLIC_ADVENTURE_URL=\"http://127.0.0.1:${ADV_PORT}/\"" >> .env
fi

export EXPO_PUBLIC_ADVENTURE_URL="http://127.0.0.1:${ADV_PORT}/"
echo "==> Full rebuild (Gradle) — this can take many minutes…"
npx expo run:android --device --port "$METRO_PORT"
