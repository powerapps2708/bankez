# WonderRank Adventure Architecture — PlayCanvas Integration

| Field | Value |
|---|---|
| **Version** | 1.0 |
| **Status** | Canonical — Adventure / island layer (Sep 2026) |
| **Supersedes for Adventure** | Unity / Godot as the island runtime |
| **Related** | [GAMING-ARCHITECTURE.md](./GAMING-ARCHITECTURE.md) · [ECONOMY-SPEC.md](./ECONOMY-SPEC.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) |
| **Last Updated** | September 9, 2026 |

---

## 1. Product truth (non-negotiable)

**WonderRank is the product.** PlayCanvas is not a separate game, store, or account.

WonderRank has two major surfaces:

| Surface | Owner | What the user does |
|---|---|---|
| **Learning** | React Native + Expo + API | Quizzes, mocks, practice → earn coins / XP |
| **Adventure** | RN shell + **PlayCanvas** 3D layer | Spend coins → unlock islands → play 3D adventures |

```
LEARN (WonderRank) → EARN COINS (API) → ADVENTURE MAP (WonderRank UI)
    → UNLOCK ISLAND (API spends coins) → ENTER 3D ISLAND (PlayCanvas embed)
    → PLAY / PROGRESS (events → API) → RETURN TO WONDERRANK SHELL
```

### WonderRank remains source of truth for

| Data | Authority |
|---|---|
| User identity / session | WonderRank API + JWT |
| Coin balance | WonderRank API (`UserLevel.coinBalance`, ledger) |
| Island unlock / ownership | WonderRank API (permanent unlock once purchased) |
| Adventure rewards that grant coins/XP | WonderRank API only |
| Progression flags (story milestones that gate economy) | WonderRank API |

### PlayCanvas must NEVER own

- Separate login / accounts  
- Its own coin wallet / shop economy  
- Trustable unlock state (client can cache display only)  
- Final reward amounts without server confirmation  

PlayCanvas may **display** WonderRank coins and **request** spends/rewards; the **API validates**.

---

## 2. Target user experience (never “leave WonderRank”)

The player should feel they stayed inside WonderRank the entire time.

| Moment | What they see | Who renders it |
|---|---|---|
| Open app | WonderRank home / tabs | RN |
| Tap **Adventure** / Islands | Island map, coin balance, lock prices | RN |
| Unlock Bellwater | Confirm spend → coin animation → unlocked | RN → `POST` API → RN refresh |
| Enter island | Full-screen 3D, WonderRank chrome (exit, objective, coins) | RN overlay + PlayCanvas WebView/iframe |
| Play Bellwater | Third-person island world | PlayCanvas |
| Interact / claim later | Game posts event → API confirms → RN toast/HUD | Bridge |
| Exit | Back to Island Map inside WonderRank | RN |

**No second splash screen branded as a different product.**  
**No “Log in to PlayCanvas.”**  
**No in-game coin store that bypasses WonderRank.**

Chrome pattern (same idea as today’s Godot WebView host):

- Top: Exit (X) · Island name · subtle objective  
- Optional: coin chip (read-only from WonderRank session payload)  
- Bottom / center: PlayCanvas canvas only  

---

## 3. System diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│ WONDERRANK APP (React Native + Expo)                                         │
│  Auth · Learning · Economy UI · Adventure Map · Island Host chrome       │
│  Feature flags · Deep links · WebView / iframe host                      │
└─────────────────────────────┬────────────────────────────────────────────┘
                              │ Bearer JWT (same WonderRank account)
                              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ WONDERRANK API (Fastify + PostgreSQL)                                        │
