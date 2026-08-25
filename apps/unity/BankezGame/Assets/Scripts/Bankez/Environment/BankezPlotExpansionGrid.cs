using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Visual plot grid from vision board — Plot 1 owned, adjacent plots locked until purchased.
    /// </summary>
    public static class BankezPlotExpansionGrid
    {
        public static GameObject Build(Transform parent, BankezWorldBuildContext context)
        {
            const int maxTier = 4;
            var root = new GameObject("PlotExpansion_Grid");
            root.transform.SetParent(parent, false);

            var plotSize = Mathf.Max(context.OwnedSizeX, context.OwnedSizeZ) * 0.45f;
            var gap = 4f;
            var half = plotSize * 0.5f + gap;

            var slots = new[]
            {
                (name: "Plot_Owned", pos: Vector3.zero, owned: true, tier: context.LandTier),
                (name: "Plot_North", pos: new Vector3(0f, 0f, half + plotSize * 0.5f), owned: context.LandTier >= 2, tier: 2),
                (name: "Plot_East", pos: new Vector3(half + plotSize * 0.5f, 0f, 0f), owned: context.LandTier >= 3, tier: 3),
                (name: "Plot_West", pos: new Vector3(-(half + plotSize * 0.5f), 0f, 0f), owned: context.LandTier >= 4, tier: 4),
            };

            foreach (var slot in slots)
            {
                if (slot.tier > maxTier) continue;

                GameObject tile;
                if (slot.owned)
                {
                    tile = BankezEnvironmentKitFactory.CreateOwnedPlotTile(slot.name, plotSize);
                }
                else
                {
                    var cost = BankezShopCatalog.PlotExpansionCost(slot.tier);
                    tile = BankezEnvironmentKitFactory.CreateLockedPlotTile(slot.name, plotSize, cost);
                }

                tile.transform.SetParent(root.transform, false);
                tile.transform.localPosition = slot.pos + new Vector3(context.OwnedSizeX * 0.35f, 0f, -context.OwnedSizeZ * 0.15f);
            }

            return root;
        }
    }
}
