using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Data
{
    /// <summary>Arena architecture — separate from decoration space. FUTURE: multiplayer sync.</summary>
    public static class BankezArenaRegistry
    {
        public readonly struct ArenaEntry
        {
            public string ArenaId { get; }
            public string DisplayName { get; }
            public int UpgradeLevel { get; }
            public int CoinCost { get; }
            public int PlayerCapacity { get; }
            public string QuestionCategory { get; }
            public bool UnlockedByDefault { get; }

            public ArenaEntry(
                string id, string name, int level, int cost,
                int capacity, string category, bool unlocked)
            {
                ArenaId = id;
                DisplayName = name;
                UpgradeLevel = level;
                CoinCost = cost;
                PlayerCapacity = capacity;
                QuestionCategory = category;
                UnlockedByDefault = unlocked;
            }
        }

        private static readonly Dictionary<string, ArenaEntry> entries = new()
        {
            ["arena-starter"] = new("arena-starter", "Starter Arena", 1, 0, 4, "mixed", true),
            ["arena-reasoning"] = new("arena-reasoning", "Reasoning Arena", 2, 400, 6, "reasoning", false),
            ["arena-quant"] = new("arena-quant", "Quant Arena", 2, 400, 6, "quant", false),
            ["arena-ga"] = new("arena-ga", "GA Arena", 3, 800, 8, "general-awareness", false),
            ["arena-championship"] = new("arena-championship", "Championship", 4, 1500, 12, "mixed", false),
        };

        public static bool TryGet(string arenaId, out ArenaEntry entry) =>
            entries.TryGetValue(arenaId, out entry);
    }
}
