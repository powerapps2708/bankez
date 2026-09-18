#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/tools/godot"
mkdir -p "$DIR"
ZIP="$DIR/Godot_v4.7.2-stable_linux.x86_64.zip"
URL="https://github.com/godotengine/godot-builds/releases/download/4.7.2-stable/Godot_v4.7.2-stable_linux.x86_64.zip"
if [[ ! -x "$DIR/Godot_v4.7.2-stable_linux.x86_64" ]]; then
  curl -L "$URL" -o "$ZIP"
  python3 - <<PY
import zipfile, os, stat
z="$ZIP"; d="$DIR"
with zipfile.ZipFile(z) as f: f.extractall(d)
p=os.path.join(d,"Godot_v4.7.2-stable_linux.x86_64")
os.chmod(p, os.stat(p).st_mode | stat.S_IEXEC)
print("installed", p)
PY
fi
echo "Godot ready: $DIR/Godot_v4.7.2-stable_linux.x86_64"
