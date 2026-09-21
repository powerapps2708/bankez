# Android Full App Test (No Expo Go)

Expo Go **mat use karo** — poora app test karne ke liye **Dev Client APK** chahiye jo tumhare phone par install hoti hai.

---

## Kya chahiye (ek baar)

| Item | Detail |
|------|--------|
| Phone | Android 8+ (API 24+) |
| Laptop | Node 20+, same Wi‑Fi as phone |
| Android Studio | SDK + platform-tools (`adb`) |
| USB debugging | Phone → Developer options → ON |

---

## Step 1 — API start karo

```bash
cd wonderrank
npm install
npm run api:db:migrate
npm run api:db:seed
npm run api
```

API `http://0.0.0.0:3000` par chalega.

---

## Step 2 — Phone ko API se connect karo

Laptop ka LAN IP nikalo:

```bash
ip addr | grep 'inet 192'
# ya Mac: ipconfig getifaddr en0
```

`apps/mobile/.env` mein likho (localhost **mat** likho physical phone ke liye):

```env
EXPO_PUBLIC_API_URL="http://192.168.x.x:3000/v1"
EXPO_PUBLIC_UNITY_WORLD="true"
```

Dono devices **same Wi‑Fi** par hone chahiye.

Emulator ke liye: `http://10.0.2.2:3000/v1`

---

## Step 3 — Dev Client build + phone par install

```bash
cd apps/mobile
npx expo run:android
```

- Pehli build **15–30 min** lag sakti hai (Gradle + Unity libs).
- Phone par **WonderRank** app install hogi — ye Expo Go **nahi** hai.
- Baad mein sirf Metro chalao:

```bash
npx expo start --dev-client
```

Phone par **WonderRank** app kholo (Expo Go icon mat dabao).

---

## Poora app test checklist

### 1. Login & onboarding
- Naam daalo → dev login
- Onboarding complete → +100 coins overlay

### 2. Questions & coins
| Tab | Kya karo |
|-----|----------|
| **Practice** | Topic choose → questions → results → coins |
| **Tests** | Mock exam → timed submit |
| **Home** | Daily mission, spin wheel, quest |

### 3. Games
- **Games tab** → World map → level play (standard / survival / speed-run)

### 4. Compete (quick PvP)
- **Compete tab** → Create challenge → dusre phone se join → Start → Play

### 5. Arena (host + build)
- **Home → My Arena** (Quick Start)
- Subject set karo → **OPEN LOBBY**
- Dusra account join kare → dono **READY** → owner **START** → **PLAY**
- Results ke baad wapas arena lobby
- **GO TO MY WORLD** → **ARENA SHOP** tab → orange corner mein ring/podium/gate place karo

### 6. My World
- Land shop → buildings place
- Building enter → interior decorate (2D Kenney grid)
- **Locker** → cosmetic buy/equip
- **Friends** → user ID se add → visit world

---

## Unity 3D confirm kaise karein

My World kholo:
- **Unity 3D** scene = success (`EXPO_PUBLIC_UNITY_WORLD=true` + rebuild)
- **2D grid** = Unity link nahi hua — dubara `npx expo run:android`

Logcat: `adb logcat | grep -i WonderRankUnity`

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Login network error | `.env` IP galat / alag Wi‑Fi |
| API empty topics | `npm run api:db:seed` |
| Build fail — SDK | Android Studio → SDK Manager → Android 14 SDK |
| Gradle unityLibrary | `npm run unity:export:android` phir rebuild |
| App opens Expo Go | Galat app — **WonderRank** dev client use karo |

---

## One-liner helper

```bash
bash scripts/android-dev-client.sh
```

Ye IP detect karke `.env` update karta hai aur instructions print karta hai.

---

*Expo Go = UI preview only. Production-quality mobile test = Dev Client.*
