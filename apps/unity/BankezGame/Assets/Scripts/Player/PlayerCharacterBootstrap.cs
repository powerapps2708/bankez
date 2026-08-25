using System.Collections;
using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Initializes character visuals, drop-in model, camera framing, and IK on spawn.</summary>
    public sealed class PlayerCharacterBootstrap : MonoBehaviour
    {
        [SerializeField] private PlayerModelDropIn modelDropIn;
        [SerializeField] private PlayerCharacterVisuals visuals;
        [SerializeField] private PlayerMovementController movement;
        [SerializeField] private PlayerIdleVariation idleVariation;

        [Header("Camera framing")]
        [SerializeField] private float cameraPivotHeight = 1.28f;
        [SerializeField] private float cameraDistance = 16f;

        [Header("Mixamo ground fix")]
        [SerializeField] private float fallbackModelYOffset = 0.92f;

        private bool groundAligned;

        public bool UsingProductionModel => modelDropIn != null && modelDropIn.HasProductionModel;

        private void Awake()
        {
            if (modelDropIn == null) modelDropIn = GetComponent<PlayerModelDropIn>();
            if (visuals == null) visuals = GetComponent<PlayerCharacterVisuals>();
            if (movement == null) movement = GetComponent<PlayerMovementController>();
            if (idleVariation == null) idleVariation = GetComponent<PlayerIdleVariation>();
        }

        /// <summary>Called by spawn system after instantiation.</summary>
        public void Initialize(PlayerCameraController camera)
        {
            modelDropIn?.TryActivateProductionModel();
            TryAlignToGround();
            idleVariation?.SetActive(modelDropIn != null && modelDropIn.HasProductionModel);

            ApplyCameraFraming(camera);
            AlignCharacterController();
            EnableCharacterShadows();

            if (UsingProductionModel && !groundAligned)
            {
                StartCoroutine(AlignGroundNextFrames(camera));
            }
        }

        private IEnumerator AlignGroundNextFrames(PlayerCameraController camera)
        {
            // Skinned mesh bounds update after first frames — re-align if needed.
            for (var i = 0; i < 3; i++)
            {
                yield return null;
                if (TryAlignToGround())
                {
                    ApplyCameraFraming(camera);
                    AlignCharacterController();
                    break;
                }
            }
        }

        private bool TryAlignToGround()
        {
            if (visuals == null || !UsingProductionModel) return false;

            var lifted = visuals.AlignProductionModelFeetToGround(fallbackModelYOffset);
            if (lifted > 0.001f)
            {
                groundAligned = true;
            }

            return groundAligned;
        }

        private void ApplyCameraFraming(PlayerCameraController camera)
        {
            if (camera == null) return;

            var height = visuals != null ? visuals.GetCharacterHeight() : cameraPivotHeight;
            var pivot = new Vector3(0f, height * 0.82f, 0f);
            camera.ConfigureFraming(pivot, cameraDistance);
        }

        private void AlignCharacterController()
        {
            if (movement == null || visuals == null) return;

            var controller = GetComponent<CharacterController>();
            if (controller == null) return;

            var height = visuals.GetCharacterHeight();
            if (height <= 0.1f) return;

            controller.height = height;
            controller.center = new Vector3(0f, height * 0.5f, 0f);
            controller.radius = Mathf.Clamp(height * 0.16f, 0.22f, 0.35f);
            controller.stepOffset = Mathf.Clamp(height * 0.16f, 0.2f, 0.35f);
        }

        private void EnableCharacterShadows()
        {
            foreach (var renderer in GetComponentsInChildren<Renderer>())
            {
                renderer.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
                renderer.receiveShadows = true;
            }
        }
    }
}
