#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BANNED=(
  "react-native-iap"
  "react-native-purchases"
  "@stripe/stripe-react-native"
  "razorpay"
  "react-native-google-mobile-ads"
)

echo "Checking for banned payment/ad packages..."
FOUND=0
for pkg in "${BANNED[@]}"; do
  if grep -rq "\"$pkg\"" "$ROOT"/**/package.json 2>/dev/null || grep -rq "\"$pkg\"" "$ROOT"/package.json 2>/dev/null; then
    echo "ERROR: Banned package found: $pkg"
    FOUND=1
  fi
done

if [ "$FOUND" -eq 1 ]; then
  exit 1
fi

echo "OK — no payment SDK packages detected."
