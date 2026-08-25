using UnityEngine;

namespace Bankez.Data
{
    [CreateAssetMenu(fileName = "Plot", menuName = "Bankez/Plot Definition")]
    public sealed class BankezPlotDefinition : ScriptableObject
    {
        public string plotId;
        public string displayName;
        public int tier;
        public int purchaseCost;
        public int gridWidth = 20;
        public int gridHeight = 20;
        public float tileSize = 2.2f;
        public string[] neighborPlotIds;
        public bool ownedByDefault;
    }
}
