#if UNITY_EDITOR
using System.IO;
using Bankez.Environment;
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    public static class BankezEnvironmentKitSetup
    {
        private const string PrefabRoot = "Assets/Environment/Prefabs";

        [MenuItem("Bankez/Build Environment Kit (Phase 3B)")]
        public static void BuildEnvironmentKit()
        {
            Directory.CreateDirectory(Path.Combine(Application.dataPath, "Environment/Prefabs"));
            AssetDatabase.Refresh();

            SavePrefab(BankezEnvironmentKitFactory.CreateGround(
                "TEMP_Ground", new Vector3(40f, 1f, 40f), BankezEnvironmentPalette.GrassMat), "TEMP_Ground");
            SavePrefab(BankezEnvironmentKitFactory.CreatePath(
                "TEMP_Path", new Vector3(3f, 0.06f, 6f), BankezEnvironmentPalette.PathMat), "TEMP_Path");
            SavePrefab(BankezEnvironmentKitFactory.CreateTree("TEMP_Tree"), "TEMP_Tree");
            SavePrefab(BankezEnvironmentKitFactory.CreateBush("TEMP_Bush"), "TEMP_Bush");
            SavePrefab(BankezEnvironmentKitFactory.CreateRock("TEMP_Rock"), "TEMP_Rock");
            SavePrefab(BankezEnvironmentKitFactory.CreateLamp("TEMP_Lamp"), "TEMP_Lamp");
            SavePrefab(BankezEnvironmentKitFactory.CreateFenceSegment(
                "TEMP_Fence", new Vector3(3f, 0.12f, 0.12f)), "TEMP_Fence");
            SavePrefab(BankezEnvironmentKitFactory.CreateStyledBuilding(
                "TEMP_House", new Vector3(5f, 3.2f, 4.5f), isHouse: true), "TEMP_House");
            SavePrefab(BankezEnvironmentKitFactory.CreateModularBuilding(
                "TEMP_Building", new Vector3(4f, 4f, 4f), BankezEnvironmentKitFactory.BuildingStyle.Shop), "TEMP_Building");
            SavePrefab(BankezEnvironmentKitFactory.CreateCoreLandmark(), "BANKez_CORE_LANDMARK");
            SavePrefab(BankezEnvironmentKitFactory.CreateArenaGateway(), "TEMP_ArenaGateway");
            SavePrefab(BankezEnvironmentKitFactory.CreateRewardPlatform(), "TEMP_RewardArea");
            SavePrefab(BankezEnvironmentKitFactory.CreateRewardChest("TEMP_RewardChest"), "TEMP_RewardChest");
            SavePrefab(BankezEnvironmentKitFactory.CreateBuildSlotMarker("TEMP_BuildSlot"), "TEMP_BuildSlot");

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            EditorUtility.DisplayDialog(
                "Bankez Phase 3B",
                "Environment kit prefabs saved under Assets/Environment/Prefabs/.\n\n" +
                "All TEMP_* assets are placeholders — EXTERNAL PRODUCTION ASSET REQUIRED.\n\n" +
                "Press Play in MyWorld to see the composed personal plot.",
                "OK");
        }

        private static void SavePrefab(GameObject instance, string name)
        {
            var path = $"{PrefabRoot}/{name}.prefab";
            PrefabUtility.SaveAsPrefabAsset(instance, path);
            Object.DestroyImmediate(instance);
        }
    }
}
#endif
