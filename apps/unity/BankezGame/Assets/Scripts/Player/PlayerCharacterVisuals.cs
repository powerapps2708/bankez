using System;
using System.Collections.Generic;
using Bankez.Environment;
using UnityEngine;

namespace Bankez.Player
{
    public enum CharacterAttachmentSlot
    {
        Head,
        Hair,
        Face,
        Body,
        Top,
        Bottom,
        Shoes,
        Back,
        Hands,
        Accessory,
        Armor,
        SpecialEffect,
    }

    /// <summary>Visual layer + attachment anchors for production model swap.</summary>
    public sealed class PlayerCharacterVisuals : MonoBehaviour
    {
        [Serializable]
        public sealed class SlotBinding
        {
            public CharacterAttachmentSlot slot;
            public Transform anchor;
        }

        [SerializeField] private Transform visualRoot;
        [SerializeField] private GameObject productionModelRoot;
        [SerializeField] private GameObject placeholderVisualRoot;
        [SerializeField] private List<SlotBinding> slots = new();
        [SerializeField] private Animator animator;
        [SerializeField] private float defaultCharacterHeight = 1.78f;
        [SerializeField] private float groundLiftEpsilon = 0.01f;

        private readonly Dictionary<CharacterAttachmentSlot, Transform> slotMap = new();
        private readonly Dictionary<CharacterAttachmentSlot, GameObject> attachedCosmetics = new();
        private PlayerCustomizationProfile activeProfile;
        private float appliedGroundLift;

        public PlayerCustomizationProfile ActiveProfile => activeProfile;

        public Animator Animator => animator;
        public Transform VisualRoot => visualRoot;
        public bool UsingPlaceholder => placeholderVisualRoot != null && placeholderVisualRoot.activeSelf;
        public bool HasHumanoidAnimator => animator != null && animator.isHuman && animator.avatar != null && animator.avatar.isValid;

        private void Awake()
        {
            RebuildSlotMap();
        }

        public void RebuildSlotMap()
        {
            slotMap.Clear();
            foreach (var slot in slots)
            {
                if (slot?.anchor != null)
                {
                    slotMap[slot.slot] = slot.anchor;
                }
            }
        }

        public Transform GetSlot(CharacterAttachmentSlot slot)
        {
            return slotMap.TryGetValue(slot, out var anchor) ? anchor : null;
        }

        public float GetCharacterHeight()
        {
            if (HasHumanoidAnimator)
            {
                var head = animator.GetBoneTransform(HumanBodyBones.Head);
                var leftFoot = animator.GetBoneTransform(HumanBodyBones.LeftFoot);
                var rightFoot = animator.GetBoneTransform(HumanBodyBones.RightFoot);
                if (head != null && (leftFoot != null || rightFoot != null))
                {
                    var footY = leftFoot != null && rightFoot != null
                        ? Mathf.Min(
                            transform.InverseTransformPoint(leftFoot.position).y,
                            transform.InverseTransformPoint(rightFoot.position).y)
                        : transform.InverseTransformPoint((leftFoot ?? rightFoot).position).y;
                    var headY = transform.InverseTransformPoint(head.position).y;
                    return Mathf.Max(headY - footY + 0.12f, defaultCharacterHeight);
                }
            }

            if (visualRoot != null)
            {
                var renderers = visualRoot.GetComponentsInChildren<Renderer>(true);
                if (renderers.Length > 0)
                {
                    var bounds = renderers[0].bounds;
                    for (var i = 1; i < renderers.Length; i++)
                    {
                        bounds.Encapsulate(renderers[i].bounds);
                    }

                    return Mathf.Max(bounds.size.y, defaultCharacterHeight);
                }
            }

            return defaultCharacterHeight;
        }

        public void SetProductionModelActive(bool productionActive)
        {
            if (productionModelRoot != null) productionModelRoot.SetActive(productionActive);
            if (placeholderVisualRoot != null) placeholderVisualRoot.SetActive(!productionActive);
        }

        /// <summary>Maps humanoid bones to customization slots when production model loads.</summary>
        public void BindHumanoidBones(Animator humanoidAnimator)
        {
            if (humanoidAnimator == null || !humanoidAnimator.isHuman) return;

            animator = humanoidAnimator;
            MapBone(CharacterAttachmentSlot.Head, HumanBodyBones.Head);
            MapBone(CharacterAttachmentSlot.Hair, HumanBodyBones.Head);
            MapBone(CharacterAttachmentSlot.Face, HumanBodyBones.Head);
            MapBone(CharacterAttachmentSlot.Body, HumanBodyBones.Spine);
            MapBone(CharacterAttachmentSlot.Top, HumanBodyBones.Chest);
            MapBone(CharacterAttachmentSlot.Bottom, HumanBodyBones.Hips);
            MapBone(CharacterAttachmentSlot.Shoes, HumanBodyBones.LeftFoot);
            MapBone(CharacterAttachmentSlot.Back, HumanBodyBones.UpperChest);
            MapBone(CharacterAttachmentSlot.Hands, HumanBodyBones.RightHand);
            MapBone(CharacterAttachmentSlot.Accessory, HumanBodyBones.Chest);
            MapBone(CharacterAttachmentSlot.Armor, HumanBodyBones.Spine);
            MapBone(CharacterAttachmentSlot.SpecialEffect, HumanBodyBones.Hips);
        }

