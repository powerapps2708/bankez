#if UNITY_EDITOR
using System.Collections.Generic;
using System.IO;
using Bankez.Data;
using Bankez.Environment;
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// Phase 2 — generates GameDatabase.asset + buildable definitions from API catalog slugs.
    /// Menu: Bankez → Phase 2 → Sync Game Database
    /// </summary>
    public static class BankezGameDatabaseSetup
    {
        private const string ResourcesRoot = "Assets/Resources/Bankez";
        private const string BuildablesDir = "Assets/Resources/Bankez/Buildables";
        private const string DatabasePath = "Assets/Resources/Bankez/GameDatabase.asset";
        private const string PrefabRoot = "Assets/Environment/Prefabs/";

        private static readonly (string slug, string name, string assetKey, int cost, int w, int h, bool interior)[] LandCatalog =
        {
            ("starter-tent", "Study Tent", "bld-tent", 0, 2, 2, true),
            ("starter-house", "Starter House", "bld-house", 150, 3, 3, true),
            ("cozy-cottage", "Cozy Cottage", "bld-cottage", 280, 4, 3, true),
            ("corner-shop", "Corner Shop", "bld-shop", 220, 3, 2, true),
            ("pet-house", "Pet House", "bld-pethouse", 90, 2, 2, false),
            ("starter-tree", "Focus Tree", "bld-tree", 30, 1, 1, false),
            ("garden-bench", "Garden Bench", "bld-bench", 50, 1, 1, false),
            ("street-lamp", "Street Lamp", "bld-lamp", 35, 1, 1, false),
            ("coin-fountain", "Coin Fountain", "bld-fountain", 80, 2, 2, false),
            ("word-library", "Word Library", "bld-library", 200, 3, 2, true),
            ("logic-lab", "Logic Lab", "bld-lab", 220, 2, 2, true),
            ("quant-tower", "Quant Tower", "bld-tower", 300, 2, 3, false),
            ("knowledge-hall", "Hall of Knowledge", "bld-hall", 500, 4, 2, true),
            ("boss-trophy", "Boss Trophy", "bld-trophy", 180, 1, 1, false),
            ("flower-bed", "Flower Bed", "bld-flowers", 40, 2, 1, false),
            ("arena-gate", "Arena Gate", "arena-gate", 80, 2, 1, false),
            ("arena-ring", "Arena Ring", "arena-ring", 0, 4, 3, false),
        };

        [MenuItem("Bankez/Phase 2/Sync Game Database")]
        public static void SyncGameDatabase()
        {
            EnsureDirectory(ResourcesRoot);
            EnsureDirectory(BuildablesDir);

            var definitions = new List<BankezBuildableItemDefinition>();
            foreach (var entry in LandCatalog)
            {
                var def = CreateOrUpdateBuildable(entry);
                definitions.Add(def);
            }

            var database = AssetDatabase.LoadAssetAtPath<BankezGameDatabase>(DatabasePath);
            if (database == null)
            {
                database = ScriptableObject.CreateInstance<BankezGameDatabase>();
                AssetDatabase.CreateAsset(database, DatabasePath);
            }

            database.buildables = definitions.ToArray();
            EditorUtility.SetDirty(database);

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            EditorUtility.DisplayDialog(
                "Bankez Phase 2",
                $"Synced {definitions.Count} buildable definitions.\n\n" +
                $"GameDatabase: {DatabasePath}\n\n" +
                "Next: Play MyWorld — placements spawn via assetKey → prefab.",
                "OK");
        }

        [MenuItem("Bankez/Phase 2/Validate Buildable Coverage")]
        public static void ValidateCoverage()
        {
            var missing = new List<string>();
            foreach (var entry in LandCatalog)
            {
                if (!BankezBuildableAssetMap.TryGet(entry.assetKey, out var map) &&
                    !BankezShopCatalog.TryGet(entry.slug, out _))
                {
                    missing.Add($"{entry.slug} ({entry.assetKey})");
                }
            }

            EditorUtility.DisplayDialog(
                "Buildable Validation",
                missing.Count == 0
                    ? "All land catalog entries have assetKey mappings."
                    : "Missing mappings:\n" + string.Join("\n", missing),
                "OK");
        }

        private static BankezBuildableItemDefinition CreateOrUpdateBuildable(
            (string slug, string name, string assetKey, int cost, int w, int h, bool interior) entry)
        {
            var path = $"{BuildablesDir}/{entry.slug}.asset";
            var def = AssetDatabase.LoadAssetAtPath<BankezBuildableItemDefinition>(path);
            if (def == null)
            {
                def = ScriptableObject.CreateInstance<BankezBuildableItemDefinition>();
                AssetDatabase.CreateAsset(def, path);
            }

            def.itemId = entry.slug;
            def.displayName = entry.name;
            def.assetKey = entry.assetKey;
            def.coinCost = entry.cost;
            def.gridWidth = entry.w;
            def.gridHeight = entry.h;
            def.hasInterior = entry.interior;
            def.unlockedByDefault = entry.cost == 0;

            if (BankezBuildableAssetMap.TryGet(entry.assetKey, out var map))
            {
                def.category = map.Category;
                def.placeholderFactoryMethod = map.FactoryMethod;
                if (map.HasPrefab)
                {
                    def.prefab = AssetDatabase.LoadAssetAtPath<GameObject>(PrefabRoot + map.PrefabName + ".prefab");
                }
            }

            EditorUtility.SetDirty(def);
            return def;
        }

        private static void EnsureDirectory(string path)
        {
            if (!AssetDatabase.IsValidFolder(path))
            {
                var parts = path.Split('/');
                var current = parts[0];
                for (var i = 1; i < parts.Length; i++)
                {
                    var next = current + "/" + parts[i];
                    if (!AssetDatabase.IsValidFolder(next))
                    {
                        AssetDatabase.CreateFolder(current, parts[i]);
                    }

                    current = next;
                }
            }

            if (!Directory.Exists(path))
            {
                Directory.CreateDirectory(path);
            }
        }
    }
}
#endif
