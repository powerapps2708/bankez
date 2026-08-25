using System.Collections.Generic;
using Bankez.Bridge;
using Bankez.Player;
using UnityEngine;

namespace Bankez.Data
{
    /// <summary>
    /// Multi-character registry — BankezHero is default production character.
    /// Additional heroes: EXTERNAL PRODUCTION ASSET REQUIRED.
    /// </summary>
    public static class BankezCharacterRegistry
    {
        public readonly struct CharacterEntry
        {
            public string CharacterId { get; }
            public string DisplayName { get; }
            public int CoinCost { get; }
            public bool IsProductionReady { get; }

            public CharacterEntry(string id, string name, int cost, bool productionReady)
            {
                CharacterId = id;
                DisplayName = name;
                CoinCost = cost;
                IsProductionReady = productionReady;
            }
        }

        private static readonly Dictionary<string, CharacterEntry> entries = new()
        {
            ["character-remy"] = new("character-remy", "Remy", 0, true),
            ["character-alex"] = new("character-alex", "Alex", 250, false),
            ["character-maya"] = new("character-maya", "Maya", 250, false),
            ["character-dev"] = new("character-dev", "Dev", 250, false),
            ["character-priya"] = new("character-priya", "Priya", 250, false),
        };

        public static bool TryGet(string characterId, out CharacterEntry entry) =>
            entries.TryGetValue(characterId, out entry);

        public static void ApplySelection(PlayerCustomizationProfile profile, CharacterSnapshot snapshot)
        {
            if (profile == null || snapshot == null) return;

            profile.hairId = snapshot.hairId;
            profile.faceId = snapshot.faceId;
            profile.outfitId = snapshot.outfitId;
            profile.armorId = snapshot.armorId;
            profile.effectId = snapshot.effectId;

            if (snapshot.accessoryIds != null && snapshot.accessoryIds.Length > 0)
            {
                profile.accessoryId = snapshot.accessoryIds[0];
            }
        }
    }
}
