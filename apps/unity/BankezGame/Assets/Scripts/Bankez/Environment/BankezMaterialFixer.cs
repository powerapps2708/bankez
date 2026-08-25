using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Fixes pink/magenta materials from missing or wrong-pipeline shaders.</summary>
    public static class BankezMaterialFixer
    {
        public static int FixHierarchy(Transform root)
        {
            if (root == null) return 0;
            var fixedCount = 0;
            foreach (var renderer in root.GetComponentsInChildren<Renderer>(true))
            {
                fixedCount += FixRenderer(renderer);
            }

            return fixedCount;
        }

        public static int FixRenderer(Renderer renderer)
        {
            if (renderer == null) return 0;
            var fixedCount = 0;
            var mats = renderer.sharedMaterials;
            for (var i = 0; i < mats.Length; i++)
            {
                var mat = mats[i];
                if (mat == null || mat.shader == null || !mat.shader.isSupported)
                {
                    mats[i] = CreateFallbackMaterial(renderer.gameObject.name, i);
                    fixedCount++;
                    continue;
                }

                if (mat.shader.name.Contains("Hidden") || mat.shader.name == "Standard (Specular setup)")
                {
                    RemapToLitShader(mat);
                    fixedCount++;
                }
            }

            if (fixedCount > 0)
            {
                renderer.sharedMaterials = mats;
            }

            return fixedCount;
        }

        private static void RemapToLitShader(Material mat)
        {
            var color = mat.HasProperty("_Color") ? mat.GetColor("_Color") : Color.white;
            var mainTex = mat.HasProperty("_MainTex") ? mat.GetTexture("_MainTex") : null;

            mat.shader = BankezShaderLibrary.GetLitShader();
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", color);
            if (mainTex != null)
            {
                if (mat.HasProperty("_MainTex")) mat.SetTexture("_MainTex", mainTex);
                if (mat.HasProperty("_BaseMap")) mat.SetTexture("_BaseMap", mainTex);
            }

            if (mat.HasProperty("_Glossiness")) mat.SetFloat("_Glossiness", 0.25f);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", 0.25f);
        }

        private static Material CreateFallbackMaterial(string objectName, int index)
        {
            var lower = objectName.ToLowerInvariant();
            if (lower.Contains("gold") || lower.Contains("reward") || lower.Contains("landmark"))
                return BankezEnvironmentPalette.GoldMat;
            if (lower.Contains("trunk") || lower.Contains("wood") || lower.Contains("fence"))
                return BankezEnvironmentPalette.WoodMat;
            if (lower.Contains("foliage") || lower.Contains("tree") || lower.Contains("bush") || lower.Contains("hedge"))
                return BankezEnvironmentPalette.FoliageMat;
            if (lower.Contains("path") || lower.Contains("sidewalk"))
                return BankezEnvironmentPalette.PathMat;
            if (lower.Contains("rock") || lower.Contains("stone"))
                return BankezEnvironmentPalette.StoneMat;
            if (lower.Contains("window") || lower.Contains("glass"))
                return BankezEnvironmentPalette.WindowMat;
            if (lower.Contains("teal") || lower.Contains("slot"))
                return BankezEnvironmentPalette.TealMat;

            return index % 2 == 0
                ? BankezEnvironmentPalette.HouseWallMat
                : BankezEnvironmentPalette.DarkBaseMat;
        }
    }
}
