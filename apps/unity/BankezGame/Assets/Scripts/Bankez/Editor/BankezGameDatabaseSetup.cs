#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using Bankez.Data;
using Bankez.Environment;
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// Generates GameDatabase.asset + buildable definitions from StreamingAssets/world-catalog.json.
    /// Menu: Bankez → Phase 2 → Sync Game Database
    /// </summary>
    public static class BankezGameDatabaseSetup
    {
        private const string ResourcesRoot = "Assets/Resources/Bankez";
        private const string BuildablesDir = "Assets/Resources/Bankez/Buildables";
        private const string DatabasePath = "Assets/Resources/Bankez/GameDatabase.asset";
        private const string KenneyPrefabRoot = "Assets/Resources/Bankez/Kenney/";
        private const string TempPrefabRoot = "Assets/Environment/Prefabs/";
        private const string CatalogJsonPath = "Assets/StreamingAssets/world-catalog.json";

        [MenuItem("Bankez/Phase 2/Sync Game Database")]
        public static void SyncGameDatabase()
        {
            var count = SyncGameDatabaseHeadless();
            EditorUtility.DisplayDialog(
                "Bankez Phase 2",
                $"Synced {count} buildable definitions.\n\n" +
                $"GameDatabase: {DatabasePath}\n\n" +
                "Kenney prefabs assigned where modelGlb is set.",
                "OK");
        }

        /// <summary>Batchmode-safe — no UI dialogs.</summary>
        public static int SyncGameDatabaseHeadless()
        {
            EnsureDirectory(ResourcesRoot);
            EnsureDirectory(BuildablesDir);

            var entries = LoadCatalogEntries();
            var definitions = new List<BankezBuildableItemDefinition>();

            foreach (var entry in entries)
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

            Debug.Log($"[Bankez] Synced {definitions.Count} buildables → {DatabasePath}");
            return definitions.Count;
        }

        [MenuItem("Bankez/Phase 2/Validate Buildable Coverage")]
        public static void ValidateCoverage()
        {
            var missing = new List<string>();
            foreach (var entry in LoadCatalogEntries())
            {
                if (!string.IsNullOrEmpty(entry.modelGlb))
                {
                    var slug = BankezKenneyPrefabRegistry.SlugFromModelGlb(entry.modelGlb);
                    var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(KenneyPrefabRoot + slug + ".prefab");
                    if (prefab == null)
                        missing.Add($"{entry.slug} → {entry.modelGlb}");
                    continue;
                }

                if (!BankezBuildableAssetMap.TryGet(entry.assetKey, out _))
                    missing.Add($"{entry.slug} ({entry.assetKey})");
            }

            EditorUtility.DisplayDialog(
                "Buildable Validation",
                missing.Count == 0
                    ? "All catalog entries resolve to prefabs or factory methods."
                    : "Missing prefabs:\n" + string.Join("\n", missing),
                "OK");
        }

        private static List<CatalogEntryJson> LoadCatalogEntries()
        {
            var fullPath = Path.Combine(Application.dataPath, "StreamingAssets/world-catalog.json");
            if (!File.Exists(fullPath))
            {
                Debug.LogWarning("[Bankez] Missing world-catalog.json — run npm run sync:unity-catalog");
                return new List<CatalogEntryJson>();
            }

            var json = File.ReadAllText(fullPath);
            var wrapper = JsonUtility.FromJson<WorldCatalogJsonWrapper>(json);
            if (wrapper?.entries == null || wrapper.entries.Length == 0)
            {
                Debug.LogWarning("[Bankez] world-catalog.json has no entries.");
                return new List<CatalogEntryJson>();
            }

            return new List<CatalogEntryJson>(wrapper.entries);
        }

        private static BankezBuildableItemDefinition CreateOrUpdateBuildable(CatalogEntryJson entry)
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
            def.coinCost = entry.coinPrice;
            def.gridWidth = entry.width;
            def.gridHeight = entry.height;
            def.hasInterior = entry.hasInterior;
            def.unlockedByDefault = entry.coinPrice == 0;
            def.category = MapCategory(entry.category, entry.zone);

            def.prefab = ResolvePrefab(entry);
            def.placeholderFactoryMethod = def.prefab == null
                ? ResolveFactoryMethod(entry.assetKey)
                : null;

            EditorUtility.SetDirty(def);
            return def;
        }

        private static GameObject ResolvePrefab(CatalogEntryJson entry)
        {
            if (!string.IsNullOrEmpty(entry.modelGlb))
            {
                var slug = BankezKenneyPrefabRegistry.SlugFromModelGlb(entry.modelGlb);
                if (!string.IsNullOrEmpty(slug))
                {
                    var kenney = AssetDatabase.LoadAssetAtPath<GameObject>(KenneyPrefabRoot + slug + ".prefab");
                    if (kenney != null) return kenney;
                }
            }

            if (BankezBuildableAssetMap.TryGet(entry.assetKey, out var map) && map.HasPrefab)
            {
                return AssetDatabase.LoadAssetAtPath<GameObject>(TempPrefabRoot + map.PrefabName + ".prefab");
            }

            return null;
        }

        private static string ResolveFactoryMethod(string assetKey)
        {
            if (BankezBuildableAssetMap.TryGet(assetKey, out var map) &&
                !string.IsNullOrEmpty(map.FactoryMethod))
            {
                return map.FactoryMethod;
            }

            return null;
        }

        private static BankezItemCategory MapCategory(string category, string zone)
        {
            if (zone == "arena") return BankezItemCategory.ArenaUpgrade;
            if (zone == "interior")
            {
                return category switch
                {
                    "floor" => BankezItemCategory.Decoration,
                    "furniture" or "light" or "art" or "decoration" => BankezItemCategory.Decoration,
                    "pet" => BankezItemCategory.Pet,
                    "npc" => BankezItemCategory.Npc,
                    "shop" => BankezItemCategory.Shop,
                    "trophy" => BankezItemCategory.Decoration,
                    _ => BankezItemCategory.Decoration,
                };
            }

            return category switch
            {
                "house" or "landmark" or "trophy" => BankezItemCategory.Building,
                "shop" => BankezItemCategory.Shop,
                "pet" => BankezItemCategory.Pet,
                "garden" or "path" or "decoration" => BankezItemCategory.Decoration,
                _ => BankezItemCategory.Building,
            };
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
                        AssetDatabase.CreateFolder(current, parts[i]);
                    current = next;
                }
            }

            if (!Directory.Exists(path))
                Directory.CreateDirectory(path);
        }

        [Serializable]
        private sealed class WorldCatalogJsonWrapper
        {
            public int version;
            public CatalogEntryJson[] entries;
        }

        [Serializable]
        private sealed class CatalogEntryJson
        {
            public string slug;
            public string name;
            public string category;
            public string zone;
            public int coinPrice;
            public int unlockLevel;
            public string assetKey;
            public string modelGlb;
            public int width;
            public int height;
            public bool hasInterior;
        }
    }
}
#endif
