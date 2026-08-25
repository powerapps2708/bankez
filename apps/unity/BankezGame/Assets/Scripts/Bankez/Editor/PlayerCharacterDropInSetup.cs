#if UNITY_EDITOR
using System.IO;
using Bankez.Player;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>Phase 2C — production drop-in pipeline, prefab upgrade, clip wiring.</summary>
    public static class PlayerCharacterDropInSetup
    {
        private const string PrefabPath = "Assets/Characters/Player/Prefabs/PlayerCharacter.prefab";
        private const string AnimatorPath = "Assets/Characters/Player/Animations/PlayerLocomotion.controller";
        private const string ModelsFolder = "Assets/Characters/Player/Models";

        [MenuItem("Bankez/Setup Player System (Phase 2C — Production Character Drop-In)")]
        public static void RunPhase2C()
        {
            PlayerSystemSetup.EnsureCharacterFolders();
            WriteAssetSpec();

            var settings = new PlayerMovementSettings();
            var animator = PlayerAnimatorBuilder.BuildOrUpgrade(AnimatorPath, settings);
            var prefab = UpgradePrefab(animator);
            PlayerSystemSetup.WireScenePublic(prefab);

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            var hasModel = HasProductionModelAsset();
            var message = hasModel
                ? "Phase 2C ready.\n\nProduction model detected in Models/.\nRun: Bankez → Wire Production Model To Prefab"
                : "Phase 2C ready.\n\nEXTERNAL ASSET REQUIRED\n\nImport BankezHero.fbx into:\nAssets/Characters/Player/Models/\n\nThen run:\nBankez → Wire Production Model To Prefab\nBankez → Assign Production Animation Clips";

            EditorUtility.DisplayDialog("Bankez Phase 2C", message, "OK");
        }

        [MenuItem("Bankez/Wire Production Model To Prefab")]
        public static void WireProductionModel()
        {
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
            if (prefab == null)
            {
                EditorUtility.DisplayDialog("Bankez", "PlayerCharacter.prefab not found. Run Phase 2C setup first.", "OK");
                return;
            }

            var modelAsset = FindHeroModelAsset();
            if (modelAsset == null)
            {
                EditorUtility.DisplayDialog(
                    "Bankez",
                    "EXTERNAL ASSET REQUIRED\n\nPlace humanoid FBX in:\nAssets/Characters/Player/Models/\n\nSuggested name: BankezHero.fbx",
                    "OK");
                return;
            }

            var prefabRoot = PrefabUtility.LoadPrefabContents(PrefabPath);
            try
            {
                var visualRoot = prefabRoot.transform.Find("VisualRoot");
                if (visualRoot == null)
                {
                    EditorUtility.DisplayDialog("Bankez", "VisualRoot missing on prefab.", "OK");
                    return;
                }

                var productionRoot = visualRoot.Find(PlayerModelDropIn.ProductionRootName);
                if (productionRoot == null)
                {
                    EditorUtility.DisplayDialog("Bankez", "ProductionModel root missing on prefab.", "OK");
                    return;
                }

                ClearChildren(productionRoot);

                var instance = (GameObject)PrefabUtility.InstantiatePrefab(modelAsset, productionRoot);
                instance.name = modelAsset.name;
                instance.transform.localPosition = Vector3.zero;
                instance.transform.localRotation = Quaternion.identity;
                instance.transform.localScale = Vector3.one;
                instance.SetActive(true);

                var animator = instance.GetComponentInChildren<Animator>();
                if (animator != null)
                {
                    var controller = AssetDatabase.LoadAssetAtPath<AnimatorController>(AnimatorPath);
                    if (controller != null)
                    {
                        animator.applyRootMotion = false;
                        animator.runtimeAnimatorController = controller;
                    }
                }

                FinalizePrefabReferences(prefabRoot, productionRoot, instance);
                PrefabUtility.SaveAsPrefabAsset(prefabRoot, PrefabPath);
                Debug.Log($"[Bankez] Wired production model '{modelAsset.name}' into PlayerCharacter.prefab.");
                EditorUtility.DisplayDialog(
                    "Bankez",
                    $"Wired {modelAsset.name} into PlayerCharacter.prefab.\n\nProduction model ON · Placeholder OFF\n\nNext:\nBankez → Assign Production Animation Clips",
                    "OK");
            }
            finally
            {
                PrefabUtility.UnloadPrefabContents(prefabRoot);
            }
        }

        [MenuItem("Bankez/Activate Production Character On Prefab")]
        public static void ActivateProductionOnPrefab()
        {
            var prefabRoot = PrefabUtility.LoadPrefabContents(PrefabPath);
            try
            {
                var visualRoot = prefabRoot.transform.Find("VisualRoot");
                var productionRoot = visualRoot?.Find(PlayerModelDropIn.ProductionRootName);
                var placeholder = visualRoot?.Find(PlayerCharacterFactory.PlaceholderLabel);
                GameObject heroInstance = null;
                if (productionRoot != null && productionRoot.childCount > 0)
                {
                    heroInstance = productionRoot.GetChild(0).gameObject;
                }

                FinalizePrefabReferences(prefabRoot, productionRoot, heroInstance);
                PrefabUtility.SaveAsPrefabAsset(prefabRoot, PrefabPath);
                EditorUtility.DisplayDialog("Bankez", "Production character activated on prefab.\nPlaceholder disabled.", "OK");
            }
            finally
            {
                PrefabUtility.UnloadPrefabContents(prefabRoot);
            }
        }

        private static void FinalizePrefabReferences(
            GameObject prefabRoot,
            Transform productionRoot,
            GameObject heroInstance)
        {
            var visualRoot = prefabRoot.transform.Find("VisualRoot");
            var placeholder = visualRoot?.Find(PlayerCharacterFactory.PlaceholderLabel);

            if (productionRoot != null) productionRoot.gameObject.SetActive(true);
            if (placeholder != null) placeholder.gameObject.SetActive(false);

            var visuals = prefabRoot.GetComponent<PlayerCharacterVisuals>();
            var dropIn = prefabRoot.GetComponent<PlayerModelDropIn>();
            var bootstrap = prefabRoot.GetComponent<PlayerCharacterBootstrap>();
            var animation = prefabRoot.GetComponent<PlayerAnimationController>();
            var idle = prefabRoot.GetComponent<PlayerIdleVariation>();
            var movement = prefabRoot.GetComponent<PlayerMovementController>();
            var heroAnimator = heroInstance != null
                ? heroInstance.GetComponentInChildren<Animator>()
                : productionRoot?.GetComponentInChildren<Animator>();

            WireSerialized(dropIn, "productionRoot", productionRoot);
            WireSerialized(dropIn, "visuals", visuals);
            WireSerialized(dropIn, "animationController", animation);

            WireSerialized(bootstrap, "modelDropIn", dropIn);
            WireSerialized(bootstrap, "visuals", visuals);
            WireSerialized(bootstrap, "movement", movement);
            WireSerialized(bootstrap, "idleVariation", idle);

            WireSerialized(animation, "animator", heroAnimator);
            WireSerialized(visuals, "animator", heroAnimator);
            WireSerialized(animation, "movement", movement);
            WireSerialized(animation, "visuals", visuals);
            WireSerialized(animation, "idleVariation", idle);

            var locomotion = AssetDatabase.LoadAssetAtPath<RuntimeAnimatorController>(AnimatorPath);
            WireSerialized(animation, "locomotionController", locomotion);
            if (heroAnimator != null && locomotion != null && heroAnimator.runtimeAnimatorController == null)
            {
                heroAnimator.runtimeAnimatorController = locomotion;
            }

            if (visuals != null && productionRoot != null && placeholder != null)
            {
                visuals.SetProductionModelActive(true);
                visuals.AlignProductionModelFeetToGround(0.92f);
            }
        }

        private static void WireSerialized(Object target, string propName, Object value)
        {
            if (target == null) return;
            var so = new SerializedObject(target);
            var prop = so.FindProperty(propName);
            if (prop != null)
            {
                prop.objectReferenceValue = value;
                so.ApplyModifiedPropertiesWithoutUndo();
            }
        }

        private static GameObject UpgradePrefab(AnimatorController animator)
        {
            GameObject temp;
            var existing = AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
            if (existing != null)
            {
                temp = PrefabUtility.LoadPrefabContents(PrefabPath);
            }
            else
            {
                temp = PlayerCharacterFactory.CreateTemporaryPlaceholder();
                temp.name = "PlayerCharacter";
            }

            EnsureComponent<PlayerModelDropIn>(temp);
            EnsureComponent<PlayerCharacterBootstrap>(temp);
            EnsureComponent<PlayerIdleVariation>(temp);

            var animatorComp = temp.GetComponentInChildren<Animator>();
            if (animatorComp != null && animator != null)
            {
                animatorComp.runtimeAnimatorController = animator;
            }

            if (temp.GetComponentInChildren<PlayerFootIK>() == null)
            {
                var animatorRoot = temp.transform.Find("VisualRoot/AnimatorRoot");
                if (animatorRoot != null)
                {
                    animatorRoot.gameObject.AddComponent<PlayerFootIK>();
                }
            }

            var prefab = PrefabUtility.SaveAsPrefabAsset(temp, PrefabPath);
            if (existing != null)
            {
                PrefabUtility.UnloadPrefabContents(temp);
            }
            else
            {
                Object.DestroyImmediate(temp);
            }

            return prefab;
        }

        private static T EnsureComponent<T>(GameObject go) where T : Component
        {
            var comp = go.GetComponent<T>();
            return comp != null ? comp : go.AddComponent<T>();
        }

        private static bool HasProductionModelAsset()
        {
            return FindHeroModelAsset() != null;
        }

        private static GameObject FindHeroModelAsset()
        {
            if (!AssetDatabase.IsValidFolder(ModelsFolder)) return null;

            var guids = AssetDatabase.FindAssets("t:GameObject", new[] { ModelsFolder });
            foreach (var guid in guids)
            {
                var path = AssetDatabase.GUIDToAssetPath(guid);
                if (path.Contains("@")) continue;

                var go = AssetDatabase.LoadAssetAtPath<GameObject>(path);
                if (go == null) continue;

                var animator = go.GetComponentInChildren<Animator>();
                if (animator != null)
                {
                    return go;
                }
            }

            return null;
        }

        private static void ClearChildren(Transform parent)
        {
            for (var i = parent.childCount - 1; i >= 0; i--)
            {
                Object.DestroyImmediate(parent.GetChild(i).gameObject);
            }
        }

        private static void WriteAssetSpec()
        {
            var specPath = Path.Combine(Application.dataPath, "Characters/Player/ASSET-SPEC.md");
            if (File.Exists(specPath)) return;

            File.WriteAllText(specPath, AssetSpecContent);
            AssetDatabase.Refresh();
        }

        private const string AssetSpecContent = @"# Bankez Hero — EXTERNAL ASSET REQUIRED

## Model
- File: `Models/BankezHero.fbx`
- Rig: Humanoid
- Tris: 8k–15k mobile target
- Style: premium youthful mobile-game hero

## Animations (import to `Animations/`)
- Idle, Walk, Run, Jump

## Unity steps
1. Drop FBX into `Models/`
2. Bankez → Wire Production Model To Prefab
3. Import Mixamo clips to `Animations/`
4. Bankez → Assign Production Animation Clips
5. Play MyWorld
";
    }
}
#endif