        /// <summary>Raises production model so feet/mesh bottom sit on y=0. Returns lift applied.</summary>
        public float AlignProductionModelFeetToGround(float fallbackYOffset = 0.92f)
        {
            if (productionModelRoot == null) return 0f;

            var target = productionModelRoot.transform;
            var lowestY = SampleLowestLocalY();

            if (float.IsPositiveInfinity(lowestY))
            {
                ApplyGroundLift(target, fallbackYOffset);
                return fallbackYOffset;
            }

            if (lowestY >= -groundLiftEpsilon)
            {
                return appliedGroundLift;
            }

            var lift = -lowestY;
            ApplyGroundLift(target, appliedGroundLift + lift);
            return lift;
        }

        private float SampleLowestLocalY()
        {
            var lowestY = float.PositiveInfinity;

            if (HasHumanoidAnimator)
            {
                animator.Update(0f);

                foreach (var bone in new[]
                         {
                             HumanBodyBones.LeftFoot,
                             HumanBodyBones.RightFoot,
                             HumanBodyBones.LeftToes,
                             HumanBodyBones.RightToes,
                         })
                {
                    var boneTransform = animator.GetBoneTransform(bone);
                    if (boneTransform == null) continue;
                    lowestY = Mathf.Min(lowestY, transform.InverseTransformPoint(boneTransform.position).y);
                }
            }

            foreach (var renderer in productionModelRoot.GetComponentsInChildren<Renderer>(true))
            {
                if (renderer is SkinnedMeshRenderer smr)
                {
                    smr.updateWhenOffscreen = true;
                }

                lowestY = Mathf.Min(lowestY, transform.InverseTransformPoint(renderer.bounds.min).y);
            }

            return lowestY;
        }

        private void ApplyGroundLift(Transform target, float totalLift)
        {
            var pos = target.localPosition;
            pos.y = totalLift;
            target.localPosition = pos;
            appliedGroundLift = totalLift;
        }

        private void MapBone(CharacterAttachmentSlot slot, HumanBodyBones bone)
        {
            var transform = animator.GetBoneTransform(bone);
            if (transform == null) return;

            if (slotMap.TryGetValue(slot, out var existing) && existing != null)
            {
                existing.SetParent(transform, false);
                existing.localPosition = Vector3.zero;
                existing.localRotation = Quaternion.identity;
                return;
            }

            RegisterSlot(slot, transform);
        }

        public void AttachCosmetic(CharacterAttachmentSlot slot, GameObject prefab, string catalogKey = null)
        {
            if (prefab == null) return;

            var anchor = GetSlot(slot);
            if (anchor == null) return;

            if (attachedCosmetics.TryGetValue(slot, out var existing) && existing != null)
            {
                Destroy(existing);
            }

            var instance = Instantiate(prefab, anchor);
            instance.name = string.IsNullOrEmpty(catalogKey) ? prefab.name : catalogKey;
            attachedCosmetics[slot] = instance;
        }

        public void ApplyProfile(PlayerCustomizationProfile profile)
        {
            if (profile == null) return;
            activeProfile = profile;
            BankezCharacterCosmeticCatalog.Apply(gameObject, profile);
        }

        /// <summary>TEMP feedback when no animation clips assigned.</summary>
        public void ApplyPlaceholderLocomotionFeedback(float speed, bool grounded, float vertical)
        {
            if (visualRoot == null || !UsingPlaceholder) return;

            var bob = grounded
                ? Mathf.Sin(Time.time * (4f + speed * 0.35f)) * Mathf.Clamp01(speed / 7f) * 0.035f
                : 0f;
            visualRoot.localPosition = new Vector3(0f, bob, 0f);

            var lean = grounded ? Mathf.Clamp(speed / 7f, 0f, 1f) * 3.5f : Mathf.Clamp(-vertical, 0f, 8f);
            visualRoot.localRotation = Quaternion.Euler(lean, 0f, 0f);
        }

        public void RegisterSlot(CharacterAttachmentSlot slot, Transform anchor)
        {
            slots.Add(new SlotBinding { slot = slot, anchor = anchor });
            slotMap[slot] = anchor;
        }

        public void BindRuntimeRoots(
            Transform root,
            GameObject production,
            GameObject placeholder,
            Animator anim)
        {
            visualRoot = root;
            productionModelRoot = production;
            placeholderVisualRoot = placeholder;
            animator = anim;
            RebuildSlotMap();
        }
    }
}
