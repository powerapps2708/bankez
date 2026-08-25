using System;
using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Feeds Animator parameters — keeps locomotion playing while grounded.</summary>
    [DefaultExecutionOrder(100)]
    public sealed class PlayerAnimationController : MonoBehaviour
    {
        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int MoveBlendHash = Animator.StringToHash("MoveBlend");
        private static readonly int IsGroundedHash = Animator.StringToHash("IsGrounded");
        private static readonly int IsJumpingHash = Animator.StringToHash("IsJumping");
        private static readonly int LocomotionHash = Animator.StringToHash("Locomotion");

        [SerializeField] private Animator animator;
        [SerializeField] private RuntimeAnimatorController locomotionController;
        [SerializeField] private PlayerMovementController movement;
        [SerializeField] private PlayerCharacterVisuals visuals;
        [SerializeField] private PlayerIdleVariation idleVariation;
        [SerializeField] private float speedDampTime = 0.08f;

        private bool initialized;

        private void Awake()
        {
            if (movement == null) movement = GetComponent<PlayerMovementController>();
            if (visuals == null) visuals = GetComponent<PlayerCharacterVisuals>();
            if (idleVariation == null) idleVariation = GetComponent<PlayerIdleVariation>();
            ResolveAnimatorReference();
        }

        private void LateUpdate()
        {
            if (!EnsureAnimatorReady()) return;
            if (movement == null) return;

            var speed = movement.LocomotionSpeed;
            var grounded = movement.IsGrounded;
            var vertical = movement.Velocity.y;
            var jumping = !grounded && vertical > 0.12f;

            animator.speed = 1f;
            animator.SetFloat(SpeedHash, speed, speedDampTime, Time.deltaTime);
            animator.SetFloat(MoveBlendHash, speed, speedDampTime, Time.deltaTime);
            animator.SetBool(IsGroundedHash, grounded);
            animator.SetBool(IsJumpingHash, jumping);

            KeepGroundedLocomotionPlaying(speed, grounded, vertical, jumping);
            RestartLocomotionIfClipEnded(speed, grounded, jumping);
        }

        public void BindAnimator(Animator target)
        {
            animator = target;
            initialized = false;
            EnsureAnimatorReady(forceInit: true);
        }

        private void ResolveAnimatorReference()
        {
            if (animator != null) return;

            var dropIn = GetComponent<PlayerModelDropIn>();
            if (dropIn != null && dropIn.ProductionAnimator != null)
            {
                animator = dropIn.ProductionAnimator;
                return;
            }

            animator = GetComponentInChildren<Animator>();
        }

        private bool EnsureAnimatorReady(bool forceInit = false)
        {
            if (animator == null)
            {
                ResolveAnimatorReference();
            }

            if (animator == null)
            {
                if (visuals != null && visuals.UsingPlaceholder)
                {
                    visuals.ApplyPlaceholderLocomotionFeedback(
                        movement != null ? movement.LocomotionSpeed : 0f,
                        movement == null || movement.IsGrounded,
                        movement != null ? movement.Velocity.y : 0f);
                }

                return false;
            }

            if (!animator.isActiveAndEnabled)
            {
                animator.enabled = true;
            }

            animator.cullingMode = AnimatorCullingMode.AlwaysAnimate;
            animator.applyRootMotion = false;
            animator.updateMode = AnimatorUpdateMode.Normal;
            animator.speed = 1f;

            if (animator.runtimeAnimatorController == null && locomotionController != null)
            {
                animator.runtimeAnimatorController = locomotionController;
            }

            if (!initialized || forceInit)
            {
                idleVariation?.BindAnimator(animator);
                ResetToLocomotion();
                initialized = true;
            }

            return animator.runtimeAnimatorController != null;
        }

        private void KeepGroundedLocomotionPlaying(float speed, bool grounded, float vertical, bool jumping)
        {
            if (animator == null || !grounded || jumping) return;

            var state = animator.GetCurrentAnimatorStateInfo(0);
            if (state.IsName("Locomotion")) return;

            if (speed > 0.05f || state.IsName("Jump") || state.IsName("Fall") || state.IsName("Land"))
            {
                animator.Play(LocomotionHash, 0, 0f);
            }
        }

        private int lastLocomotionCycle = -1;

        private void RestartLocomotionIfClipEnded(float speed, bool grounded, bool jumping)
        {
            if (animator == null || !grounded || jumping || speed < 0.05f)
            {
                lastLocomotionCycle = -1;
                return;
            }

            var state = animator.GetCurrentAnimatorStateInfo(0);
            if (!state.IsName("Locomotion"))
            {
                lastLocomotionCycle = -1;
                return;
            }

            var cycle = Mathf.FloorToInt(state.normalizedTime);
            if (cycle <= 0)
            {
                lastLocomotionCycle = cycle;
                return;
            }

            if (cycle > lastLocomotionCycle)
            {
                animator.Play(LocomotionHash, 0, 0f);
            }

            lastLocomotionCycle = cycle;
        }

        private void ResetToLocomotion()
        {
            if (animator == null) return;

            animator.SetBool(IsJumpingHash, false);
            animator.SetBool(IsGroundedHash, true);
            animator.SetFloat(SpeedHash, 0f);
            animator.SetFloat(MoveBlendHash, 0f);
            animator.speed = 1f;
            animator.Play(LocomotionHash, 0, 0f);
            animator.Update(0f);
        }
    }
}
