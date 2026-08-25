using UnityEngine;

namespace Bankez.Data
{
    [CreateAssetMenu(fileName = "Npc", menuName = "Bankez/NPC Definition")]
    public sealed class BankezNpcDefinition : ScriptableObject
    {
        public string npcId;
        public string displayName;
        public string role;
        public int coinCost;
        public BankezBuildableItemDefinition requiredBuilding;
        public GameObject prefab;
    }
}
