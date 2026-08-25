using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Runtime locomotion snapshot — future multiplayer sync payload.</summary>
    public struct PlayerLocomotionSnapshot
    {
        public Vector3 Position;
        public float FacingYaw;
        public float Speed;
        public float VerticalSpeed;
        public bool IsGrounded;
        public bool IsRunning;
    }
}
