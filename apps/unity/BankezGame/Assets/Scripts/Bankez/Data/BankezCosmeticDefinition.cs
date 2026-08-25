using UnityEngine;

namespace Bankez.Data
{
    [CreateAssetMenu(fileName = "Cosmetic", menuName = "Bankez/Cosmetic Definition")]
    public sealed class BankezCosmeticDefinition : ScriptableObject
    {
        public string itemId;
        public string displayName;
        public BankezCosmeticSlot slot;
        public BankezItemRarity rarity = BankezItemRarity.Common;
        public int coinCost;
        public int requiredLevel;
        public bool unlockedByDefault;

        [Header("Asset")]
        public GameObject prefab;
        public Material materialOverride;
    }
}
