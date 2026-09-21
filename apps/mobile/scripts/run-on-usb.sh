#!/usr/bin/env bash
# Fast path: start Wonderland + open the ALREADY-INSTALLED WonderRank app.
# Does NOT rebuild Android (no Gradle). For a full rebuild use: npm run usb:app:rebuild
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
MOBILE="$ROOT/apps/mobile"
ADV="$ROOT/apps/playcanvas-adventure"
ADV_PORT="${ADV_PORT:-5179}"
METRO_PORT="${METRO_PORT:-8081}"
API_PORT="${API_PORT:-3000}"
PKG="com.wonderrank.app"

echo "==> adb…"
adb start-server >/dev/null 2>&1 || true
if ! adb devices | awk 'NR>1 && $2=="device"{ok=1} END{exit !ok}'; then
  echo "Phone not ready. Unlock → Allow USB debugging → File transfer."
  adb devices -l
  exit 1
fi
echo "    device: $(adb shell getprop ro.product.model | tr -d '\r')"

if ! adb shell pm path "$PKG" >/dev/null 2>&1; then
  echo "WonderRank ($PKG) is not installed on this phone."
  echo "Install once with:  cd apps/mobile && npm run usb:app:rebuild"
  exit 1
fi

echo "==> Wonderland on :$ADV_PORT…"
cd "$ADV"
if ! curl -fsS "http://127.0.0.1:${ADV_PORT}/" >/dev/null 2>&1; then
  if [[ ! -f dist/index.html ]]; then
    npm run build
  fi
  fuser -k "${ADV_PORT}/tcp" 2>/dev/null || true
  sleep 1
  npx vite preview --host 0.0.0.0 --port "$ADV_PORT" >/tmp/wonderrank-adv-preview.log 2>&1 &
  for _ in $(seq 1 40); do
    curl -fsS "http://127.0.0.1:${ADV_PORT}/" >/dev/null 2>&1 && break
    sleep 0.25
  done
fi
printf '%s\n' '{"ready":true,"island":"bellwater"}' > "$ADV/dist/status.json" 2>/dev/null || true

echo "==> USB reverse…"
adb reverse "tcp:${ADV_PORT}" "tcp:${ADV_PORT}"
adb reverse "tcp:${METRO_PORT}" "tcp:${METRO_PORT}"
adb reverse "tcp:${API_PORT}" "tcp:${API_PORT}"
adb reverse --list || true

cd "$MOBILE"
if grep -q '^EXPO_PUBLIC_ADVENTURE_URL=' .env 2>/dev/null; then
  sed -i "s|^EXPO_PUBLIC_ADVENTURE_URL=.*|EXPO_PUBLIC_ADVENTURE_URL=\"http://127.0.0.1:${ADV_PORT}/\"|" .env
else
  echo "EXPO_PUBLIC_ADVENTURE_URL=\"http://127.0.0.1:${ADV_PORT}/\"" >> .env
fi

echo "==> Metro (dev JS) on :$METRO_PORT…"
# Restart metro so EXPO_PUBLIC_ADVENTURE_URL is picked up
fuser -k "${METRO_PORT}/tcp" 2>/dev/null || true
sleep 1
npx expo start --dev-client --port "$METRO_PORT" --clear >/tmp/wonderrank-metro.log 2>&1 &
METRO_PID=$!
for _ in $(seq 1 60); do
  curl -fsS "http://127.0.0.1:${METRO_PORT}/status" >/dev/null 2>&1 && break
  sleep 0.5
done

echo "==> Opening installed WonderRank…"
adb shell am force-stop "$PKG" >/dev/null 2>&1 || true
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1 \
  || adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$PKG/.MainActivity" >/dev/null 2>&1 \
  || adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER "$PKG" >/dev/null

echo ""
echo "✓ WonderRank should open on the phone (no Gradle rebuild)."
echo "  Wonderland: http://127.0.0.1:${ADV_PORT}/"
echo "  Metro log:  /tmp/wonderrank-metro.log"
echo "  Leave this terminal open. Ctrl+C stops Metro."
echo ""
wait "$METRO_PID"
