using UnityEngine;

namespace Bankez.Data
{
    /// <summary>Data-driven buildable item — swap prefab when production art arrives.</summary>
    [CreateAssetMenu(fileName = "BuildableItem", menuName = "Bankez/Buildable Item")]
    public sealed class BankezBuildableItemDefinition : ScriptableObject
    {
        [Header("Identity")]
        public string itemId;
        public string displayName;
        public BankezItemCategory category;

        [Header("Economy")]
        public int coinCost;
        public int requiredLevel;
        public bool unlockedByDefault;

        [Header("Placement")]
        public int gridWidth = 1;
        public int gridHeight = 1;
        public bool allowRotation = true;
        public bool hasInterior;
        public string placementRulesTag;

        [Header("Asset")]
        [Tooltip("Production prefab. PLACEHOLDER if empty.")]
        public GameObject prefab;
        public string assetKey;
        public string placeholderFactoryMethod;

        public bool HasProductionPrefab => prefab != null;
    }
}
