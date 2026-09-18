#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
GODOT="$ROOT/tools/godot/Godot_v4.7.2-stable_linux.x86_64"
VERSION="4.7.2.stable"
TPL_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/godot/export_templates/$VERSION"
CACHE="$ROOT/tools/godot/Godot_v4.7.2-stable_export_templates.tpz"
URL="https://github.com/godotengine/godot-builds/releases/download/4.7.2-stable/Godot_v4.7.2-stable_export_templates.tpz"
OUT="$ROOT/apps/godot-islands/export/web"

need_web() {
  [[ -f "$TPL_DIR/web_nothreads_release.zip" || -f "$TPL_DIR/web_release.zip" ]]
}

if ! need_web; then
  mkdir -p "$(dirname "$CACHE")" "$TPL_DIR"
  if [[ ! -f "$CACHE" ]]; then
    echo "Downloading Godot web export templates (this is large, once)…"
    python3 - <<PY
import urllib.request
url = "$URL"
out = "$CACHE"
print("GET", url)
urllib.request.urlretrieve(url, out)
print("saved", out)
PY
  fi
  python3 - <<PY
import zipfile, os
cache = "$CACHE"
dest = "$TPL_DIR"
os.makedirs(dest, exist_ok=True)
with zipfile.ZipFile(cache) as z:
    names = z.namelist()
    wanted = [n for n in names if "web_" in os.path.basename(n) and n.endswith(".zip")]
    if not wanted:
        # official tpz nests files under templates/
        wanted = [n for n in names if n.endswith(".zip") and "web" in n]
    for n in wanted:
        raw = os.path.basename(n)
        print("extract", raw)
        with z.open(n) as src, open(os.path.join(dest, raw), "wb") as dst:
            dst.write(src.read())
print("templates ready", dest)
open("$TPL_DIR/version.txt","w").write("$VERSION\n")
PY
fi

if ! need_web; then
  echo "Web export templates missing after extract." >&2
  exit 1
fi

mkdir -p "$OUT"
"$GODOT" --headless --path "$ROOT/apps/godot-islands" --export-release Web "$OUT/index.html"
node "$ROOT/scripts/patch-godot-web.mjs"
echo "Exported $OUT"
