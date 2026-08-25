#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// CLI: Unity -executeMethod Bankez.Build.AndroidExporter.Export
    /// Configure output path to packages/expo-bankez-unity/android/unityLibrary
    /// </summary>
    public static class AndroidExporter
    {
        private const string OutputDir = "../../packages/expo-bankez-unity/android/unityLibrary";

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

            // Export folder — Unity creates unityLibrary/ inside this path.
            var exportRoot = Path.GetFullPath(Path.Combine(Application.dataPath, OutputDir));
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

            Debug.Log("[AndroidExporter] Exported Android project to " + exportRoot);
            Debug.Log("[AndroidExporter] Next: cd apps/mobile && npx expo run:android");
            EditorApplication.Exit(0);
        }
    }
}
#endif
