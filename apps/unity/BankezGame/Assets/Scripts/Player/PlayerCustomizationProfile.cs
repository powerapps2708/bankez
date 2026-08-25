using System;
using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Data-driven cosmetic ids — maps to catalog / Addressables later.</summary>
    [Serializable]
    public sealed class PlayerCustomizationProfile
    {
        public string hairId;
        public string faceId;
        public string outfitId;
        public string topId;
        public string bottomId;
        public string shoesId;
        public string accessoryId;
        public string backId;
        public string handsId;
        public string armorId;
        public string effectId;
    }
}
