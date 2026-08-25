#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    public static class BankezVisualQualitySetup
    {
        [MenuItem("Bankez/Visual Quality/Apply HIGH Mobile Quality")]
        public static void ApplyHighQuality()
        {
            Bankez.Environment.BankezMobileQualityManager.Apply(
                Bankez.Environment.BankezMobileQualityManager.QualityTier.High);
            Bankez.Environment.BankezSceneLighting.Apply();
            EditorUtility.DisplayDialog(
                "Bankez Visual Quality",
                "HIGH mobile quality applied.\n\nPress Play in MyWorld to see the upgrade.",
                "OK");
        }

        [MenuItem("Bankez/Visual Quality/Apply MEDIUM Mobile Quality")]
        public static void ApplyMediumQuality()
        {
            Bankez.Environment.BankezMobileQualityManager.Apply(
                Bankez.Environment.BankezMobileQualityManager.QualityTier.Medium);
            Bankez.Environment.BankezSceneLighting.Apply();
        }

        [MenuItem("Bankez/Visual Quality/Apply LOW Mobile Quality")]
        public static void ApplyLowQuality()
        {
            Bankez.Environment.BankezMobileQualityManager.Apply(
                Bankez.Environment.BankezMobileQualityManager.QualityTier.Low);
            Bankez.Environment.BankezSceneLighting.Apply();
        }

        [MenuItem("Bankez/Visual Quality/Fix Scene Materials (Pink Fix)")]
        public static void FixSceneMaterials()
        {
            var fixedCount = 0;
            foreach (var renderer in Object.FindObjectsOfType<Renderer>())
            {
                fixedCount += Bankez.Environment.BankezMaterialFixer.FixRenderer(renderer);
            }

            EditorUtility.DisplayDialog(
                "Bankez Material Fix",
                $"Fixed {fixedCount} material slot(s).\n\nIf pink objects remain, select them and check missing prefab materials.",
                "OK");
        }

        [MenuItem("Bankez/Visual Quality/URP Setup Instructions")]
        public static void ShowUrpInstructions()
        {
            EditorUtility.DisplayDialog(
                "Bankez URP Setup",
                "This project currently uses Built-in rendering with URP-ready shaders.\n\n" +
                "To enable URP (recommended for final mobile polish):\n" +
                "1. Window → Package Manager → Install 'Universal RP'\n" +
                "2. Create URP Asset: Assets → Create → Rendering → URP Asset\n" +
                "3. Edit → Project Settings → Graphics → assign URP Asset\n" +
                "4. Edit → Project Settings → Quality → assign URP Asset per tier\n\n" +
                "BankezShaderLibrary auto-detects URP Lit when installed.\n" +
                "No gameplay code changes required.",
                "OK");
        }
    }
}
#endif
