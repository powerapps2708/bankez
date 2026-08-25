using UnityEngine;

namespace Bankez.Player
{
    /// <summary>
    /// Root identity + component hub for local and remote players.
    /// Movement/camera read from here — supports future multiplayer instances.
    /// </summary>
    public sealed class PlayerActor : MonoBehaviour
    {
        [Header("Identity")]
        [SerializeField] private bool isLocalPlayer = true;
        [SerializeField] private string playerId = "local";
        [SerializeField] private string displayName = "Player";

        [Header("References")]
        [SerializeField] private PlayerMovementController movement;
        [SerializeField] private PlayerAnimationController animationController;
        [SerializeField] private PlayerCharacterVisuals visuals;
        [SerializeField] private PlayerInputAdapter input;

        [Header("Profile")]
        [SerializeField] private PlayerCustomizationProfile customization = new();

        public bool IsLocalPlayer => isLocalPlayer;
        public string PlayerId => playerId;
        public string DisplayName => displayName;
        public PlayerMovementController Movement => movement;
        public PlayerAnimationController AnimationController => animationController;
        public PlayerCharacterVisuals Visuals => visuals;
        public PlayerInputAdapter Input => input;

        private void Awake()
        {
            CacheReferences();
        }

        public void CacheReferences()
        {
            movement ??= GetComponent<PlayerMovementController>();
            animationController ??= GetComponent<PlayerAnimationController>();
            visuals ??= GetComponent<PlayerCharacterVisuals>();
            input ??= GetComponent<PlayerInputAdapter>();
        }

        public void ConfigureLocal(string id, string name, bool local)
        {
            playerId = id;
            displayName = name;
            isLocalPlayer = local;
        }

        public void ApplyCustomization(PlayerCustomizationProfile profile)
        {
            if (profile == null) return;
            customization = profile;
            visuals?.ApplyProfile(profile);
        }

        public PlayerLocomotionSnapshot CaptureLocomotion()
        {
            if (movement == null)
            {
                return new PlayerLocomotionSnapshot
                {
                    Position = transform.position,
                    FacingYaw = transform.eulerAngles.y,
                };
            }

            return new PlayerLocomotionSnapshot
            {
                Position = transform.position,
                FacingYaw = movement.FacingYaw,
                Speed = movement.LocomotionSpeed,
                VerticalSpeed = movement.Velocity.y,
                IsGrounded = movement.IsGrounded,
                IsRunning = movement.IsRunning,
            };
        }
    }
}
