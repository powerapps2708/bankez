# Environment & Testing Setup
## WonderRank — Dev, Staging, Production, Expo Pipeline

| Version | 1.0 |

---

## 1. Environments

| Env | API URL | Purpose | Data |
|---|---|---|---|
| **development** | `http://localhost:3000/v1` | Local dev | Seed + test questions |
| **staging** | `https://staging-api.wonderrank.app/v1` | QA + client review | Copy of prod structure, test users |
| **production** | `https://api.wonderrank.app/v1` | Play Store live | Real users |

Mobile env via `EXPO_PUBLIC_API_URL` in `app.config.ts`.

WebSocket (Phase 2): `EXPO_PUBLIC_WS_URL` — staging/production only.

---

## 2. Expo Testing Pipeline

| Stage | Tool | When | Use For |
|---|---|---|---|
| **UI layout** | Expo Go | Phase 1 weeks 1–2 | Static screens, navigation shell only |
| **Full native** | Expo Dev Client (`eas build --profile development`) | Phase 1 week 3+ | Auth, SecureStore, OTP, push |
| **QA build** | EAS Preview APK | Phase 2+ | Full regression, 5+ devices |
| **Release** | EAS Production AAB | Phase 3 | Google Play Store |

### Rules

```
❌ Never test auth, economy, or exam scoring on Expo Go
❌ Never release Expo Go build to testers for feature QA
✅ Always use Dev Client for Firebase phone OTP
✅ Always use Preview APK before Production AAB
```

---

## 3. Google Play Deployment

```
1. eas build --profile production → AAB
2. eas submit → internal track
3. Closed testing (min 1 week, 5+ testers)
4. Promote to production
5. Monitor Crashlytics 72 hours
```

Play Store requirements:
- Privacy Policy URL (required — chat + phone collection)
- Data safety form: phone number, app activity, device IDs
- Target age: 13+ (user-generated chat in Phase 2)
- Content rating questionnaire

---

## 4. Firebase Projects

| Env | Firebase Project |
|---|---|
| development | `wonderrank-dev` |
| staging | `wonderrank-staging` |
| production | `wonderrank-prod` |

Services: Auth (phone + Google), FCM, Analytics, Crashlytics.

---

## 5. Admin CMS Access

| Env | URL | Auth |
|---|---|---|
| staging | `https://staging-admin.wonderrank.app` | Admin email + password |
| production | `https://admin.wonderrank.app` | Admin email + password |

Separate from user auth. Admin users in `admin_users` table.

---

## 6. CI Checks (Every PR)

- ESLint + Prettier
- TypeScript strict (`tsc --noEmit`)
- Unit tests (engines)
- `scripts/ci/check-no-payments.sh` — fail if billing SDK detected
- Integration tests (API modules)

---

*End of Environment Spec*
