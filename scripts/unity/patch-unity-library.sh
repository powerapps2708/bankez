#!/usr/bin/env bash
# Post-export fixes for expo-bankez-unity android embed (Unity overwrites these).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LIB="$ROOT/packages/expo-bankez-unity/android/unityLibrary"
GRADLE="$LIB/build.gradle"
MANIFEST="$LIB/src/main/AndroidManifest.xml"
PROPS="$ROOT/apps/mobile/android/gradle.properties"

[[ -f "$GRADLE" ]] || { echo "Missing $GRADLE"; exit 1; }

# Ensure arm64 in abiFilters when Unity exported both ABIs (idempotent)
if [[ -d "$LIB/src/main/jniLibs/arm64-v8a" ]] && ! grep -q "'arm64-v8a'" "$GRADLE"; then
  sed -i "s/abiFilters 'armeabi-v7a'/abiFilters 'armeabi-v7a', 'arm64-v8a'/" "$GRADLE"
fi
if [[ -d "$LIB/src/main/jniLibs/arm64-v8a" ]] && ! grep -q "arm64-v8a/\\*.so" "$GRADLE"; then
  sed -i "/doNotStrip '\\*\\/armeabi-v7a\\/\\*.so'/a\\        doNotStrip '*\/arm64-v8a\/*.so'" "$GRADLE" || true
fi

# Remove hardcoded ndkPath (use Android SDK NDK from app build)
sed -i '/ndkPath "/d' "$GRADLE" || true

# NDK + SDK dir for BuildIl2CppTask (Unity export omits these for embed builds)
if ! grep -q "ndkVersion rootProject" "$GRADLE"; then
  sed -i "/buildToolsVersion/a\\    ndkVersion rootProject.hasProperty('ndkVersion') ? rootProject.ext.ndkVersion : '27.1.12297006'" "$GRADLE"
fi
if ! grep -q "rootProject.projectDir" "$GRADLE"; then
  python3 - <<'PY'
from pathlib import Path
p = Path("/home/saumya/bankez/packages/expo-bankez-unity/android/unityLibrary/build.gradle")
text = p.read_text()
old = '''def getSdkDir() {
    Properties local = new Properties()
    local.load(new FileInputStream("${rootDir}/local.properties"))
    return local.getProperty('sdk.dir')
}'''
new = '''def getSdkDir() {
    Properties local = new Properties()
    def localProps = new File(rootProject.projectDir, "local.properties")
    if (localProps.exists()) {
        local.load(new FileInputStream(localProps))
        def sdk = local.getProperty('sdk.dir')
        if (sdk) return sdk
    }
    def env = System.getenv("ANDROID_HOME") ?: System.getenv("ANDROID_SDK_ROOT")
    if (env) return env
    throw new GradleException("Android SDK not found. Set ANDROID_HOME or android/local.properties sdk.dir")
}'''
if old in text:
    p.write_text(text.replace(old, new))
PY
fi

# Dedupe arm64 abiFilters / doNotStrip if patch re-run
sed -i "s/abiFilters 'armeabi-v7a', 'arm64-v8a', 'arm64-v8a'/abiFilters 'armeabi-v7a', 'arm64-v8a'/" "$GRADLE" || true

# Skip IL2CPP recompile when native libs already exist (Unity export always recompiles)
python3 - <<'PY'
from pathlib import Path
p = Path("/home/saumya/bankez/packages/expo-bankez-unity/android/unityLibrary/build.gradle")
text = p.read_text()
if "BuildIl2CppIfNeeded" not in text and "def BuildIl2Cpp(" in text:
    inject = '''
def BuildIl2CppIfNeeded(String workingDir, String configuration, String architecture, String abi, String[] staticLibraries) {
    def outFile = workingDir + "/src/main/jniLibs/" + abi + "/libil2cpp.so"
    if (new File(outFile).exists()) {
        println "[unityLibrary] Skipping IL2CPP for ${abi} — libil2cpp.so present"
        return
    }
    BuildIl2Cpp(workingDir, configuration, architecture, abi, staticLibraries)
}
'''
    text = text.replace("def BuildIl2Cpp(", inject + "\ndef BuildIl2Cpp(", 1)
    text = text.replace("BuildIl2Cpp(projectDir", "BuildIl2CppIfNeeded(projectDir")
    p.write_text(text)
PY

# unityStreamingAssets in mobile gradle.properties
if [[ -f "$PROPS" ]] && ! grep -q unityStreamingAssets "$PROPS"; then
  echo 'unityStreamingAssets=sample-world-starter.json,sample-world.json,world-catalog.json' >> "$PROPS"
fi

# Embedded Unity manifest — no launcher intent
cat > "$MANIFEST" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
  <uses-feature android:glEsVersion="0x00030000" />
  <uses-feature android:name="android.hardware.vulkan.version" android:required="false" />
  <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
  <uses-feature android:name="android.hardware.touchscreen.multitouch" android:required="false" />
  <uses-feature android:name="android.hardware.touchscreen.multitouch.distinct" android:required="false" />
  <application android:extractNativeLibs="true" tools:replace="android:extractNativeLibs">
    <meta-data android:name="unity.splash-mode" android:value="0" />
    <meta-data android:name="unity.splash-enable" android:value="True" />
    <meta-data android:name="unity.launch-fullscreen" android:value="True" />
    <meta-data android:name="unity.render-outside-safearea" android:value="True" />
    <meta-data android:name="notch.config" android:value="portrait|landscape" />
    <meta-data android:name="unity.auto-report-fully-drawn" android:value="true" />
    <activity android:name="com.unity3d.player.UnityPlayerActivity" android:theme="@style/UnityThemeSelector" android:screenOrientation="fullUser" android:launchMode="singleTask" android:configChanges="mcc|mnc|locale|touchscreen|keyboard|keyboardHidden|navigation|orientation|screenLayout|uiMode|screenSize|smallestScreenSize|fontScale|layoutDirection|density" android:resizeableActivity="false" android:hardwareAccelerated="false" android:exported="false">
      <meta-data android:name="unityplayer.UnityActivity" android:value="true" />
      <meta-data android:name="notch_support" android:value="true" />
    </activity>
  </application>
</manifest>
EOF

echo "→ Patched unityLibrary for Expo embed"
ls -la "$LIB/src/main/jniLibs/" 2>/dev/null || true
