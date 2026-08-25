using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Spatial layout constants — single coherent world axis, streamable zones.</summary>
    public static class BankezWorldLayout
    {
        public const float PlotRadius = 20f;
        public const float NeighborhoodRadius = 34f;
        public const float SocialAreaCenterZ = 40f;
        public const float ArenaGatewayZ = 28f;
        public const float PlayableMinSize = 160f;
        public const float VisualWorldMultiplier = 2.4f;
        public const float DistantHorizonRadius = 180f;

        public static Vector3 PlayerSpawn => new(0f, 0f, -14f);
        public static Vector3 CoreLandmark => Vector3.zero;
        public static Vector3 HouseAnchor => new(-16f, 0f, -6f);
        public static Vector3 RewardAnchor => new(14f, 0f, -4f);
        public static Vector3 ArenaAnchor => new(0f, 0f, ArenaGatewayZ);
        public static Vector3 SocialAnchor => new(0f, 0f, SocialAreaCenterZ);

        public static float ExpandSize(float landSize)
        {
            return Mathf.Max(landSize * VisualWorldMultiplier, PlayableMinSize);
        }
    }
}
