using Bankez.Bridge;
using Bankez.Data;
using Bankez.Player;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Maps CharacterSnapshot ids to customization profile — assets loaded when catalog ready.</summary>
    public static class BankezCharacterApply
    {
        public static PlayerCustomizationProfile ToProfile(CharacterSnapshot character)
        {
            if (character == null) return new PlayerCustomizationProfile();

            var profile = new PlayerCustomizationProfile
            {
                hairId = character.hairId,
                faceId = character.faceId,
                outfitId = character.outfitId,
                armorId = character.armorId,
                effectId = character.effectId,
                accessoryId = character.accessoryIds != null && character.accessoryIds.Length > 0
                    ? character.accessoryIds[0]
                    : null,
            };

            BankezCharacterRegistry.ApplySelection(profile, character);
            return profile;
        }

        public static void ApplyToPlayer(GameObject player, CharacterSnapshot character)
        {
            if (player == null || character == null) return;

            var actor = player.GetComponent<PlayerActor>();
            var profile = ToProfile(character);
            actor?.ApplyCustomization(profile);
            BankezCharacterCosmeticCatalog.Apply(player, profile);

            Debug.Log($"[Bankez] Character cosmetics: hair={character.hairId}, outfit={character.outfitId} " +
                      "(EXTERNAL PRODUCTION ASSET REQUIRED for final meshes)");
        }
    }
}
