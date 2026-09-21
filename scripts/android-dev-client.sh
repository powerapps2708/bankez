#!/usr/bin/env bash
# Android Dev Client setup — NOT Expo Go.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${ROOT}/apps/mobile/.env"

echo "=== WonderRank Android Dev Client Setup ==="
echo ""

# Detect LAN IP (best effort)
LAN_IP=""
if command -v ip >/dev/null 2>&1; then
  LAN_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1); exit}')"
fi
if [[ -z "${LAN_IP}" ]] && command -v hostname >/dev/null 2>&1; then
  LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
fi

if [[ -n "${LAN_IP}" ]]; then
  echo "→ Detected LAN IP: ${LAN_IP}"
  cat > "${ENV_FILE}" <<EOF
EXPO_PUBLIC_API_URL="http://${LAN_IP}:3000/v1"
EXPO_PUBLIC_UNITY_WORLD="true"
EOF
  echo "→ Wrote ${ENV_FILE}"
else
  echo "⚠ Could not detect LAN IP — edit apps/mobile/.env manually"
fi

echo ""
echo "→ Checking unityLibrary…"
if [[ -d "${ROOT}/packages/expo-wonderrank-unity/android/unityLibrary" ]]; then
  echo "  unityLibrary present ($(du -sh "${ROOT}/packages/expo-wonderrank-unity/android/unityLibrary" | awk '{print $1}'))"
else
  echo "  ⚠ unityLibrary missing — run: npm run unity:export:android"
fi

echo ""
echo "→ Checking adb…"
if command -v adb >/dev/null 2>&1; then
  adb devices
else
  echo "  ⚠ adb not found — install Android Studio platform-tools"
fi

echo ""
echo "=== Next steps ==="
echo ""
echo "IMPORTANT: run Android build from apps/mobile — NOT repo root."
echo ""
echo "Terminal 1:"
echo "  cd ${ROOT} && npm run api:db:seed && npm run api"
echo ""
echo "Terminal 2 (first time — installs WonderRank on phone, ~15-30 min):"
echo "  cd ${ROOT}/apps/mobile && npx expo run:android"
echo ""
echo "Later (JS hot reload only):"
echo "  cd ${ROOT}/apps/mobile && npx expo start --dev-client"
echo ""
echo "Open the WonderRank app on your phone — NOT Expo Go."
echo "Full test guide: docs/ANDROID-FULL-TEST.md"
