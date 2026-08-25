#if UNITY_EDITOR
using Bankez.Bridge;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Bankez.Build
{
    /// <summary>Menu: Bankez → Validate MyWorld Scene</summary>
    public static class MyWorldSceneValidator
    {
        private const string ScenePath = "Assets/Scenes/MyWorld.unity";

        [MenuItem("Bankez/Validate MyWorld Scene")]
        public static void ValidateFromMenu()
        {
            if (!System.IO.File.Exists(ScenePath))
            {
                EditorUtility.DisplayDialog("Bankez", "Create " + ScenePath + " first.", "OK");
                return;
            }

            var scene = EditorSceneManager.OpenScene(ScenePath, OpenSceneMode.Single);
            var ok = ValidateAndFix(scene);
            if (ok)
            {
                EditorSceneManager.MarkSceneDirty(scene);
                EditorSceneManager.SaveScene(scene);
                EditorUtility.DisplayDialog("Bankez", "MyWorld scene OK — references wired. Save committed.", "OK");
            }
            else
            {
                EditorUtility.DisplayDialog("Bankez", "Scene validation failed — check Console.", "OK");
            }
        }

        public static bool ValidateAndFix(Scene scene)
        {
            var bridge = Object.FindObjectOfType<BankezBridge>();
            var world = Object.FindObjectOfType<WorldSceneController>();

            if (bridge == null)
            {
                Debug.LogError("[Bankez] Missing BankezBridge — add script to root GameObject named BankezBridge.");
                return false;
            }

            if (world == null)
            {
                Debug.LogError("[Bankez] Missing WorldSceneController.");
                return false;
            }

            if (bridge.gameObject.name != "BankezBridge")
            {
                Debug.LogWarning("[Bankez] Renaming bridge GameObject → BankezBridge (required for Android SendMessage).");
                bridge.gameObject.name = "BankezBridge";
            }

            var buildingsRoot = GameObject.Find("BuildingsRoot")?.transform;
            var playerSpawn = GameObject.Find("PlayerSpawn")?.transform;

            var bridgeSo = new SerializedObject(bridge);
            var worldSo = new SerializedObject(world);

            bridgeSo.FindProperty("worldScene").objectReferenceValue = world;
            bridgeSo.ApplyModifiedPropertiesWithoutUndo();

            if (buildingsRoot != null)
            {
                worldSo.FindProperty("buildingsRoot").objectReferenceValue = buildingsRoot;
            }

            if (playerSpawn != null)
            {
                worldSo.FindProperty("playerSpawn").objectReferenceValue = playerSpawn;
            }

            worldSo.ApplyModifiedPropertiesWithoutUndo();

            Debug.Log("[Bankez] Scene validated: bridge=" + bridge.name + ", world=" + world.name);
            Debug.Log("[Bankez] Tip: run Bankez → Setup Player System (Phase 2) for movement + camera.");
            return true;
        }
    }
}
#endif
