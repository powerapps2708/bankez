# Unity → Phone Setup (MyWorld.unity ke baad)

Tumne **MyWorld.unity** bana liya — ab sirf **Android export + Dev Client rebuild** baaki hai.

---

## Tumhe kitna time lagega?

| Step | Time | Kaun |
|------|------|------|
| Scene validate (menu click) | **2 min** | Tum (Unity) |
| Android Build Support install (pehli baar) | **20–40 min** | Tum (Unity Hub, download) |
| Player Settings set karo | **10 min** | Tum (Unity) |
| Android Export | **15–30 min** | Tum (Unity build) |
| Expo Dev Client rebuild | **10–20 min** | Tum (terminal, mostly wait) |
| **Total active kaam** | **~1 se 1.5 ghanta** | Tum |

Iske baad My World phone par Unity se chalega. Pehle se R3F fallback chal raha hai — jab tak export nahi hota, app break nahi hogi.

---

## Step 1 — Scene verify (2 min)

Unity mein project kholo → menu:

```
WonderRank → Validate MyWorld Scene
```

Ye check karega:
- `WonderRankBridge` GameObject naam sahi hai (Android messages ke liye zaroori)
- `WorldSceneController` ↔ `BuildingsRoot` / `PlayerSpawn` wired

Phir **Play** dabao — Console mein `READY` aur ground + buildings dikhne chahiye.

---

## Step 2 — Android module install (ek baar, 20–40 min)

Unity Hub → **Installs** → Unity **2022.3.62f1** → **Add modules**:
- ✅ Android Build Support
- ✅ Android SDK & NDK Tools
- ✅ OpenJDK

---

## Step 3 — Player Settings (10 min)

Unity: **Edit → Project Settings → Player → Android**

| Setting | Value |
|---------|--------|
| Company Name | WonderRank |
| Product Name | WonderRank |
| Package Name | `com.wonderrank.app` (Expo app se match) |
| Minimum API Level | 24 |
| Scripting Backend | IL2CPP |
| Target Architectures | ARM64 ✅ (ARMv7 optional) |

**File → Build Settings → Android → Switch Platform** (pehli baar 5–10 min lag sakta hai)

---

## Step 4 — Android Export (15–30 min)

### Option A — Unity menu (recommended pehli baar)

1. **File → Build Settings**
2. Scene: `Assets/Scenes/MyWorld.unity` ✅
3. **Export Project** (checkbox ON)
4. Export folder:
   ```
   wonderrank/packages/expo-wonderrank-unity/android/unityLibrary
   ```

### Option B — CLI (baad mein)

```bash
export UNITY_BIN="$HOME/Unity/Hub/Editor/2022.3.62f1/Editor/Unity"
npm run unity:export:android
```

Log: `apps/unity/last-export.log`

---

## Step 5 — Phone par build (10–20 min)

```bash
# API chalao (alag terminal)
npm run api

# LAN IP set karo (phone same WiFi)
export EXPO_PUBLIC_API_URL=http://192.168.x.x:3000/v1
export EXPO_PUBLIC_UNITY_WORLD=true

cd apps/mobile
npx expo run:android
```

Pehli build slow hoti hai (Gradle + Unity libs). Baad ki builds tez.

---

## Kaise pata chalega Unity chal raha hai?

| Sign | Meaning |
|------|---------|
| My World = R3F (jo pehle tha) | Export abhi nahi hua — normal |
| My World = Unity 3D view | ✅ Success |
| Console: `[expo-wonderrank-unity] stub postMessage` | Dev Client mein Unity library link nahi |

---

## Code side — already done (tumhe nahi karna)

- ✅ `WonderRankBridge` + `WorldSceneController` scripts
- ✅ Scene references wired (`WonderRankBridge`, BuildingsRoot, PlayerSpawn)
- ✅ `expo-wonderrank-unity` Android module (UnityPlayer embed)
- ✅ RN `WorldGameHost` — Unity linked ho to Unity, warna R3F
- ✅ Expo config plugin — `unityLibrary` auto-link jab export folder exist kare

---

## Agla phase (Unity export ke baad — hum saath mein)

1. Character movement (third-person controller)
2. Building prefabs (catalog `assetKey` → Unity prefab)
3. Tap-to-place build mode
4. Enter building → interior scene

---

## Troubleshooting

**Export fail — IL2CPP / NDK**
→ Unity Hub se NDK module reinstall

**Gradle fail — unityLibrary not found**
→ Export path exactly `packages/expo-wonderrank-unity/android/unityLibrary` hona chahiye

**Black screen on phone**
→ Logcat: `adb logcat | grep -i unity`

**Package name mismatch**
→ Unity `com.wonderrank.app` = Expo `android.package`

---

*Updated: Aug 24, 2026 — MyWorld.unity created*
