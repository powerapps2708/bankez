using System.Collections.Generic;
using Bankez.Environment;
using UnityEngine;

namespace Bankez.Data
{
    /// <summary>
    /// Central registry for buildables, plots, characters, cosmetics, NPCs, pets, arenas.
    /// Loads ScriptableObjects from Resources; falls back to code catalog when assets missing.
    /// </summary>
    [CreateAssetMenu(fileName = "GameDatabase", menuName = "Bankez/Game Database")]
    public sealed class BankezGameDatabase : ScriptableObject
    {
        private static BankezGameDatabase instance;

        [Header("Production definitions (author in Project window)")]
        public BankezBuildableItemDefinition[] buildables;
        public BankezPlotDefinition[] plots;
        public BankezCharacterDefinition[] characters;
        public BankezCosmeticDefinition[] cosmetics;
        public BankezNpcDefinition[] npcs;
        public BankezPetDefinition[] pets;
        public BankezArenaDefinition[] arenas;

        private Dictionary<string, BankezBuildableItemDefinition> buildableById;
        private Dictionary<string, BankezBuildableItemDefinition> buildableByAssetKey;
        private Dictionary<string, BankezPlotDefinition> plotMap;
        private Dictionary<string, BankezCharacterDefinition> characterMap;
        private Dictionary<string, BankezCosmeticDefinition> cosmeticMap;

        public static BankezGameDatabase Instance
        {
            get
            {
                if (instance != null) return instance;
                instance = Resources.Load<BankezGameDatabase>("Bankez/GameDatabase");
                if (instance == null)
                {
                    instance = CreateInstance<BankezGameDatabase>();
                }

                instance.EnsureMaps();
                return instance;
            }
        }

        public static void ResetInstance()
        {
            instance = null;
        }

        public bool TryGetBuildable(string itemId, out BankezBuildableItemDefinition def)
        {
            EnsureMaps();
            if (!string.IsNullOrEmpty(itemId) && buildableById.TryGetValue(itemId, out def))
                return true;

            if (BankezShopCatalog.TryGet(itemId, out var entry))
            {
                def = CreateRuntimeBuildable(entry.Slug, entry.Category, entry.CoinPrice, entry.GridWidth, entry.GridHeight, entry.AssetKey);
                return true;
            }

            def = null;
            return false;
        }

        public bool TryGetBuildableByAssetKey(string assetKey, out BankezBuildableItemDefinition def)
        {
            EnsureMaps();
            if (!string.IsNullOrEmpty(assetKey) && buildableByAssetKey.TryGetValue(assetKey, out def))
                return true;

            def = null;
            return false;
        }

        public GameObject TryGetPrefabByAssetKey(string assetKey)
        {
            if (TryGetBuildableByAssetKey(assetKey, out var def) && def.prefab != null)
                return def.prefab;

            foreach (var b in buildables ?? System.Array.Empty<BankezBuildableItemDefinition>())
            {
                if (b != null && b.assetKey == assetKey && b.prefab != null)
                    return b.prefab;
            }

            return null;
        }

        public bool TryResolvePlacement(string slug, string assetKey, out BankezBuildableItemDefinition def)
        {
            if (TryGetBuildable(slug, out def)) return true;
            if (TryGetBuildableByAssetKey(assetKey, out def)) return true;
            return false;
        }

        public bool TryGetPlot(int tier, out BankezPlotDefinition def)
        {
            EnsureMaps();
            var id = $"plot-tier-{tier}";
            if (plotMap.TryGetValue(id, out def)) return true;

            var (w, h) = BankezShopCatalog.GridForTier(tier);
            def = CreateInstance<BankezPlotDefinition>();
            def.plotId = id;
            def.tier = tier;
            def.purchaseCost = BankezShopCatalog.PlotExpansionCost(tier);
            def.gridWidth = w;
            def.gridHeight = h;
            def.ownedByDefault = tier == 1;
            return true;
        }

        public bool TryGetCharacter(string characterId, out BankezCharacterDefinition def)
        {
            EnsureMaps();
            return characterMap.TryGetValue(characterId, out def);
        }

        public bool TryGetCosmetic(string itemId, out BankezCosmeticDefinition def)
        {
            EnsureMaps();
            return cosmeticMap.TryGetValue(itemId, out def);
        }

