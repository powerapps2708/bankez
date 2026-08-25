using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Tunable movement feel — Inspector on PlayerMovementController.</summary>
    [System.Serializable]
    public sealed class PlayerMovementSettings
    {
        [Header("Speed (m/s) — match Animator blend thresholds")]
        public float walkSpeed = 2.8f;
        public float runSpeed = 5.5f;

        [Header("Smoothing")]
        public float acceleration = 16f;
        public float deceleration = 20f;
        public float accelerationSmoothTime = 0.12f;
        public float decelerationSmoothTime = 0.08f;
        public float rotationSmoothTime = 0.1f;

        [Header("Jump / Gravity")]
        public float jumpHeight = 1.15f;
        public float gravity = -24f;
        public float airControl = 0.5f;
        public float groundedStickForce = -2.5f;

        [Header("Grounding")]
        public float groundCheckDistance = 0.18f;
        public float groundCheckRadius = 0.22f;
    }
}