│  /v1/home · spendCoins · awardEconomy · NEW adventure/* endpoints        │
│  Island catalog · unlock ledger · story progress · reward grants         │
└─────────────────────────────┬────────────────────────────────────────────┘
                              │ Signed session bootstrap (short-lived)
                              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ PLAYCANVAS ADVENTURE RUNTIME (hosted build per island or shared shell)   │
│  3D world · third-person control · camera · puzzles · combat presentation│
│  postMessage bridge only — no independent economy                        │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Integration contract (RN ↔ PlayCanvas)

Reuse the **embedded WebView / iframe** pattern already used for Godot islands
(`RainyIslandPlayer`, `islandUrl`), but target PlayCanvas builds and a stricter bridge.

### 4.1 Launch URL (conceptual)

```
https://{api-or-cdn}/adventure/bellwater/?embedded=1
  &island=bellwater
  &session={shortLivedAdventureSession}
  &v={assetCacheBust}
```

| Query | Purpose |
|---|---|
| `embedded=1` | Hide standalone chrome; enable `postMessage` bridge |
| `island` | Island module id (`bellwater`, later `…`) |
| `session` | Opaque token from WonderRank API — PlayCanvas uses it only to call WonderRank APIs or receive a one-shot bootstrap payload |
| `v` | Cache bust for builds |

**Do not put long-lived JWT in the URL query if avoidable.** Prefer:

1. RN calls `POST /v1/adventure/session` with Bearer JWT  
2. API returns `{ sessionToken, bootstrap }`  
3. RN loads PlayCanvas with `sessionToken`  
4. PlayCanvas exchanges session once for bootstrap (coins display, unlock proof, objective)

### 4.2 Bridge messages (`postMessage` / `ReactNativeWebView.postMessage`)

| Direction | Type | Meaning |
|---|---|---|
| PC → RN | `adventure.ready` | Canvas loaded; hide spinner |
| PC → RN | `adventure.exit` | User requested exit (or RN Exit button) |
| PC → RN | `adventure.objective` | `{ text }` for RN HUD |
| PC → RN | `adventure.event` | `{ code, payload }` story/clue milestones (server may confirm) |
| PC → RN | `adventure.error` | Load/runtime failure |
| RN → PC | `adventure.pause` / `resume` | App backgrounding |
| RN → PC | `adventure.bootstrap` | Push coins/objective if session fetch was RN-side |

All **spend / unlock / reward** calls go **RN → API** or **PlayCanvas → API with sessionToken** that maps to the same user — never a PlayCanvas-only ledger.

### 4.3 Unlock flow (permanent)

```
Island Map (RN)
  → user taps Unlock (price from API catalog)
  → POST /v1/adventure/islands/:id/unlock
  → API: spendCoins (idempotent) + mark IslandUnlock permanent
  → RN refreshes map (unlocked forever for that account)
  → Enter loads PlayCanvas only if unlock record exists
```

PlayCanvas must not gate entry alone. If someone opens a deep link without unlock, API/session bootstrap returns `403` / `locked` and RN shows the map purchase UI.

---

## 5. Modular islands (7 later, Bellwater first)

```
apps/playcanvas-adventure/          # Engine project / scripts (Cursor-owned)
  scripts/
    player/
    camera/
    interactions/
    world/
    story/
    ui/
    bridge/                         # WonderRank postMessage + session
  islands/
    bellwater/                      # Scene data, layout, island-specific scripts
    _template/                      # Clone for island #2…
services/api/
  modules/adventure/                # Catalog, unlock, session, progress
apps/mobile/
  app/(tabs)/games.tsx              # Adventure map UI (WonderRank)
  app/adventure/[islandId].tsx      # Host chrome + WebView
  components/adventure/             # AdventurePlayer, HUD, unlock sheet
```

| Rule | Why |
|---|---|
| One island = one module folder + catalog row | Add islands without rewriting the app |
| Shared player/camera/interaction packages | Consistent feel across islands |
| Shared WonderRank bridge | Same auth/economy for all 7 |
| Per-island asset packs (coherent style) | Visual quality without mixing styles |
| Feature flags per island | Ship Bellwater without unfinished islands |

**Do not design all 7 islands now.** Catalog may list locked teasers; only Bellwater is in active build.

---

## 6. Bellwater — first milestone (visual + walk)

### In scope (now)

- Beautiful third-person walkable valley  
- Coherent high-quality GLB environment (not cube greybox)  
- Village, forest, waterfall, stream, mill, mansion exterior, coast, atmosphere  
- Enter ≥1 interior · interact ≥1 clue · clear objective string  
- Embedded in WonderRank Adventure host  

### Explicitly out of scope (until walk feels great)

- Full detective graph · chase · combat · decoration · claim economy loop  
- Building the other 6 islands  

Success bar: *“Press Play → walk → this looks like a real game.”*

---

## 7. How Cursor will automate (your role = review + auth)

| Who | Does |
|---|---|
| **You** | PlayCanvas account login / Editor session when prompted; playtest on device/browser; approve spend prices & art |
| **Cursor** | Repo scaffold, ESM scripts, scene/layout automation where APIs allow, WonderRank API adventure module, RN Adventure map + WebView host, bridge, build/publish pipeline, asset import scripts, performance passes |

**Never ask for or store your PlayCanvas password.**  
Auth = your browser/Editor session or a token you place in local env (e.g. `PLAYCANVAS_API_KEY`) that stays gitignored.

Automation stack (intended):

1. Local/repo PlayCanvas Engine project under `apps/playcanvas-adventure` (primary for Cursor)  
2. Optional PlayCanvas Editor project linked via REST/Editor API after you authenticate  
3. CI/script: build → static host under API `/adventure/bellwater/` (same pattern as `/islands/rainy/`)  
4. RN AdventurePlayer loads that URL with WonderRank session  

If an asset **cannot** be fetched automatically (store license / manual download):

Cursor will stop and specify: name, look, source, **GLB** format, import path — then continue after you drop the file.

---

## 8. Mapping from today’s codebase

| Today | Target |
|---|---|
| Godot `apps/godot-islands` + `/islands/rainy/` | PlayCanvas builds + `/adventure/{island}/` |
| `RainyIslandPlayer` WebView | `AdventurePlayer` (same embed idea, WonderRank session) |
| Local Godot `Wallet.gd` | **Delete concept** — WonderRank coins only |
| Games tab locked teasers | API island catalog + unlock |
| Unity docs as island runtime | **Superseded for Adventure** by this document |
| R3F My World | Separate product surface; not Bellwater; do not block Adventure |

Learning / quiz / exam code paths stay untouched.

---

## 9. Proposed API surface (to implement after Bellwater visual spike starts)

| Endpoint | Role |
|---|---|
| `GET /v1/adventure/islands` | Catalog: id, title, unlockCost, unlocked, teaser |
| `POST /v1/adventure/islands/:id/unlock` | Idempotent spend + permanent unlock |
| `POST /v1/adventure/session` | Short-lived session + bootstrap for PlayCanvas |
| `GET /v1/adventure/progress/:islandId` | Story flags / clues found |
| `POST /v1/adventure/progress/:islandId` | Validated milestone updates |
| `POST /v1/adventure/rewards` | Server grants coins/XP for completed objectives |

Exact schemas land with implementation; economy must reuse `spendCoins` / `awardEconomy`.

---

## 10. Performance (this laptop + mobile)

Target: desktop browser first, then Android WebView.

- Compact Bellwater valley (~300×300m feel), dense not huge  
- Shared materials, instancing, modest lights, soft fog  
- No AAA photogrammetry megascans required; **one coherent stylized pack**  
- MX570 / 16GB: keep dynamic lights and particles conservative  

---

## 11. Build order (Adventure track)

| Step | Deliverable | Stop condition |
|---|---|---|
| **A0** | This architecture (done) | Agreed |
| **A1** | Scaffold `apps/playcanvas-adventure` + ESM folders + WonderRank bridge stub | Play in browser with temp capsule **labeled temporary** |
| **A2** | Import coherent environment GLB pack + third-person camera | Walk feels good |
| **A3** | Bellwater valley layout (village → waterfall → mill → coast) | “Looks like a game” |
| **A4** | Atmosphere, water, enterable building, one clue, objective HUD | Milestone playable |
| **A5** | RN Adventure map + unlock API + embed host | Coins unlock Bellwater permanently |
| **A6+** | Detective / puzzles / chase / combat / claim / decorate | Only after A4–A5 |

**Do not jump to A6 before A3–A4.**

---

## 12. Decision summary

| Question | Answer |
|---|---|
| Separate PlayCanvas product? | **No** |
| Separate game login? | **No** |
| Separate coin economy in PC? | **No** |
| Who unlocks islands? | **WonderRank API with WonderRank coins** |
| Unlock permanent? | **Yes** |
| Engine for Adventure 3D? | **PlayCanvas** |
| First island? | **Bellwater only** |
| User feels they left WonderRank? | **No — RN chrome + same account** |
| Your day-to-day role? | **Auth when needed + review/test** |
| Cursor role? | **Automate setup, world, systems, WonderRank wiring** |
