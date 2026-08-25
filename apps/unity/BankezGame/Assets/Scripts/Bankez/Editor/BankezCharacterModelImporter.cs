#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// Auto-configures humanoid FBX imports dropped into Characters/Player/Models/.
    /// </summary>
    public sealed class BankezCharacterModelImporter : AssetPostprocessor
    {
        private const string ModelsFolder = "Assets/Characters/Player/Models/";
        private const string AnimationsFolder = "Assets/Characters/Player/Animations/";
        private const string HeroPath = "Assets/Characters/Player/Models/BankezHero.fbx";

        private void OnPreprocessModel()
        {
            if (assetPath.StartsWith(ModelsFolder))
            {
                ConfigureHeroModel((ModelImporter)assetImporter);
                return;
            }

            if (assetPath.StartsWith(AnimationsFolder) &&
                assetPath.EndsWith(".fbx", System.StringComparison.OrdinalIgnoreCase))
            {
                ConfigureAnimationClip((ModelImporter)assetImporter);
            }
        }

        private static void ConfigureHeroModel(ModelImporter importer)
        {
            importer.animationType = ModelImporterAnimationType.Human;
            importer.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel;
            importer.importAnimation = true;
            importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
            importer.meshCompression = ModelImporterMeshCompression.Medium;
            importer.isReadable = false;
            importer.optimizeMeshPolygons = true;
            importer.optimizeMeshVertices = true;
            importer.weldVertices = true;

            Debug.Log($"[Bankez] Configured humanoid import: {importer.assetPath}");
        }

        private static void ConfigureAnimationClip(ModelImporter importer)
        {
            var sourceAvatar = PlayerAnimationImportFixer.LoadHeroAvatar();
            importer.animationType = ModelImporterAnimationType.Human;
            importer.avatarSetup = ModelImporterAvatarSetup.CopyFromOther;
            if (sourceAvatar != null)
            {
                importer.sourceAvatar = sourceAvatar;
            }

            importer.importAnimation = true;
            importer.materialImportMode = ModelImporterMaterialImportMode.None;
            PlayerAnimationImportFixer.ConfigureClipLoopingPublic(importer, importer.assetPath);

            Debug.Log($"[Bankez] Configured humanoid animation import: {importer.assetPath}");
        }

        private void OnPostprocessModel(GameObject root)
        {
            if (!assetPath.StartsWith(ModelsFolder)) return;
            if (assetPath.Contains("@")) return; // animation-only FBX handled separately

            foreach (var renderer in root.GetComponentsInChildren<SkinnedMeshRenderer>(true))
            {
                renderer.updateWhenOffscreen = false;
                renderer.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
            }
        }
    }
}
#endif
