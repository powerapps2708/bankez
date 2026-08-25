using System.Collections.Generic;
using Bankez.Environment;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Resolves environment prefabs — editor AssetDatabase + runtime via GameDatabase SO refs.
    /// </summary>
    public static class BankezEnvironmentPrefabResolver
    {
        private const string PrefabRoot = "Assets/Environment/Prefabs/";
        private static readonly Dictionary<string, GameObject> RuntimeCache = new();

        public static GameObject TryLoad(BankezBuildingCategory category)
        {
            var path = category switch
            {
                BankezBuildingCategory.PlayerHouse => PrefabRoot + "TEMP_House.prefab",
                BankezBuildingCategory.BuildingMedium or BankezBuildingCategory.BuildingSmall
                    or BankezBuildingCategory.SocialBuilding => PrefabRoot + "TEMP_Building.prefab",
                BankezBuildingCategory.ArenaBuilding => PrefabRoot + "TEMP_ArenaGateway.prefab",
                BankezBuildingCategory.Landmark => PrefabRoot + "BANKez_CORE_LANDMARK.prefab",
                _ => null,
            };

            if (string.IsNullOrEmpty(path)) return null;
            return LoadPrefabAtPath(path);
        }

        public static GameObject TryLoadByAssetKey(string assetKey)
        {
            if (string.IsNullOrEmpty(assetKey)) return null;

            if (RuntimeCache.TryGetValue(assetKey, out var cached) && cached != null)
                return cached;

            var fromDb = Bankez.Data.BankezGameDatabase.Instance.TryGetPrefabByAssetKey(assetKey);
            if (fromDb != null)
            {
                RuntimeCache[assetKey] = fromDb;
                return fromDb;
            }

            if (BankezBuildableAssetMap.TryGet(assetKey, out var map) && map.HasPrefab)
            {
                var loaded = TryLoadByName(map.PrefabName);
                if (loaded != null)
                {
                    RuntimeCache[assetKey] = loaded;
                    return loaded;
                }
            }

            var resourcesPath = $"Environment/{SanitizeResourceName(assetKey)}";
            var resource = Resources.Load<GameObject>(resourcesPath);
            if (resource != null)
            {
                RuntimeCache[assetKey] = resource;
            }

            return resource;
        }

        public static GameObject TryLoadByName(string prefabName)
        {
            if (string.IsNullOrEmpty(prefabName)) return null;
            return LoadPrefabAtPath(PrefabRoot + prefabName + ".prefab");
        }

        public static void ClearCache()
        {
            RuntimeCache.Clear();
        }

        private static GameObject LoadPrefabAtPath(string assetPath)
        {
#if UNITY_EDITOR
            return UnityEditor.AssetDatabase.LoadAssetAtPath<GameObject>(assetPath);
#else
            // At runtime, prefabs must come from GameDatabase SO references or Resources.
            return null;
#endif
        }

        private static string SanitizeResourceName(string assetKey) =>
            assetKey.Replace("/", "_").Replace("-", "_");
    }
}
