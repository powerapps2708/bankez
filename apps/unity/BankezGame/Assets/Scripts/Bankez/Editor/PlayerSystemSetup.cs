#if UNITY_EDITOR
using System.IO;
using Bankez.Bridge;
using Bankez.Player;
using UnityEditor;
using UnityEditor.Animations;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Bankez.Build
{
    public static class PlayerSystemSetup
    {
        private const string PrefabPath = "Assets/Characters/Player/Prefabs/PlayerCharacter.prefab";
        private const string AnimatorPath = "Assets/Characters/Player/Animations/PlayerLocomotion.controller";

        [MenuItem("Bankez/Setup Player System (Phase 2)")]
        public static void SetupPhase2() => RunSetup("Phase 2");

        [MenuItem("Bankez/Setup Player System (Phase 2B — Production Architecture)")]
        public static void SetupPhase2B() => RunSetup("Phase 2B");

        public static void EnsureCharacterFolders() => EnsureFolders();

        public static void WireScenePublic(GameObject prefab) => WireScene(prefab);

        private static void RunSetup(string label)
        {
            EnsureFolders();

            var settings = new PlayerMovementSettings();
            var animator = PlayerAnimatorBuilder.BuildOrLoad(AnimatorPath, settings);
            var prefab = CreateOrUpdatePrefab(animator);
            WireScene(prefab);
            AssetDatabase.SaveAssets();

            EditorUtility.DisplayDialog(
                "Bankez",
                $"{label} player system ready.\n\n" +
                "Play → Game tab\n" +
                "WASD walk · Shift run · Space jump · RMB drag · Scroll zoom · [ ] FOV · O arena overview\n\n" +
                "CODE IS READY — import production humanoid FBX + Mixamo clips.",
                "OK");
        }

        private static void EnsureFolders()
        {
            var basePath = Path.Combine(Application.dataPath, "Characters/Player");
            Directory.CreateDirectory(Path.Combine(basePath, "Models"));
            Directory.CreateDirectory(Path.Combine(basePath, "Materials"));
            Directory.CreateDirectory(Path.Combine(basePath, "Textures"));
            Directory.CreateDirectory(Path.Combine(basePath, "Animations"));
            Directory.CreateDirectory(Path.Combine(basePath, "Prefabs"));
            Directory.CreateDirectory(Path.Combine(basePath, "Customization"));
            AssetDatabase.Refresh();
        }

        private static GameObject CreateOrUpdatePrefab(AnimatorController animator)
        {
            var temp = PlayerCharacterFactory.CreateTemporaryPlaceholder();
            temp.name = "PlayerCharacter";

            var animatorComp = temp.GetComponentInChildren<Animator>();
            if (animatorComp != null && animator != null)
            {
                animatorComp.runtimeAnimatorController = animator;
            }

            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
            prefab = PrefabUtility.SaveAsPrefabAsset(temp, PrefabPath);
            Object.DestroyImmediate(temp);
            return prefab;
        }

        private static void WireScene(GameObject prefab)
        {
            var world = Object.FindObjectOfType<WorldSceneController>();
            if (world == null)
            {
                Debug.LogWarning("[Bankez] Open MyWorld.unity first.");
                return;
            }

            var cam = Camera.main;
            PlayerCameraController cameraController = null;
            if (cam != null)
            {
                cameraController = cam.GetComponent<PlayerCameraController>() ??
                                   cam.gameObject.AddComponent<PlayerCameraController>();
            }

            var input = Object.FindObjectOfType<EditorKeyboardInputSource>();
            if (input == null)
            {
                input = new GameObject("GameplayInput").AddComponent<EditorKeyboardInputSource>();
            }

            if (Object.FindObjectOfType<GameplayInputRouter>() == null)
            {
                var router = new GameObject("GameplayInputRouter").AddComponent<GameplayInputRouter>();
                router.SetSource(input);
            }

            var spawner = world.GetComponent<PlayerSpawnController>() ??
                          world.gameObject.AddComponent<PlayerSpawnController>();

            var spawnerSo = new SerializedObject(spawner);
            spawnerSo.FindProperty("playerPrefab").objectReferenceValue = prefab;
            spawnerSo.FindProperty("cameraController").objectReferenceValue = cameraController;
            spawnerSo.FindProperty("editorInput").objectReferenceValue = input;
            spawnerSo.ApplyModifiedPropertiesWithoutUndo();

            var worldSo = new SerializedObject(world);
            worldSo.FindProperty("playerSpawner").objectReferenceValue = spawner;
            worldSo.ApplyModifiedPropertiesWithoutUndo();

            EditorSceneManager.MarkSceneDirty(SceneManager.GetActiveScene());
        }
    }
}
#endif
