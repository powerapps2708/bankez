using UnityEngine;
using UnityEngine.Rendering;

namespace Bankez.Environment
{
    /// <summary>Premium stylized lighting — bright, readable, atmospheric depth.</summary>
    public static class BankezSceneLighting
    {
        public static void Apply()
        {
            ApplySkyAndAmbient();
            ApplyDirectionalLight();
            ApplyFog();
            ApplyCharacterLightingHints();
        }

        private static void ApplySkyAndAmbient()
        {
            var skyShader = Shader.Find("Skybox/Procedural");
            if (skyShader != null)
            {
                var sky = new Material(skyShader) { name = "Bankez_Sky_Procedural" };
                sky.SetFloat("_SunSize", 0.035f);
                sky.SetFloat("_SunSizeConvergence", 5f);
                sky.SetFloat("_AtmosphereThickness", 0.88f);
                sky.SetColor("_SkyTint", new Color(0.62f, 0.78f, 0.95f));
                sky.SetColor("_GroundColor", new Color(0.22f, 0.34f, 0.26f));
                sky.SetFloat("_Exposure", 1.22f);
                RenderSettings.skybox = sky;
            }

            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.62f, 0.72f, 0.88f);
            RenderSettings.ambientEquatorColor = new Color(0.62f, 0.60f, 0.56f);
            RenderSettings.ambientGroundColor = new Color(0.26f, 0.34f, 0.28f);
            RenderSettings.reflectionIntensity = 0.48f;
            RenderSettings.defaultReflectionMode = DefaultReflectionMode.Skybox;
        }

        private static void ApplyDirectionalLight()
        {
            var lightGo = GameObject.Find("Directional Light") ?? new GameObject("Directional Light");
            var light = lightGo.GetComponent<Light>() ?? lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.color = new Color(1f, 0.97f, 0.90f);
            light.intensity = 1.35f;
            light.shadows = LightShadows.Soft;
            light.shadowStrength = 0.62f;
            light.shadowBias = 0.035f;
            light.shadowNormalBias = 0.32f;

            lightGo.transform.rotation = Quaternion.Euler(50f, -35f, 0f);
        }

        private static void ApplyFog()
        {
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = new Color(0.58f, 0.70f, 0.86f);
            RenderSettings.fogDensity = BankezMobileQualityManager.ActiveTier switch
            {
                BankezMobileQualityManager.QualityTier.Low => 0.0010f,
                BankezMobileQualityManager.QualityTier.Medium => 0.0012f,
                _ => 0.0013f,
            };
        }

        private static void ApplyCharacterLightingHints()
        {
            RenderSettings.subtractiveShadowColor = new Color(0.28f, 0.32f, 0.38f, 1f);
        }
    }
}
