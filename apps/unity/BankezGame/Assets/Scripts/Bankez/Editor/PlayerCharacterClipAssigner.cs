#if UNITY_EDITOR
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>Assigns Idle / Walk / Run + Jump clips to PlayerLocomotion.controller.</summary>
    public static class PlayerCharacterClipAssigner
    {
        private const string AnimationsFolder = "Assets/Characters/Player/Animations";
        private const string ControllerPath = "Assets/Characters/Player/Animations/PlayerLocomotion.controller";

        private static readonly (string token, float threshold)[] LocomotionTokens =
        {
            ("idle", 0f),
            ("walk", 2.8f),
            ("run", 5.5f),
        };

        [MenuItem("Bankez/Assign Production Animation Clips")]
        public static void AssignFromAnimationsFolder()
        {
            FixAndAssignClips(showDialog: true);
        }

        [MenuItem("Bankez/Fix Player Leg Animations (Import + Clips)")]
        public static void FixPlayerLegAnimations()
        {
            PlayerAnimationImportFixer.FixAllAnimationImports();
            FixAndAssignClips(showDialog: true);
        }

        private static void FixAndAssignClips(bool showDialog)
        {
            var controller = AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath);
            if (controller == null)
            {
                EditorUtility.DisplayDialog("Bankez", "PlayerLocomotion.controller not found. Run Rebuild Player Locomotion first.", "OK");
                return;
            }

            var clips = LoadClips();
            if (clips.Count == 0)
            {
                EditorUtility.DisplayDialog(
                    "Bankez",
                    "No animation clips found in:\n" + AnimationsFolder +
                    "\n\nImport Mixamo FBX: Idle, Walk, Run, Jump",
                    "OK");
                return;
            }

            var assigned = AssignLocomotionBlendTree(controller, clips);
            assigned += AssignStateClip(controller, "Jump", clips, "jump");

            EditorUtility.SetDirty(controller);
            AssetDatabase.SaveAssets();

            var missing = GetMissingTokens(clips);
            var message = assigned > 0
                ? $"Assigned {assigned} clip(s) to PlayerLocomotion.controller."
                : "Could not match clips. Name FBX files: Idle, Walk, Run, Jump";

            if (missing.Count > 0)
            {
                message += "\n\nStill missing:\n• " + string.Join("\n• ", missing);
            }

            if (showDialog)
            {
                EditorUtility.DisplayDialog("Bankez", message, "OK");
            }
        }

        private static List<AnimationClip> LoadClips()
        {
            var results = new List<AnimationClip>();
            if (!AssetDatabase.IsValidFolder(AnimationsFolder)) return results;

            var guids = AssetDatabase.FindAssets("", new[] { AnimationsFolder });
            foreach (var guid in guids)
            {
                var path = AssetDatabase.GUIDToAssetPath(guid);
                if (string.IsNullOrEmpty(path) || Directory.Exists(path)) continue;
                if (path.EndsWith(".controller", System.StringComparison.OrdinalIgnoreCase)) continue;

                foreach (var asset in AssetDatabase.LoadAllAssetsAtPath(path))
                {
                    if (asset is not AnimationClip clip) continue;
                    if (clip.name.StartsWith("TEMP_")) continue;
                    if (clip.name.StartsWith("__")) continue;

                    results.Add(clip);
                }
            }

            return results;
        }

        private static int AssignLocomotionBlendTree(AnimatorController controller, List<AnimationClip> clips)
        {
            var layer = controller.layers[0].stateMachine;
            var locomotionState = layer.states.FirstOrDefault(s => s.state.name == "Locomotion");
            if (locomotionState.state == null || locomotionState.state.motion is not BlendTree tree) return 0;

            var assigned = 0;
            var children = new List<ChildMotion>();

            foreach (var (token, threshold) in LocomotionTokens)
            {
                var clip = FindClip(clips, token);
                if (clip == null) continue;

                children.Add(new ChildMotion
                {
                    motion = clip,
                    threshold = threshold,
                    timeScale = 1f,
                });
                assigned++;
            }

            if (children.Count > 0)
            {
                tree.children = children.ToArray();
                tree.minThreshold = children.Min(c => c.threshold);
                tree.maxThreshold = children.Max(c => c.threshold);
            }

            return assigned;
        }

        private static int AssignStateClip(
            AnimatorController controller,
            string stateName,
            List<AnimationClip> clips,
            string token)
        {
            var layer = controller.layers[0].stateMachine;
            var match = layer.states.FirstOrDefault(s => s.state.name == stateName);
            if (match.state == null) return 0;

            var clip = FindClip(clips, token);
            if (clip == null) return 0;

            match.state.motion = clip;
            return 1;
        }

        private static AnimationClip FindClip(List<AnimationClip> clips, string token)
        {
            AnimationClip fallback = null;

            foreach (var clip in clips)
            {
                var path = AssetDatabase.GetAssetPath(clip);
                var fileName = Path.GetFileNameWithoutExtension(path).ToLowerInvariant();
                var clipName = clip.name.ToLowerInvariant();

                if (token == "run" && (fileName.Contains("sprint") || clipName.Contains("sprint")))
                {
                    continue;
                }

                if (fileName == token || clipName == token)
                {
                    return clip;
                }

                if (fileName.Contains(token) || clipName.Contains(token))
                {
                    fallback ??= clip;
                }
            }

            return fallback;
        }

        private static List<string> GetMissingTokens(List<AnimationClip> clips)
        {
            var missing = new List<string>();
            foreach (var (token, _) in LocomotionTokens)
            {
                if (FindClip(clips, token) == null)
                {
                    missing.Add(token);
                }
            }

            if (FindClip(clips, "jump") == null)
            {
                missing.Add("jump");
            }

            return missing;
        }
    }
}
#endif
