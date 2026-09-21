# Project Scope & Development Agreement
## WonderRank — Banking Exam Prep as a Personal Game World

| Field | Value |
|---|---|
| **Document Type** | Scope of Work / Development Contract |
| **Project Name** | WonderRank |
| **Version** | 4.0 |
| **Date** | August 24, 2026 |
| **Status** | Draft — For Client ↔ Developer Agreement |

---

> **Disclaimer:** Template for legal review before signing.

---

## 1. Parties

| Role | Name | Contact |
|---|---|---|
| **Client / Product Owner** | _________________________ | _________________________ |
| **Developer / Agency** | _________________________ | _________________________ |

---

## 2. Project Summary

Developer shall design, build, test, and deploy **WonderRank** per canonical documents:

| Document | Purpose |
|---|---|
| `docs/WONDERRANK-IMPLEMENTATION-PLAN.md` | **Consolidated implementation plan** — audit, weekend MVP, 8-phase execution |
| `docs/PHASE-PLAN.md` | **Master build order** — 4 phases, checklists, gates |
| `docs/GAMING-ARCHITECTURE.md` | Gaming overview; Adventure points to PlayCanvas |
| `docs/ADVENTURE-ARCHITECTURE.md` | **Canonical** Adventure islands ↔ WonderRank coins/auth |
| `docs/MY_WORLD_GAME.md` | MY WORLD game design |
| `docs/PRD.md` | Product specification |
| `docs/UI-UX-DESIGN.md` | Visual specification (Gen Z gaming aesthetic) |
| `docs/WONDERRANK-VISUAL-ART-DIRECTION.md` | Unity world art bar, original identity, asset gaps |
| `docs/ENVIRONMENT.md` | Dev/staging/prod, Expo pipeline |
| `docs/ECONOMY-SPEC.md` | Economy formulas (contractual accuracy) |
| `docs/QUEST-RULES.md` | Quest triggers (contractual accuracy) |
| `docs/EDGE-CASES.md` | QA verification requirement |

**Platform:** Android — React Native + Expo (app) · Unity (3D game layer, Phase 2+)  
**Testing:** Expo Dev Client → EAS Preview APK  
**Deployment:** EAS Build → Google Play Store  
**Payments:** **NONE — App is 100% free. No IAP, ads, or subscriptions.**

---

## 3. Four-Phase Delivery Model

> Full detail: `docs/PHASE-PLAN.md` · Gaming: `docs/GAMING-ARCHITECTURE.md`

### Phase 1 — Education + Foundational Game Systems (Weeks 1–7)

| Deliverable | Detail |
|---|---|
| Core learning | Practice, Exam Mode, Daily Mission, skill tree, quests |
| Economy | Server-authoritative coins, XP, combo |
| My World API | Backend + R3F **prototype** (not final game quality) |
| Admin CMS v1 | Questions, import, mission schedule |

**Exit:** Phase 1 checklist 100% ✅

### Phase 2 — Real 3D World + Character + Arenas (Weeks 8–14)

| Deliverable | Detail |
|---|---|
| **Unity integration** | RN bridge, MY WORLD scene, rigged character |
| World map + game modes | Data-driven levels, boss/treasure sessions |
| My Locker | 3D cosmetic preview |
| Arena template | REST lobby + Unity arena entry |

**Exit:** Explorable Unity MY WORLD on device ✅

### Phase 3 — Multiplayer + Social Worlds (Weeks 15–20)

| Deliverable | Detail |
|---|---|
| World visit (realtime) | Friends roam together in 3D |
| Invites + privacy | Public / friends / locked |
| Chat + moderation | World chat, DM, block/report |
| Live arena | WebSocket sync, fair scoring |

**Exit:** Phase 3 checklist 100% ✅

### Phase 4 — Scale + Polish + Launch (Weeks 21–26)

| Deliverable | Detail |
|---|---|
| Content scale | 100+ levels path, land tiers, treasure chains |
| Performance | Unity LOD, mobile profiling |
| Play Store | QA, AAB, store listing |

**Exit:** Play Store live ✅

---

## 3-LEGACY. Three-Phase Model (v3.0 — superseded)

<details>
<summary>Previous 3-phase contract (reference only)</summary>

### Phase 1 — Foundation + Core Learning (Weeks 1–7)
**Rule:** Complete with zero loose ends. No half-features.

| Deliverable | Detail |
|---|---|
| Auth + character create | OTP, Google, onboarding |
| Practice | All 3 subjects, filters, explanations, bookmarks |
| Exam Mode | Full + sectional mocks, zero game UI |
| Daily Mission | Streak, coins, XP, combo |
| Skill tree + weakness quests | Auto-generated from performance |
| Home v1 + Profile v1 | 1 API call for Home |
| Admin CMS v1 | Questions, import, mission schedule |
| Database | Full schema migrated (Phase 2 tables included) |

**Exit:** 100% Phase 1 checklist in PHASE-PLAN.md ✅

---

### Phase 2 — Game World + Identity + Social (Weeks 8–14)
**Rule:** Every feature wired to real backend. No mock screens.

| Deliverable | Detail |
|---|---|
| World map | 8 worlds, 20+ levels |
| Game modes | Speed Run, Survival, Boss, Treasure |
| Character + My Locker | Full customization |
| Home adventure hub | Full 6-section layout |
| Profile player card | Skills, achievements, collection |
| Compete | Fair same-question, coin winner |
| My World | Build, decorate, showcase |
| Social | Visit, roam, chat, arena |
| WebSocket | Arena, compete, world chat only |
| Admin CMS v2 | Worlds, cosmetics, buildings, quests |
| Push notifications | Quest, challenge, world invite |

