# WonderRank Asset Licenses

| Field | Value |
|---|---|
| **Version** | 2.0 |
| **Date** | September 3, 2026 |
| **Status** | Active |

---

## Imported — Kenney CC0 (My World 3D)

| Pack | Models | License | Source |
|---|---|---|---|
| **City Kit Suburban** | 40 GLB (21 buildings, 16 props, 3 nature) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Kenney.nl](https://kenney.nl/assets/city-kit-suburban) via [OpenGameArt](https://opengameart.org/content/city-kit-suburban) |
| **Furniture Kit** | 23 interior items + 120 FBX (Kenney isometric sprites on mobile) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Kenney.nl](https://kenney.nl/assets/furniture-kit) via [OpenGameArt](https://opengameart.org/content/furniture-kit) |

**Import commands:** `npm run import:world-assets` (outdoor GLB) · `npm run import:furniture-assets` (interior)

**On disk:** `apps/mobile/assets/models/` + auto-generated `manifest.json` and `lib/worldModelRegistry.ts`

Attribution appreciated but not required (CC0).

---

## Procedural (in-repo)

| Asset type | Source |
|---|---|
| Character blocky mesh (fallback) | WonderRank procedural — Unity rig target Phase 2 |
| Terrain / sky (R3F) | Procedural code + `@react-three/drei` Sky (MIT) |

---

## Planned next imports

| Pack | Use | License |
|---|---|---|
| [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) | More trees, rocks | CC0 |
| [Kenney Mini Arena](https://kenney.nl/assets/mini-arena) | Arena structures | CC0 |
| [Kenney Animated Characters](https://kenney.nl/assets/animated-characters) | Rigged player | CC0 |

---

## Rules

1. **Only CC0 or explicitly licensed** assets in production builds.
2. **No scraped** reference-game art or exam paper content.
3. Update this file **before** each new asset pack import.
