using Bankez.Bridge;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Runtime context passed from WorldSnapshot into environment composition.</summary>
    public readonly struct BankezWorldBuildContext
    {
        public int LandTier { get; }
        public int Coins { get; }
        public int GridWidth { get; }
        public int GridHeight { get; }
        public float TileSize { get; }
        public bool IsOwner { get; }

        public BankezWorldBuildContext(WorldSnapshot snapshot)
        {
            LandTier = snapshot?.land?.tier ?? 1;
            Coins = snapshot?.coins ?? 0;
            GridWidth = snapshot?.land?.gridWidth ?? 20;
            GridHeight = snapshot?.land?.gridHeight ?? 20;
            TileSize = snapshot?.land?.tileSize ?? 2.2f;
            IsOwner = snapshot?.isOwner ?? true;
        }

        public float OwnedSizeX => GridWidth * TileSize;
        public float OwnedSizeZ => GridHeight * TileSize;
    }
}
