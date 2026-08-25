using UnityEngine;

namespace Bankez.Data
{
    [CreateAssetMenu(fileName = "Pet", menuName = "Bankez/Pet Definition")]
    public sealed class BankezPetDefinition : ScriptableObject
    {
        public string petId;
        public string displayName;
        public BankezItemRarity rarity = BankezItemRarity.Common;
        public int coinCost;
        public GameObject prefab;
    }
}
