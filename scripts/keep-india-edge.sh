#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROXY_LOG=/tmp/cf-proxy.log
TUNNEL_LOG=/tmp/cf-tunnel.log
CF=/tmp/cloudflared

ensure_proxy() {
  if ! curl -fsS -m 2 http://127.0.0.1:8787/v1/health >/dev/null 2>&1; then
    pkill -f 'railway-cf-proxy.mjs' 2>/dev/null || true
    nohup node "$ROOT/scripts/railway-cf-proxy.mjs" >"$PROXY_LOG" 2>&1 &
    sleep 1
  fi
}

ensure_tunnel() {
  if ! pgrep -f 'cloudflared tunnel --url http://127.0.0.1:8787' >/dev/null 2>&1; then
    nohup "$CF" tunnel --url http://127.0.0.1:8787 --no-autoupdate >"$TUNNEL_LOG" 2>&1 &
    sleep 6
  fi
  grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | tail -1
}

ensure_proxy
URL=$(ensure_tunnel)
echo "edge=$URL"
curl -fsS -m 15 "$URL/v1/health" || true