        public int GetBuildableCost(string itemId)
        {
            return TryGetBuildable(itemId, out var def) ? def.coinCost : int.MaxValue;
        }

        public bool IsUnlocked(string itemId, int playerCoins, int playerLevel, bool ownedInPlacements)
        {
            if (ownedInPlacements) return true;
            if (!TryGetBuildable(itemId, out var def)) return false;
            if (def.unlockedByDefault) return true;
            return playerCoins >= def.coinCost && playerLevel >= def.requiredLevel;
        }

        private void EnsureMaps()
        {
            buildableById ??= IndexBuildablesById();
            buildableByAssetKey ??= IndexBuildablesByAssetKey();
            plotMap ??= IndexPlots();
            characterMap ??= IndexCharacters();
            cosmeticMap ??= IndexCosmetics();
        }

        private Dictionary<string, BankezBuildableItemDefinition> IndexBuildablesById()
        {
            var map = new Dictionary<string, BankezBuildableItemDefinition>();
            if (buildables == null) return map;
            foreach (var b in buildables)
            {
                if (b != null && !string.IsNullOrEmpty(b.itemId))
                    map[b.itemId] = b;
            }

            return map;
        }

        private Dictionary<string, BankezBuildableItemDefinition> IndexBuildablesByAssetKey()
        {
            var map = new Dictionary<string, BankezBuildableItemDefinition>();
            if (buildables == null) return map;
            foreach (var b in buildables)
            {
                if (b != null && !string.IsNullOrEmpty(b.assetKey))
                    map[b.assetKey] = b;
            }

            return map;
        }

        private Dictionary<string, BankezPlotDefinition> IndexPlots()
        {
            var map = new Dictionary<string, BankezPlotDefinition>();
            if (plots == null) return map;
            foreach (var p in plots)
            {
                if (p != null && !string.IsNullOrEmpty(p.plotId))
                    map[p.plotId] = p;
            }

            return map;
        }

        private Dictionary<string, BankezCharacterDefinition> IndexCharacters()
        {
            var map = new Dictionary<string, BankezCharacterDefinition>();
            if (characters == null) return map;
            foreach (var c in characters)
            {
                if (c != null && !string.IsNullOrEmpty(c.characterId))
                    map[c.characterId] = c;
            }

            return map;
        }

        private Dictionary<string, BankezCosmeticDefinition> IndexCosmetics()
        {
            var map = new Dictionary<string, BankezCosmeticDefinition>();
            if (cosmetics == null) return map;
            foreach (var c in cosmetics)
            {
                if (c != null && !string.IsNullOrEmpty(c.itemId))
                    map[c.itemId] = c;
            }

            return map;
        }

        private static BankezBuildableItemDefinition CreateRuntimeBuildable(
            string slug,
            BankezShopCatalog.ItemCategory cat,
            int cost,
            int w,
            int h,
            string assetKey)
        {
            var def = CreateInstance<BankezBuildableItemDefinition>();
            def.itemId = slug;
            def.displayName = slug;
            def.coinCost = cost;
            def.gridWidth = w;
            def.gridHeight = h;
            def.assetKey = assetKey;
            def.category = MapCategory(cat);
            return def;
        }

        private static BankezItemCategory MapCategory(BankezShopCatalog.ItemCategory cat) => cat switch
        {
            BankezShopCatalog.ItemCategory.PlotExpansion => BankezItemCategory.PlotExpansion,
            BankezShopCatalog.ItemCategory.Building => BankezItemCategory.Building,
            BankezShopCatalog.ItemCategory.Shop => BankezItemCategory.Shop,
            BankezShopCatalog.ItemCategory.Pet => BankezItemCategory.Pet,
            BankezShopCatalog.ItemCategory.Painting => BankezItemCategory.Painting,
            BankezShopCatalog.ItemCategory.Outfit => BankezItemCategory.Outfit,
            BankezShopCatalog.ItemCategory.Hair => BankezItemCategory.Hair,
            BankezShopCatalog.ItemCategory.Character => BankezItemCategory.Character,
            _ => BankezItemCategory.Decoration,
        };
    }
}
