using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Subtle idle variation via IdleVariation animator float — production model only.</summary>
    public sealed class PlayerIdleVariation : MonoBehaviour
    {
        private static readonly int IdleVariationHash = Animator.StringToHash("IdleVariation");

        [SerializeField] private Animator animator;
        [SerializeField] private PlayerMovementController movement;
        [SerializeField] private float variationIntervalMin = 4f;
        [SerializeField] private float variationIntervalMax = 9f;
        [SerializeField] private float variationBlendSpeed = 0.8f;

        private bool active;
        private float nextVariationTime;
        private float targetVariation;
        private float currentVariation;

        private void Awake()
        {
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (movement == null) movement = GetComponent<PlayerMovementController>();
        }

        public void SetActive(bool value)
        {
            active = value;
            if (!active)
            {
                currentVariation = 0f;
                targetVariation = 0f;
            }
            else
            {
                ScheduleNext();
            }
        }

        public void BindAnimator(Animator target)
        {
            animator = target;
        }

        private void Update()
        {
            if (!active || animator == null || movement == null) return;

            if (movement.LocomotionSpeed > 0.15f || !movement.IsGrounded)
            {
                targetVariation = 0f;
            }
            else if (Time.time >= nextVariationTime)
            {
                targetVariation = Random.Range(0f, 1f);
                ScheduleNext();
            }

            currentVariation = Mathf.MoveTowards(currentVariation, targetVariation, variationBlendSpeed * Time.deltaTime);
            animator.SetFloat(IdleVariationHash, currentVariation);
        }

        private void ScheduleNext()
        {
            nextVariationTime = Time.time + Random.Range(variationIntervalMin, variationIntervalMax);
        }
    }
}
