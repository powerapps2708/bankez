using Bankez.Player;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Maps cosmetic ids → material tints on BankezHero until production meshes arrive.
    /// EXTERNAL PRODUCTION ASSET REQUIRED for final outfit/hair meshes.
    /// </summary>
    public static class BankezCharacterCosmeticCatalog
    {
        public static void Apply(GameObject playerRoot, PlayerCustomizationProfile profile)
        {
            if (playerRoot == null || profile == null) return;

            var renderers = playerRoot.GetComponentsInChildren<Renderer>(true);
            foreach (var renderer in renderers)
            {
                foreach (var mat in renderer.materials)
                {
                    if (mat == null) continue;
                    var name = mat.name.ToLowerInvariant();

                    if (name.Contains("hair") && TryHairColor(profile.hairId, out var hairColor))
                        mat.color = hairColor;

                    if (name.Contains("top") && TryTopColor(profile.outfitId, profile.topId, out var topColor))
                        mat.color = topColor;

                    if (name.Contains("bottom") && TryBottomColor(profile.outfitId, profile.bottomId, out var bottomColor))
                        mat.color = bottomColor;

                    if (name.Contains("shoe") && TryShoesColor(profile.shoesId, out var shoeColor))
                        mat.color = shoeColor;

                    if (name.Contains("body") && TryBodyColor(profile.outfitId, out var bodyColor))
                        mat.color = bodyColor;
                }
            }
        }

        private static bool TryHairColor(string hairId, out Color color)
        {
            color = default;
            if (string.IsNullOrEmpty(hairId)) return false;

            color = hairId switch
            {
                "hair-spiky" => new Color(0.12f, 0.10f, 0.10f),
                "hair-curly" => new Color(0.45f, 0.22f, 0.12f),
                "hair-braids" => new Color(0.72f, 0.58f, 0.28f),
                _ => new Color(0.28f, 0.18f, 0.12f),
            };
            return true;
        }

        private static bool TryTopColor(string outfitId, string topId, out Color color)
        {
            color = default;
            var id = !string.IsNullOrEmpty(topId) ? topId : outfitId;
            if (string.IsNullOrEmpty(id)) return false;

            color = id switch
            {
                "outfit-compete" => new Color(0.16f, 0.52f, 0.48f),
                "outfit-casual" => new Color(0.22f, 0.38f, 0.72f),
                "outfit-premium" => new Color(0.82f, 0.62f, 0.18f),
                _ => new Color(0.32f, 0.34f, 0.38f),
            };
            return true;
        }

        private static bool TryBottomColor(string outfitId, string bottomId, out Color color)
        {
            color = default;
            var id = !string.IsNullOrEmpty(bottomId) ? bottomId : outfitId;
            if (string.IsNullOrEmpty(id)) return false;

            color = id switch
            {
                "outfit-compete" => new Color(0.14f, 0.16f, 0.22f),
                "outfit-casual" => new Color(0.48f, 0.50f, 0.54f),
                "outfit-premium" => new Color(0.18f, 0.20f, 0.28f),
                _ => new Color(0.58f, 0.52f, 0.38f),
            };
            return true;
        }

        private static bool TryShoesColor(string shoesId, out Color color)
        {
            color = default;
            if (string.IsNullOrEmpty(shoesId)) return false;

            color = shoesId switch
            {
                "shoes-run" => new Color(0.92f, 0.28f, 0.22f),
                "shoes-premium" => new Color(0.12f, 0.12f, 0.14f),
                _ => new Color(0.88f, 0.88f, 0.90f),
            };
            return true;
        }

        private static bool TryBodyColor(string outfitId, out Color color)
        {
            color = default;
            if (string.IsNullOrEmpty(outfitId)) return false;

            color = outfitId switch
            {
                "outfit-premium" => new Color(0.78f, 0.72f, 0.62f),
                _ => new Color(0.82f, 0.68f, 0.56f),
            };
            return true;
        }
    }
}
