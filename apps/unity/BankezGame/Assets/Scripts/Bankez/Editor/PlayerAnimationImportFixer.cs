#if UNITY_EDITOR
using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>Fixes Mixamo animation FBX imports — Humanoid avatar + looping locomotion clips.</summary>
    public static class PlayerAnimationImportFixer
    {
        private const string HeroPath = "Assets/Characters/Player/Models/BankezHero.fbx";
        private const string AnimationsFolder = "Assets/Characters/Player/Animations";

        [MenuItem("Bankez/Fix Mixamo Animation Imports (Humanoid)")]
        public static void FixAllAnimationImports()
        {
            var sourceAvatar = LoadHeroAvatar();
            if (sourceAvatar == null)
            {
                EditorUtility.DisplayDialog(
                    "Bankez",
                    "BankezHero avatar not found.\n\nImport BankezHero.fbx to Models/ first.",
                    "OK");
                return;
            }

            if (!AssetDatabase.IsValidFolder(AnimationsFolder))
            {
                EditorUtility.DisplayDialog("Bankez", "Animations folder not found.", "OK");
                return;
            }

            var fixedCount = 0;
            var guids = AssetDatabase.FindAssets("", new[] { AnimationsFolder });
            foreach (var guid in guids)
            {
                var path = AssetDatabase.GUIDToAssetPath(guid);
                if (!path.EndsWith(".fbx", StringComparison.OrdinalIgnoreCase)) continue;

                if (FixSingle(path, sourceAvatar))
                {
                    fixedCount++;
                }
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            EditorUtility.DisplayDialog(
                "Bankez",
                fixedCount > 0
                    ? $"Fixed {fixedCount} animation FBX file(s).\n\nHumanoid + BankezHero avatar\nWalk/Run/Idle set to LOOP\n\nPlay MyWorld and test WASD."
                    : "No animation FBX files found in Animations/ folder.",
                "OK");
        }

        public static Avatar LoadHeroAvatar()
        {
            return AssetDatabase.LoadAllAssetsAtPath(HeroPath).OfType<Avatar>().FirstOrDefault();
        }

        public static bool FixSingle(string assetPath, Avatar sourceAvatar)
        {
            var importer = AssetImporter.GetAtPath(assetPath) as ModelImporter;
            if (importer == null || sourceAvatar == null) return false;

            importer.animationType = ModelImporterAnimationType.Human;
            importer.avatarSetup = ModelImporterAvatarSetup.CopyFromOther;
            importer.sourceAvatar = sourceAvatar;
            importer.importAnimation = true;
            importer.materialImportMode = ModelImporterMaterialImportMode.None;

            ConfigureClipLooping(importer, assetPath);
            importer.SaveAndReimport();
            ApplyClipLoopFlags(assetPath, ShouldLoopLocomotionClip(assetPath));

            Debug.Log($"[Bankez] Fixed animation import (Humanoid + loop): {assetPath}");
            return true;
        }

        public static void ConfigureClipLoopingPublic(ModelImporter importer, string assetPath)
        {
            ConfigureClipLooping(importer, assetPath);
        }

        private static bool ShouldLoopLocomotionClip(string assetPath)
        {
            var fileName = Path.GetFileNameWithoutExtension(assetPath).ToLowerInvariant();
            if (fileName.Contains("sprint")) return false;
            if (fileName.Contains("jump") || fileName.Contains("land")) return false;

            return fileName.Contains("idle")
                   || fileName.Contains("walk")
                   || fileName.Contains("run")
                   || fileName.Contains("fall");
        }

        private static void ConfigureClipLooping(ModelImporter importer, string assetPath)
        {
            var shouldLoop = ShouldLoopLocomotionClip(assetPath);

            var clips = importer.clipAnimations;
            if (clips == null || clips.Length == 0)
            {
                clips = importer.defaultClipAnimations;
            }

            if (clips == null || clips.Length == 0) return;

            foreach (var clip in clips)
            {
                clip.loopTime = shouldLoop;
            }

            importer.clipAnimations = clips;
        }

        private static void ApplyClipLoopFlags(string assetPath, bool shouldLoop)
        {
            foreach (var asset in AssetDatabase.LoadAllAssetsAtPath(assetPath))
            {
                if (asset is not AnimationClip clip) continue;
                if (clip.name.StartsWith("__", StringComparison.Ordinal)) continue;
                if (clip.name.StartsWith("TEMP_", StringComparison.Ordinal)) continue;

                var settings = AnimationUtility.GetAnimationClipSettings(clip);
                settings.loopTime = shouldLoop;
                AnimationUtility.SetAnimationClipSettings(clip, settings);
                EditorUtility.SetDirty(clip);
            }
        }
    }
}
#endif
