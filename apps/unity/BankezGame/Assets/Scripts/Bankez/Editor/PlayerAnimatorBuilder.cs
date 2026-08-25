#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>Idle / Walk / Run blend tree + optional Jump — no Sprint, Fall, or Land.</summary>
    public static class PlayerAnimatorBuilder
    {
        private const string DefaultPath = "Assets/Characters/Player/Animations/PlayerLocomotion.controller";

        [MenuItem("Bankez/Rebuild Player Locomotion (Simplified)")]
        public static void RebuildSimplifiedMenu()
        {
            if (AssetDatabase.LoadAssetAtPath<AnimatorController>(DefaultPath) != null)
            {
                AssetDatabase.DeleteAsset(DefaultPath);
            }

            var settings = new Bankez.Player.PlayerMovementSettings();
            BuildSimplified(DefaultPath, settings);
            AssetDatabase.SaveAssets();

            EditorUtility.DisplayDialog(
                "Bankez",
                "PlayerLocomotion rebuilt.\n\nIdle · Walk · Run · Jump\n\nRun: Bankez → Assign Production Animation Clips",
                "OK");
        }

        public static AnimatorController BuildOrUpgrade(string assetPath, Bankez.Player.PlayerMovementSettings settings)
        {
            var existing = AssetDatabase.LoadAssetAtPath<AnimatorController>(assetPath);
            if (existing != null)
            {
                return existing;
            }

            return BuildSimplified(assetPath, settings);
        }

        public static AnimatorController BuildSimplified(string assetPath, Bankez.Player.PlayerMovementSettings settings)
        {
            EnsureDirectory(assetPath);
            var controller = AnimatorController.CreateAnimatorControllerAtPath(assetPath);

            controller.AddParameter("Speed", AnimatorControllerParameterType.Float);
            controller.AddParameter("MoveBlend", AnimatorControllerParameterType.Float);
            controller.AddParameter("IsGrounded", AnimatorControllerParameterType.Bool);
            controller.AddParameter("IsJumping", AnimatorControllerParameterType.Bool);
            controller.AddParameter("IdleVariation", AnimatorControllerParameterType.Float);
            controller.AddParameter("Emote", AnimatorControllerParameterType.Trigger);
            controller.AddParameter("Celebrate", AnimatorControllerParameterType.Trigger);
            controller.AddParameter("Interact", AnimatorControllerParameterType.Trigger);
            controller.AddParameter("Dance", AnimatorControllerParameterType.Trigger);

            var root = controller.layers[0].stateMachine;
            var locomotion = CreateLocomotionBlendTree(controller, settings);
            var locomotionState = root.AddState("Locomotion", new Vector3(280, 0, 0));
            locomotionState.motion = locomotion;
            root.defaultState = locomotionState;

            var jump = root.AddState("Jump", new Vector3(520, 0, 0));
            jump.motion = CreateStubClip("TEMP_Jump");

            root.AddState("Emote", new Vector3(760, 0, 0));
            root.AddState("Celebrate", new Vector3(760, 80, 0));
            root.AddState("Interact", new Vector3(760, 160, 0));
            root.AddState("Dance", new Vector3(760, 240, 0));

            AddTransition(locomotionState, jump, AnimatorConditionMode.If, 0, "IsJumping");
            AddTransition(jump, locomotionState, AnimatorConditionMode.If, 0, "IsGrounded");

            Debug.Log("[Bankez] Simplified PlayerLocomotion.controller created.");
            return controller;
        }

        public static AnimatorController BuildOrLoad(string assetPath, Bankez.Player.PlayerMovementSettings settings)
            => BuildOrUpgrade(assetPath, settings);

        private static BlendTree CreateLocomotionBlendTree(
            AnimatorController controller,
            Bankez.Player.PlayerMovementSettings settings)
        {
            var tree = new BlendTree
            {
                name = "LocomotionBlend",
                blendType = BlendTreeType.Simple1D,
                blendParameter = "Speed",
                useAutomaticThresholds = false,
            };

            tree.AddChild(CreateStubClip("TEMP_Idle"), 0f);
            tree.AddChild(CreateStubClip("TEMP_Walk"), settings.walkSpeed);
            tree.AddChild(CreateStubClip("TEMP_Run"), settings.runSpeed);
            tree.minThreshold = 0f;
            tree.maxThreshold = settings.runSpeed;

            AssetDatabase.AddObjectToAsset(tree, controller);
            return tree;
        }

        private static AnimationClip CreateStubClip(string clipName)
        {
            var clip = new AnimationClip { name = clipName };
            clip.SetCurve("", typeof(Transform), "localPosition.x", AnimationCurve.Constant(0f, 1f, 0f));
            return clip;
        }

        private static void AddTransition(
            AnimatorState from,
            AnimatorState to,
            AnimatorConditionMode mode = AnimatorConditionMode.If,
            float threshold = 0,
            string parameter = "",
            bool exitOnly = false,
            float exitTime = 0.15f)
        {
            var t = from.AddTransition(to);
            t.hasExitTime = exitOnly;
            t.exitTime = exitTime;
            t.duration = 0.12f;
            if (!exitOnly)
            {
                t.AddCondition(mode, threshold, parameter);
            }
        }

        private static void EnsureDirectory(string assetPath)
        {
            var dir = Path.GetDirectoryName(assetPath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }
        }
    }
}
#endif
