# Edge Cases & Error Handling Specification
## WonderRank — Expected Behavior for All Failure Modes

| Version | 1.0 |
|---|---|
| Status | Canonical — QA must verify every row |

---

## 1. Network Failures

| Scenario | Expected Behavior |
|---|---|
| Network lost mid-practice (Q 7/20) | Save answers locally in MMKV; show offline banner; queue submit on reconnect |
| Network lost mid-exam | **Block new answers** after 30s offline; show "Connection lost — reconnect to continue"; timer keeps running server-side |
| Network lost mid-daily mission | Same as practice — queue submit |
| Reconnect after offline queue | Retry submit with same Idempotency-Key; no duplicate rewards |
| API timeout (>10s) | Show retry button; do not double-submit without same idempotency key |

---

## 2. Session Integrity

| Scenario | Expected Behavior |
|---|---|
| Double-tap Submit | Idempotency-Key prevents duplicate coin award |
| App killed mid-quiz | On reopen: offer "Resume session" if < 2h old; else discard |
| App backgrounded during exam | Timer continues; show warning on resume if < 5 min left |
| Session expired (server) | Return `SESSION_EXPIRED`; show partial results if applicable |
| User opens two devices same account | Latest session wins; older active session invalidated with message |

---

## 3. Exam Mode Specific

| Scenario | Expected Behavior |
|---|---|
| Timer expires | Auto-submit all answered; unanswered = wrong/skipped per test rules |
| Client clock ahead of server | Server timer authoritative; client syncs every 30s |
| User force-closes during exam | Attempt saved as `in_progress`; resume within 2h if test allows |
| Offline start exam | **Blocked** — show "Exam requires internet connection" |
| Submit after timer (client) | Server rejects; use server timestamp |

---

## 4. Economy Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Earn coins + spend simultaneously | DB transaction serializes; one succeeds first |
| Negative balance attempt | Reject `INSUFFICIENT_COINS` — balance never goes negative |
| Admin changes reward rules mid-session | Session uses rules at **start** time (stored on session record) |
| Duplicate correct answer submit | Idempotency prevents double coin |

---

## 5. Quest Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Weakness triggered but 3 quests active | Queue trigger; show after slot frees |
| User dismisses weakness quest | Status `abandoned`; 24h cooldown before re-trigger same topic |
| Topic pool has < 5 questions | Quest uses all available + relax filters; min 3 to start |
| Daily mission already completed | Home shows "Completed · Review"; streak already counted |

---

## 6. Streak Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Complete mission 11:59 PM IST | Counts for that day |
| Complete mission 12:01 AM IST | New day, new streak day |
| User changes phone timezone | Server uses IST only — ignore device timezone for streak |
| Mission abandoned | Streak not incremented |

---

## 7. Content / Admin Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Question deleted while in active mission | Serve question anyway (soft-delete only); admin cannot hard-delete active Q |
| Question reported incorrect | Flag in admin; still served until resolved |
| Daily mission not scheduled | Home shows fallback: "Practice Mode" CTA + notify admin |
| Mock test has 0 questions | Hide from list; admin validation prevents publish |

---

## 8. Phase 2 — Social Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Visit world while owner offline | Allowed if visibility permits |
| Arena owner leaves mid-game | Deputy (first joiner) can cancel; no auto-start |
| Chat spam | Rate limit 10 msg/min; mute option |
| Block user | Remove from world session immediately; hide from friend list |
| WebSocket disconnect | Auto-reconnect 3 attempts; fall back to REST poll for lobby only |

---

## 9. API Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "SESSION_EXPIRED",
    "message": "Human-readable message",
    "retryable": true
  }
}
```

### Standard Error Codes

| Code | HTTP | Retryable |
|---|---|---|
| `UNAUTHORIZED` | 401 | No — re-login |
| `SESSION_EXPIRED` | 410 | No |
| `DUPLICATE_SUBMIT` | 200 | No — show cached result |
| `INSUFFICIENT_COINS` | 400 | No |
| `RATE_LIMITED` | 429 | Yes — after delay |
| `NETWORK_ERROR` | — | Yes (client-side) |
| `VALIDATION_ERROR` | 400 | No |
| `NOT_FOUND` | 404 | No |

---

## 10. Empty & Loading States

| State | Required UI |
|---|---|
| API loading | Skeleton screen (not spinner) except auth splash |
| No questions in topic | "Content coming soon" + link to other topic |
| No friends (Phase 2) | CTA to invite — not error |
| No active quest | Hide quest card; show daily mission only |

---

*End of Edge Cases Spec*
