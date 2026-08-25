using UnityEngine;

namespace Bankez.Data
{
    [CreateAssetMenu(fileName = "Arena", menuName = "Bankez/Arena Definition")]
    public sealed class BankezArenaDefinition : ScriptableObject
    {
        public string arenaId;
        public string displayName;
        public int upgradeLevel;
        public int coinCost;
        public int playerCapacity = 4;
        public float arenaRadius = 24f;
        public string themeId;
        public string questionCategory;
        public bool unlockedByDefault;
        public GameObject entrancePrefab;
    }
}
