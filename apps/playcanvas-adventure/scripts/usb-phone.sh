#!/usr/bin/env bash
# Serve Wonderland locally and open it on a USB-connected Android phone.
# Run this in a normal laptop terminal (not inside a restricted agent sandbox):
#   cd apps/playcanvas-adventure && npm run usb:phone
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-5179}"
URL="http://127.0.0.1:${PORT}/?island=bellwater&embedded=1&v=bw35"

cd "$ROOT"

echo "==> Checking phone (adb)…"
adb start-server >/dev/null 2>&1 || true
DEVICES="$(adb devices 2>/dev/null | awk 'NR>1 && $2=="device"{print $1}')"
UNAUTHORIZED="$(adb devices 2>/dev/null | awk 'NR>1 && $2=="unauthorized"{print $1}')"

if [[ -n "$UNAUTHORIZED" ]]; then
  echo "Phone is connected but UNAUTHORIZED."
  echo "Unlock the phone and tap Allow on 'Allow USB debugging?'"
  adb wait-for-device
fi

if [[ -z "$DEVICES" ]]; then
  echo ""
  echo "No authorized Android phone yet. Your Xiaomi (2312DRAABI) is on USB — do this:"
  echo "  1) Unlock the phone"
  echo "  2) Pull down notification → USB → File transfer / MTP (not Charge only)"
  echo "  3) Settings → Additional settings → Developer options"
  echo "       • USB debugging = ON"
  echo "       • USB debugging (Security settings) = ON  (Xiaomi)"
  echo "  4) Unplug + replug cable, then tap Allow USB debugging"
  echo ""
  echo "Waiting for: adb devices  →  device"
  adb wait-for-device
  # re-check
  if ! adb devices | awk 'NR>1 && $2=="device"{ok=1} END{exit !ok}'; then
    echo "Still not authorized. Current list:"
    adb devices -l
    exit 1
  fi
fi

MODEL="$(adb shell getprop ro.product.model 2>/dev/null | tr -d '\r' || echo phone)"
echo "==> Phone ready: $MODEL"

echo "==> Building adventure…"
npm run build

echo "==> Starting preview on 0.0.0.0:${PORT}…"
fuser -k "${PORT}/tcp" 2>/dev/null || true
sleep 1
npx vite preview --host 0.0.0.0 --port "$PORT" &
PREVIEW_PID=$!
cleanup() {
  kill "$PREVIEW_PID" 2>/dev/null || true
}
trap cleanup EXIT

for _ in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.25
done

echo "==> USB reverse tcp:${PORT} → phone…"
adb reverse "tcp:${PORT}" "tcp:${PORT}"
adb reverse --list || true

echo "==> Opening Wonderland in Chrome on phone…"
adb shell am start -a android.intent.action.VIEW -d "$URL" com.android.chrome >/dev/null 2>&1 \
  || adb shell am start -a android.intent.action.VIEW -d "$URL" >/dev/null

LAN_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}' || true)"
echo ""
echo "✓ Game should open on the phone now."
echo "  USB:  $URL"
if [[ -n "${LAN_IP:-}" && "$LAN_IP" != "127.0.0.1" && "$LAN_IP" != "1.0.0.127" ]]; then
  echo "  Wi‑Fi (same network): http://${LAN_IP}:${PORT}/?island=bellwater&embedded=1&v=bw35"
fi
echo ""
echo "Leave this terminal open. Ctrl+C stops the server."
wait "$PREVIEW_PID"
