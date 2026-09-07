#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// Headless prep before Android export (batchmode-safe — no dialog boxes).
    /// CLI: Unity -executeMethod Bankez.Build.BankezPhase2Prepare.PrepareForExport
    /// </summary>
    public static class BankezPhase2Prepare
    {
        private const string ScenePath = "Assets/Scenes/MyWorld.unity";

        public static void PrepareForExport()
        {
            BankezKenneyPrefabImporter.ImportAllSilent();
            BankezGameDatabaseSetup.SyncGameDatabaseHeadless();

            if (!System.IO.File.Exists(ScenePath))
            {
                Debug.LogError("[BankezPhase2Prepare] Missing " + ScenePath);
                EditorApplication.Exit(1);
                return;
            }

            var scene = EditorSceneManager.OpenScene(ScenePath, OpenSceneMode.Single);
            if (!MyWorldSceneValidator.ValidateAndFix(scene))
            {
                Debug.LogError("[BankezPhase2Prepare] Scene validation failed.");
                EditorApplication.Exit(1);
                return;
            }

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene);
            AssetDatabase.SaveAssets();

            Debug.Log("[BankezPhase2Prepare] GameDatabase synced + MyWorld scene validated.");
            EditorApplication.Exit(0);
        }
    }
}
#endif
