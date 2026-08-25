using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Future haptics hook — no-op until mobile native bridge wired.</summary>
    public static class PlayerHapticsHook
    {
        public static void OnLand(float impactSpeed) { }
        public static void OnRunStart() { }
        public static void OnFootstep() { }
    }
}
