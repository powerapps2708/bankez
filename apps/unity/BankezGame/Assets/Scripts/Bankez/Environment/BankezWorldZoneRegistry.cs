using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Streaming-ready zone registry — extensible for other players' worlds and arenas.</summary>
    public static class BankezWorldZoneRegistry
    {
        public enum ZoneId
        {
            PersonalPlot = 0,
            Neighborhood = 1,
            SocialPlaza = 2,
            ArenaGateway = 3,
            DistantHorizon = 4,
        }

        public readonly struct ZoneDefinition
        {
            public ZoneId Id { get; }
            public string DisplayName { get; }
            public Vector3 Center { get; }
            public Vector2 Size { get; }
            public bool Streamable { get; }

            public ZoneDefinition(ZoneId id, string name, Vector3 center, Vector2 size, bool streamable)
            {
                Id = id;
                DisplayName = name;
                Center = center;
                Size = size;
                Streamable = streamable;
            }
        }

        private static readonly List<ZoneDefinition> zones = new();

        public static IReadOnlyList<ZoneDefinition> Zones => zones;

        public static void RegisterDefaults(float visualSizeX, float visualSizeZ)
        {
            zones.Clear();
            zones.Add(new ZoneDefinition(
                ZoneId.PersonalPlot, "My Plot", BankezWorldLayout.CoreLandmark,
                new Vector2(BankezWorldLayout.PlotRadius * 2f, BankezWorldLayout.PlotRadius * 2f), false));
            zones.Add(new ZoneDefinition(
                ZoneId.Neighborhood, "Neighborhood", new Vector3(0f, 0f, 4f),
                new Vector2(BankezWorldLayout.NeighborhoodRadius * 2f, BankezWorldLayout.NeighborhoodRadius * 1.2f), true));
            zones.Add(new ZoneDefinition(
                ZoneId.SocialPlaza, "Social Plaza", BankezWorldLayout.SocialAnchor,
                new Vector2(34f, 20f), true));
            zones.Add(new ZoneDefinition(
                ZoneId.ArenaGateway, "Arena", BankezWorldLayout.ArenaAnchor,
                new Vector2(10f, 6f), true));
            zones.Add(new ZoneDefinition(
                ZoneId.DistantHorizon, "Horizon", Vector3.zero,
                new Vector2(visualSizeX * 2.2f, visualSizeZ * 2.2f), true));
        }
    }
}
