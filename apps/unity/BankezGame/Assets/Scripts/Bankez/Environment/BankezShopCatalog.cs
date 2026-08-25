using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Purchasable catalog — Questions → Coins → Build/Customize.
    /// Production meshes: EXTERNAL PRODUCTION ASSET REQUIRED.
    /// </summary>
    public static class BankezShopCatalog
    {
        public enum ItemCategory
        {
            PlotExpansion,
            Building,
            Decoration,
            Shop,
            Pet,
            Painting,
            Outfit,
            Hair,
            Character,
        }

        public readonly struct CatalogEntry
        {
            public string Slug { get; }
            public ItemCategory Category { get; }
            public int CoinPrice { get; }
            public int GridWidth { get; }
            public int GridHeight { get; }
            public string AssetKey { get; }

            public CatalogEntry(string slug, ItemCategory category, int coinPrice, int w = 1, int h = 1, string assetKey = null)
            {
                Slug = slug;
                Category = category;
                CoinPrice = coinPrice;
                GridWidth = w;
                GridHeight = h;
                AssetKey = assetKey ?? slug;
            }
        }

        private static readonly Dictionary<string, CatalogEntry> entries = new()
        {
            ["starter-tent"] = new("starter-tent", ItemCategory.Building, 120, 2, 2, "building-starter-tent"),
            ["corner-shop"] = new("corner-shop", ItemCategory.Shop, 280, 3, 2, "bld-shop"),
            ["coin-fountain"] = new("coin-fountain", ItemCategory.Decoration, 200, 2, 2, "bld-fountain"),
            ["starter-tree"] = new("starter-tree", ItemCategory.Decoration, 40, 1, 1, "bld-tree"),
            ["garden-bench"] = new("garden-bench", ItemCategory.Decoration, 35, 1, 1, "bld-bench"),
            ["garden-painting"] = new("garden-painting", ItemCategory.Painting, 75, 1, 1, "bld-painting"),
            ["pet-companion"] = new("pet-companion", ItemCategory.Pet, 150, 1, 1, "bld-pet"),
            ["plot-expand-tier2"] = new("plot-expand-tier2", ItemCategory.PlotExpansion, 500, 0, 0),
            ["plot-expand-tier3"] = new("plot-expand-tier3", ItemCategory.PlotExpansion, 1200, 0, 0),
            ["outfit-starter"] = new("outfit-starter", ItemCategory.Outfit, 0),
            ["outfit-compete"] = new("outfit-compete", ItemCategory.Outfit, 180),
            ["hair-default"] = new("hair-default", ItemCategory.Hair, 0),
            ["hair-spiky"] = new("hair-spiky", ItemCategory.Hair, 90),
            ["hair-curly"] = new("hair-curly", ItemCategory.Hair, 120),
            ["hair-braids"] = new("hair-braids", ItemCategory.Hair, 150),
            ["outfit-casual"] = new("outfit-casual", ItemCategory.Outfit, 140),
            ["outfit-premium"] = new("outfit-premium", ItemCategory.Outfit, 320),
            ["character-remy"] = new("character-remy", ItemCategory.Character, 0, assetKey: "hero-remy"),
            ["character-alex"] = new("character-alex", ItemCategory.Character, 250, assetKey: "hero-alex"),
            ["character-maya"] = new("character-maya", ItemCategory.Character, 250, assetKey: "hero-maya"),
            ["player-house"] = new("player-house", ItemCategory.Building, 350, 4, 3, "bld-house"),
            ["social-tent"] = new("social-tent", ItemCategory.Building, 180, 2, 2, "building-social-tent"),
            ["market-stall"] = new("market-stall", ItemCategory.Shop, 220, 2, 2, "bld-market"),
            ["pet-dog"] = new("pet-dog", ItemCategory.Pet, 180, 1, 1, "bld-pet-dog"),
            ["pet-cat"] = new("pet-cat", ItemCategory.Pet, 160, 1, 1, "bld-pet-cat"),
            ["pet-dragon"] = new("pet-dragon", ItemCategory.Pet, 400, 1, 1, "bld-pet-dragon"),
            ["garden-lamp"] = new("garden-lamp", ItemCategory.Decoration, 55, 1, 1, "bld-lamp"),
            ["garden-fence"] = new("garden-fence", ItemCategory.Decoration, 45, 2, 1, "bld-fence"),
            ["hero-statue"] = new("hero-statue", ItemCategory.Painting, 120, 1, 1, "bld-statue"),
            ["study-lab"] = new("study-lab", ItemCategory.Building, 420, 3, 3, "bld-lab"),
            ["progress-tower"] = new("progress-tower", ItemCategory.Building, 550, 2, 2, "bld-tower"),
            ["skin-stall"] = new("skin-stall", ItemCategory.Shop, 260, 2, 2, "bld-skin-stall"),
            ["food-stall"] = new("food-stall", ItemCategory.Shop, 200, 2, 2, "bld-food-stall"),
            ["npc-vendor"] = new("npc-vendor", ItemCategory.Decoration, 300, 1, 1, "bld-npc-vendor"),
            ["npc-guard"] = new("npc-guard", ItemCategory.Decoration, 280, 1, 1, "bld-npc-guard"),
            ["npc-trainer"] = new("npc-trainer", ItemCategory.Decoration, 320, 1, 1, "bld-npc-trainer"),
            ["furniture-chair"] = new("furniture-chair", ItemCategory.Decoration, 30, 1, 1, "bld-chair"),
            ["furniture-table"] = new("furniture-table", ItemCategory.Decoration, 50, 1, 1, "bld-table"),
            ["arena-upgrade"] = new("arena-upgrade", ItemCategory.Building, 600, 2, 2, "bld-arena-upgrade"),
            ["portal-effect"] = new("portal-effect", ItemCategory.Decoration, 350, 2, 2, "bld-portal"),
            ["shoes-run"] = new("shoes-run", ItemCategory.Outfit, 80),
            ["shoes-premium"] = new("shoes-premium", ItemCategory.Outfit, 160),
            ["face-default"] = new("face-default", ItemCategory.Outfit, 0),
            ["face-friendly"] = new("face-friendly", ItemCategory.Outfit, 60),
            ["armor-compete"] = new("armor-compete", ItemCategory.Outfit, 240),
            ["backpack-starter"] = new("backpack-starter", ItemCategory.Outfit, 100),
        };

        public static bool TryGet(string slug, out CatalogEntry entry) => entries.TryGetValue(slug, out entry);

        public static int PlotExpansionCost(int targetTier) => targetTier switch
        {
            2 => 500,
            3 => 1200,
            4 => 2500,
            _ => 500 * targetTier,
        };

        public static (int width, int height) GridForTier(int tier, int baseWidth = 20, int baseHeight = 20)
        {
            var bonus = Mathf.Max(0, tier - 1) * 4;
            return (baseWidth + bonus, baseHeight + bonus);
        }
    }
}
