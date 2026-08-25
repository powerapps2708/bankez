# Bankez Asset Licenses

| Field | Value |
|---|---|
| **Version** | 1.0 |
| **Date** | August 25, 2026 |
| **Status** | Active |

---

## Phase 5 — R3F Starter World (current)

The weekend MVP **My World** environment in `apps/mobile/components/world3d/game/WorldEnvironment.tsx` uses **100% procedural geometry** built with Three.js primitives (planes, cones, cylinders, spheres, dodecahedra). No external mesh files are bundled.

| Asset type | Source | License |
|---|---|---|
| Terrain, trees, flowers, rocks, hills, pond, sky | Procedural (in-repo code) | Bankez original — no third-party mesh |

Atmosphere uses `@react-three/drei` `Sky` (MIT license — see [drei](https://github.com/pmndrs/drei)).

---

## Planned — Kenney CC0 (Unity track)

When GLB packs are imported for the **Unity** renderer, prefer **Kenney** assets under **CC0 1.0**:

| Pack (candidate) | Use | License |
|---|---|---|
| [Nature Kit](https://kenney.nl/assets/nature-kit) | Trees, rocks, grass | CC0 1.0 |
| [Platformer Kit](https://kenney.nl/assets/platformer-kit) | Props, paths | CC0 1.0 |
| [Mini Arena](https://kenney.nl/assets/mini-arena) | Arena structures | CC0 1.0 |

**Before importing:** add each pack to this file with download URL, author (Kenney), and CC0 confirmation. Do not commit copyrighted exam content or proprietary reference-game assets.

---

## Rules

1. **Demo PYQ text** in seed data is synthetic — not copied from real exam papers.
2. **No scraped** logos, UI, or branded environments from reference games.
3. **Unity `StreamingAssets`** sample JSON is Bankez-original layout data, not third-party worlds.