**Exit:** 100% Phase 2 checklist in PHASE-PLAN.md ✅

---

### Phase 3 — Polish + Performance + Launch (Weeks 15–18)
**Rule:** NO new features. Polish, optimize, test, deploy only.

| Deliverable | Detail |
|---|---|
| Gen Z visual polish | Thrilling, premium, NOT childish |
| Animations | Lottie, haptics, sound final pass |
| Performance | 60fps, API audit, asset optimization |
| Full QA regression | Phase 1 + 2 checklists re-verified |
| Expo Preview APK testing | 5+ physical Android devices |
| Google Play deployment | Production AAB, store listing |
| Handoff | Runbook, admin guide, recorded walkthrough |

**Exit:** Play Store live, crash-free ≥ 99.5% ✅

</details>

---

## 4. Out of Scope (All Phases)

- iOS App Store
- **Any payments, subscriptions, ads, IAP, or billing SDK**
- AI-generated questions
- Voice/video chat
- Global unmoderated chat
- Energy gates on studying
- Paid loot boxes / gambling mechanics
- **Cosmetic gameplay advantages** in competitive modes

**In scope (v4.0):** Unity-based 3D MY WORLD, arenas, multiplayer — per GAMING-ARCHITECTURE.md.

---

## 5. Product Rules (Contractual — Violation = Major Defect)

1. **Look Different. Play Equal.** — Cosmetics never affect gameplay
2. **Exam Mode isolation** — Zero game mechanics during exams
3. **Zero payments** — No billing SDK in codebase, ever
4. **No energy gates** — Students always allowed to study
5. **Weakness → Quest** — Never "weak topics" shame lists
6. **My Locker, not Shop** — Collection framing, not commerce
7. **Economy per ECONOMY-SPEC.md** — Server authoritative, idempotency mandatory
8. **1 API call for Home** — No waterfall loading
9. **Phase gates enforced** — Phase N+1 blocked until Phase N checklist 100%
10. **Quest triggers per QUEST-RULES.md** — No deviation without change request
11. **Phase 1 navigation** — Locked Compete/Games tabs with teaser modal
12. **Gen Z base tokens Phase 1** — Phase 3 polish only, no layout restructure

---

## 6. Timeline & Payment Milestones

**Total duration:** ~18 weeks

| Milestone | Week | Phase | Payment |
|---|---|---|---|
| M0: Kickoff + doc sign-off | 1 | — | — |
| M1: Phase 1 complete | 7 | Phase 1 | ___% |
| M2: Phase 2 complete | 14 | Phase 2 | ___% |
| M3: Phase 3 + Play Store live | 18 | Phase 3 | ___% |

**Payment schedule:**

| Milestone | % | Amount |
|---|---|---|
| M1 — Phase 1 accepted | 35% | ________ |
| M2 — Phase 2 accepted | 35% | ________ |
| M3 — Play Store live + handoff | 30% | ________ |

**Total:** ₹ ______________ / $ ______________

Third-party costs (EAS $29/mo, hosting, Firebase, Play Store $25) borne by **Client**.  
**No in-app payment infrastructure costs — app is free.**

---

## 7. Acceptance Criteria

Each phase accepted only when its PHASE-PLAN.md checklist is **100% complete**.

**Final launch additionally requires:**
- [ ] Gen Z UI client sign-off (NOT childish)
- [ ] Zero payment code audit passed
- [ ] Exam Mode game-bleed audit passed
- [ ] Tested on Expo Preview APK (5+ devices)
- [ ] Google Play Store production listing live
- [ ] Deployment runbook delivered

---

## 8. Code Quality Requirements

- TypeScript strict mode — no `any` without documented reason
- Folder structure per ARCHITECTURE.md — no deviations without approval
- All API calls through `/services` — never in components
- All business logic in `/engines` — unit tested
- One migration per module — never broken DB state
- Feature flags per phase
- CI: lint + typecheck + no-payment audit on every PR

---

## 9. Warranty

- **30 days** post-launch bug-fix warranty
- Critical (auth, exam scoring, unfair compete): 24h response
- Major (quest generation, world build): 48h

---

## 10. Client Responsibilities

1. Provide 1500+ questions by Week 4
2. Google Play Developer + Firebase account access
3. Approve each phase within 5 business days
4. Privacy Policy + Terms URLs
5. Phase 3 visual sign-off (Gen Z aesthetic)

---

## 11. Signatures

| | Client | Developer |
|---|---|---|
| Name | _________________________ | _________________________ |
| Signature | _________________________ | _________________________ |
| Date | _________________________ | _________________________ |

---

## Appendix: Document Index

| Phase Plan | `docs/PHASE-PLAN.md` |
| PRD | `docs/PRD.md` |
| UI/UX | `docs/UI-UX-DESIGN.md` |
| Architecture | `docs/ARCHITECTURE.md` |
| Economy Spec | `docs/ECONOMY-SPEC.md` |
| Quest Rules | `docs/QUEST-RULES.md` |
| Edge Cases | `docs/EDGE-CASES.md` |
| Environment | `docs/ENVIRONMENT.md` |

---

*End of Project Scope & Development Agreement*
