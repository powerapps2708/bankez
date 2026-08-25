using UnityEngine;

namespace Bankez.Player
{
    /// <summary>
    /// Detects a genuine humanoid model under ProductionModel and activates it.
    /// Falls back to TEMP placeholder when no production asset is present.
    /// </summary>
    public sealed class PlayerModelDropIn : MonoBehaviour
    {
        public const string ProductionRootName = "ProductionModel_DROP_IN_FBX_HERE";

        [SerializeField] private Transform productionRoot;
        [SerializeField] private PlayerCharacterVisuals visuals;
        [SerializeField] private PlayerAnimationController animationController;
        [SerializeField] private PlayerFootIK footIk;

        public bool HasProductionModel { get; private set; }
        public Animator ProductionAnimator { get; private set; }

        private void Awake()
        {
            if (visuals == null) visuals = GetComponent<PlayerCharacterVisuals>();
            if (animationController == null) animationController = GetComponent<PlayerAnimationController>();
            if (footIk == null) footIk = GetComponentInChildren<PlayerFootIK>();
        }

        /// <summary>Scan production root and switch visuals if a valid humanoid is found.</summary>
        public bool TryActivateProductionModel()
        {
            ResolveProductionRoot();
            if (productionRoot == null)
            {
                HasProductionModel = false;
                return false;
            }

            var animator = FindProductionAnimator(productionRoot);
            if (animator == null || animator.avatar == null || !animator.avatar.isValid || !animator.isHuman)
            {
                HasProductionModel = false;
                visuals?.SetProductionModelActive(false);
                Debug.Log("[Bankez] EXTERNAL ASSET REQUIRED — no humanoid model in ProductionModel. Using TEMP placeholder.");
                return false;
            }

            ProductionAnimator = animator;
            HasProductionModel = true;

            visuals?.SetProductionModelActive(true);
            visuals?.BindHumanoidBones(animator);
            animationController?.BindAnimator(animator);
            EnsureProductionAnimator(animator);
            DisableStubAnimatorRoot();
            DisableFootIkOnStub();

            Debug.Log($"[Bankez] Production character active: {animator.gameObject.name}");
            return true;
        }

        private void DisableStubAnimatorRoot()
        {
            var visualRoot = visuals != null ? visuals.VisualRoot : transform.Find("VisualRoot");
            if (visualRoot == null) return;

            var stub = visualRoot.Find("AnimatorRoot");
            if (stub != null)
            {
                stub.gameObject.SetActive(false);
            }
        }

        private void DisableFootIkOnStub()
        {
            if (footIk == null) footIk = GetComponentInChildren<PlayerFootIK>(true);
            if (footIk != null)
            {
                footIk.SetEnabled(false);
            }
        }

        private void EnsureProductionAnimator(Animator target)
        {
            if (target == null) return;

            target.enabled = true;
            target.applyRootMotion = false;
            target.cullingMode = AnimatorCullingMode.AlwaysAnimate;
            target.updateMode = AnimatorUpdateMode.Normal;
        }

        private void ResolveProductionRoot()
        {
            if (productionRoot != null) return;

            var visualRoot = visuals != null ? visuals.VisualRoot : transform;
            productionRoot = visualRoot != null
                ? visualRoot.Find(ProductionRootName)
                : transform.Find(ProductionRootName);
        }

        private static Animator FindProductionAnimator(Transform root)
        {
            if (root == null) return null;

            var animators = root.GetComponentsInChildren<Animator>(true);
            foreach (var anim in animators)
            {
                if (anim.avatar != null && anim.avatar.isValid && anim.isHuman)
                {
                    return anim;
                }
            }

            return null;
        }
    }
}
