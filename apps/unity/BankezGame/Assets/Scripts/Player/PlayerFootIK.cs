using UnityEngine;

namespace Bankez.Player
{
    /// <summary>
    /// Basic foot IK hooks — activates only with a valid humanoid production avatar.
    /// Uses built-in Animator IK (no Animation Rigging package required).
    /// </summary>
    [DefaultExecutionOrder(100)]
    public sealed class PlayerFootIK : MonoBehaviour
    {
        [SerializeField] private Animator animator;
        [SerializeField] private PlayerMovementController movement;
        [SerializeField] private bool enableFootIk = false;
        [SerializeField] private float footRayHeight = 0.5f;
        [SerializeField] private float footRayDistance = 1.2f;
        [SerializeField] private float footOffset = 0.08f;
        [SerializeField] private float ikWeight = 0.65f;
        [SerializeField] private LayerMask groundMask = ~0;

        private bool isActive;

        private void Awake()
        {
            if (animator == null) animator = GetComponent<Animator>();
            if (movement == null) movement = GetComponentInParent<PlayerMovementController>();
        }

        public void BindAnimator(Animator target)
        {
            animator = target;
            isActive = false; // IK must live on the same GameObject as the Animator.
        }

        public void SetEnabled(bool value)
        {
            enableFootIk = value;
        }

        private void OnAnimatorIK(int layerIndex)
        {
            if (!enableFootIk || !isActive || animator == null || movement == null) return;
            if (!movement.IsGrounded || movement.LocomotionSpeed > 6.5f) return;

            ApplyFoot(HumanBodyBones.LeftFoot, AvatarIKGoal.LeftFoot);
            ApplyFoot(HumanBodyBones.RightFoot, AvatarIKGoal.RightFoot);
        }

        private void ApplyFoot(HumanBodyBones bone, AvatarIKGoal goal)
        {
            var foot = animator.GetBoneTransform(bone);
            if (foot == null) return;

            var origin = foot.position + Vector3.up * footRayHeight;
            if (!Physics.Raycast(origin, Vector3.down, out var hit, footRayDistance + footRayHeight, groundMask, QueryTriggerInteraction.Ignore))
            {
                animator.SetIKPositionWeight(goal, 0f);
                animator.SetIKRotationWeight(goal, 0f);
                return;
            }

            animator.SetIKPositionWeight(goal, ikWeight);
            animator.SetIKRotationWeight(goal, ikWeight * 0.5f);
            animator.SetIKPosition(goal, hit.point + Vector3.up * footOffset);

            var forward = transform.forward;
            forward.y = 0f;
            if (forward.sqrMagnitude > 0.001f)
            {
                animator.SetIKRotation(goal, Quaternion.LookRotation(forward.normalized, hit.normal));
            }
        }
    }
}
