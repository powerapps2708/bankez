using System.Collections.Generic;
using Bankez.Data;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Maps API assetKey values to TEMP prefab paths / factory methods.
    /// Editor sync uses this; runtime resolves via GameDatabase SO references.
    /// </summary>
    public static class BankezBuildableAssetMap
    {
        public readonly struct Entry
        {
            public string PrefabName { get; }
            public string FactoryMethod { get; }
            public BankezItemCategory Category { get; }

            public Entry(string prefabName, string factoryMethod, BankezItemCategory category)
            {
                PrefabName = prefabName;
                FactoryMethod = factoryMethod;
                Category = category;
            }

            public bool HasPrefab => !string.IsNullOrEmpty(PrefabName);
        }

        private static readonly Dictionary<string, Entry> byAssetKey = new()
        {
            ["bld-tent"] = new("TEMP_Building", null, BankezItemCategory.Building),
            ["building-starter-tent"] = new("TEMP_Building", null, BankezItemCategory.Building),
            ["bld-house"] = new("TEMP_House", null, BankezItemCategory.Building),
            ["bld-shop"] = new("TEMP_Building", null, BankezItemCategory.Shop),
            ["bld-cottage"] = new("TEMP_House", null, BankezItemCategory.Building),
            ["bld-tree"] = new(null, "tree", BankezItemCategory.Decoration),
            ["bld-bench"] = new(null, "bench", BankezItemCategory.Decoration),
            ["bld-fountain"] = new(null, "fountain", BankezItemCategory.Decoration),
            ["bld-lamp"] = new("TEMP_Lamp", null, BankezItemCategory.Decoration),
            ["bld-lab"] = new("TEMP_Building", null, BankezItemCategory.Building),
            ["bld-tower"] = new("BANKez_CORE_LANDMARK", null, BankezItemCategory.Building),
            ["bld-library"] = new("TEMP_Building", null, BankezItemCategory.Building),
            ["bld-hall"] = new("TEMP_Building", null, BankezItemCategory.Building),
            ["bld-trophy"] = new("TEMP_RewardChest", null, BankezItemCategory.Decoration),
            ["bld-flowers"] = new(null, "flowers", BankezItemCategory.Decoration),
            ["bld-pethouse"] = new("TEMP_House", null, BankezItemCategory.Pet),
            ["bld-pet"] = new(null, "pet", BankezItemCategory.Pet),
            ["bld-pet-dog"] = new(null, "pet", BankezItemCategory.Pet),
            ["bld-pet-cat"] = new(null, "pet", BankezItemCategory.Pet),
            ["bld-painting"] = new(null, "painting", BankezItemCategory.Painting),
            ["bld-statue"] = new(null, "statue", BankezItemCategory.Statue),
            ["bld-npc-vendor"] = new(null, "npc", BankezItemCategory.Npc),
            ["arena-gate"] = new("TEMP_ArenaGateway", null, BankezItemCategory.ArenaUpgrade),
            ["arena-ring"] = new("TEMP_ArenaGateway", null, BankezItemCategory.ArenaUpgrade),
            ["int-painting"] = new(null, "painting", BankezItemCategory.Painting),
            ["int-cat"] = new(null, "pet", BankezItemCategory.Pet),
            ["int-dog"] = new(null, "pet", BankezItemCategory.Pet),
            ["int-npc"] = new(null, "npc", BankezItemCategory.Npc),
        };

        public static bool TryGet(string assetKey, out Entry entry)
        {
            if (string.IsNullOrEmpty(assetKey))
            {
                entry = default;
                return false;
            }

            return byAssetKey.TryGetValue(assetKey, out entry);
        }
    }
}
