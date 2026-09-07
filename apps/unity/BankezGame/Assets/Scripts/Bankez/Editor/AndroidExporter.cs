#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// CLI: Unity -executeMethod Bankez.Build.AndroidExporter.Export
    /// Stages Gradle export, then copies inner unityLibrary module to packages/expo-bankez-unity/android/unityLibrary
    /// </summary>
    public static class AndroidExporter
    {
        private const string StagingDir = "../../../../packages/expo-bankez-unity/android/_unityExportStaging";
        private const string FinalModuleDir = "../../../../packages/expo-bankez-unity/android/unityLibrary";

        public static void Export()
        {
            var scenes = new[] { "Assets/Scenes/MyWorld.unity" };
            var scenePath = scenes[0].Replace("Assets/", Application.dataPath + "/");
            if (!File.Exists(scenePath))
            {
                Debug.LogError("[AndroidExporter] Missing " + scenes[0] + " — create MyWorld scene first.");
                EditorApplication.Exit(1);
                return;
            }

            EditorUserBuildSettings.exportAsGoogleAndroidProject = true;
            EditorUserBuildSettings.androidBuildSystem = AndroidBuildSystem.Gradle;
            EditorUserBuildSettings.buildAppBundle = false;

            // ARM64 + IL2CPP required for modern Android (Redmi Note 13 5G, etc.).
            PlayerSettings.SetScriptingBackend(BuildTargetGroup.Android, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures =
                AndroidArchitecture.ARM64 | AndroidArchitecture.ARMv7;
            AssetDatabase.SaveAssets();

            Debug.Log("[AndroidExporter] Scripting: IL2CPP, ABIs: " + PlayerSettings.Android.targetArchitectures);

            var exportRoot = Path.GetFullPath(Path.Combine(Application.dataPath, StagingDir));
            if (Directory.Exists(exportRoot))
            {
                Directory.Delete(exportRoot, true);
            }

            Directory.CreateDirectory(exportRoot);

            var options = new BuildPlayerOptions
            {
                scenes = scenes,
                locationPathName = exportRoot,
                target = BuildTarget.Android,
                options = BuildOptions.CompressWithLz4,
            };

            var report = BuildPipeline.BuildPlayer(options);

            if (report.summary.result != BuildResult.Succeeded)
            {
                Debug.LogError("[AndroidExporter] Export failed: " + report.summary.result);
                EditorApplication.Exit(1);
                return;
            }

            var innerModule = Path.Combine(exportRoot, "unityLibrary");
            if (!Directory.Exists(innerModule))
            {
                Debug.LogError("[AndroidExporter] Missing inner unityLibrary module at " + innerModule);
                EditorApplication.Exit(1);
                return;
            }

            var finalDest = Path.GetFullPath(Path.Combine(Application.dataPath, FinalModuleDir));
            if (Directory.Exists(finalDest))
            {
                Directory.Delete(finalDest, true);
            }

            FileUtil.CopyFileOrDirectory(innerModule, finalDest);

            Debug.Log("[AndroidExporter] Exported unityLibrary module to " + finalDest);
            Debug.Log("[AndroidExporter] Next: cd apps/mobile && EXPO_PUBLIC_UNITY_WORLD=true npx expo run:android");
            EditorApplication.Exit(0);
        }
    }
}
#endif
