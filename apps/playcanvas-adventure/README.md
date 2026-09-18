# PlayCanvas Adventure (Bellwater)

Bankez Adventure 3D layer. **Not a separate product.**

- Coins / auth / unlocks → Bankez API
- This package → PlayCanvas visuals + exploration
- Embedded via `AdventurePlayer` WebView/iframe

## Commands

```bash
# From monorepo root
npm run adventure          # Vite dev http://localhost:5177
npm run adventure:build    # dist/ for API static host
```

Open in **Google Chrome**: http://localhost:5177/  
Click canvas → WASD + mouse look (third-person).

## Art (CC0 / free)

Coherent Quaternius stylized set + Kenney props:

| Pack | Use |
|------|-----|
| Quaternius Medieval Village MegaKit (Standard) | Houses, roofs, doors, fences, crates |
| Quaternius Stylized Nature MegaKit (Standard) | Trees, grass, flowers, rocks, paths |
| Kenney Nature / Fantasy Town (CC0) | Bridge, watermill, cliffs, lanterns, stalls |
| Poly Haven Kloppenheim HDRI | Sky reference (optional) |
| three.js Soldier.glb | Temporary adventurer mesh |

See `public/assets/bellwater/ATTRIBUTION.md`.

## Folders

```
src/bridge/     Bankez postMessage session bridge
src/player/     Adventurer mesh + kinematic controls
src/camera/     Third-person follow camera
src/world/      Bellwater layout (modular houses + nature)
public/assets/bellwater/  Curated GLTF/GLB set
```

## Visual slice goal

Explorable village → road → bridge → waterfall → forest → ocean backdrop.
Gameplay systems (quests, coins, combat) are **not** started until this slice looks right.
