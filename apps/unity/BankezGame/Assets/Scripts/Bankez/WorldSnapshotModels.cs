using System;
using UnityEngine;

namespace Bankez.Bridge
{
    [Serializable]
    public sealed class WorldSnapshot
    {
        public int version = 1;
        public string apiBaseUrl;
        public string authToken;
        public bool isOwner;
        public OwnerSnapshot owner;
        public LandSnapshot land;
        public int coins;
        public CharacterSnapshot character;
        public PlacementSnapshot[] placements;
        public bool buildMode;
        public SelectedBuildingSnapshot selectedBuilding;
    }

    [Serializable]
    public sealed class OwnerSnapshot
    {
        public string id;
        public string displayName;
        public int level;
        public int streak;
    }

    [Serializable]
    public sealed class LandSnapshot
    {
        public int tier;
        public string label;
        public int gridWidth;
        public int gridHeight;
        public float tileSize = 2.2f;
    }

    [Serializable]
    public sealed class CharacterSnapshot
    {
        public string faceId;
        public string hairId;
        public string outfitId;
        public string armorId;
        public string[] accessoryIds;
        public string effectId;
        public string frameId;
    }

    [Serializable]
    public sealed class PlacementSnapshot
    {
        public string id;
        public string slug;
        public string assetKey;
        public string modelGlb;
        public int gridX;
        public int gridY;
        public int rotation;
        public int width;
        public int height;
        public bool hasInterior;
    }

    [Serializable]
    public sealed class SelectedBuildingSnapshot
    {
        public string id;
        public string slug;
        public string assetKey;
        public int width;
        public int height;
        public int coinPrice;
    }
}
