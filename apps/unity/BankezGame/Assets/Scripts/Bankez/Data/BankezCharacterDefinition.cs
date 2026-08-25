using UnityEngine;

namespace Bankez.Data
{
    [CreateAssetMenu(fileName = "Character", menuName = "Bankez/Character Definition")]
    public sealed class BankezCharacterDefinition : ScriptableObject
    {
        public string characterId;
        public string displayName;
        public int coinCost;
        public int requiredLevel;
        public bool unlockedByDefault;

        [Header("Asset — EXTERNAL PRODUCTION ASSET REQUIRED for additional heroes")]
        public GameObject heroPrefab;
        public RuntimeAnimatorController animatorController;
    }
}
