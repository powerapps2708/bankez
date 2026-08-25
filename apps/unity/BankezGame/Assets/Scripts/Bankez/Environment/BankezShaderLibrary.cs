using UnityEngine;
using UnityEngine.Rendering;

namespace Bankez.Environment
{
    /// <summary>Selects lit shader for current pipeline (URP when installed, Standard fallback).</summary>
    public static class BankezShaderLibrary
    {
        private static Shader cachedLit;

        public static bool IsUrpActive =>
            GraphicsSettings.currentRenderPipeline != null;

        public static Shader GetLitShader()
        {
            if (cachedLit != null) return cachedLit;

            cachedLit = Shader.Find("Universal Render Pipeline/Lit")
                ?? Shader.Find("Standard")
                ?? Shader.Find("Mobile/Diffuse")
                ?? Shader.Find("Diffuse");

            if (cachedLit == null)
            {
                Debug.LogError("[Bankez] No supported lit shader found — materials will fail.");
            }

            return cachedLit;
        }

        public static void ResetCache()
        {
            cachedLit = null;
        }
    }
}
