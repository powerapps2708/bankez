using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Mobile quality tiers — LOW / MEDIUM / HIGH scalable rendering.</summary>
    public static class BankezMobileQualityManager
    {
        public enum QualityTier
        {
            Low = 0,
            Medium = 1,
            High = 2,
        }

        private static QualityTier activeTier = QualityTier.High;

        public static QualityTier ActiveTier => activeTier;

        public static void Apply(QualityTier tier = QualityTier.High)
        {
            activeTier = tier;

            switch (tier)
            {
                case QualityTier.Low:
                    QualitySettings.SetQualityLevel(2, true);
                    ApplyShadows(false, 40f);
                    ApplyFog(0.0012f);
                    QualitySettings.lodBias = 0.6f;
                    break;
                case QualityTier.Medium:
                    QualitySettings.SetQualityLevel(3, true);
                    ApplyShadows(true, 65f);
                    ApplyFog(0.0015f);
                    QualitySettings.lodBias = 0.85f;
                    break;
                default:
                    QualitySettings.SetQualityLevel(4, true);
                    ApplyShadows(true, 90f);
                    ApplyFog(0.0016f);
                    QualitySettings.lodBias = 1f;
                    break;
            }
        }

        public static float GetVegetationDensityMultiplier()
        {
            return activeTier switch
            {
                QualityTier.Low => 0.5f,
                QualityTier.Medium => 0.85f,
                _ => 1f,
            };
        }

        public static float GetLodBias()
        {
            return activeTier switch
            {
                QualityTier.Low => 0.6f,
                QualityTier.Medium => 0.85f,
                _ => 1f,
            };
        }

        public static int GetTerrainSegments(float worldSize)
        {
            return activeTier switch
            {
                QualityTier.Low => Mathf.Clamp(Mathf.RoundToInt(worldSize * 0.25f), 24, 36),
                QualityTier.Medium => Mathf.Clamp(Mathf.RoundToInt(worldSize * 0.35f), 36, 48),
                _ => Mathf.Clamp(Mathf.RoundToInt(worldSize * 0.45f), 48, 64),
            };
        }

        private static void ApplyShadows(bool enabled, float distance)
        {
            QualitySettings.shadows = enabled ? ShadowQuality.All : ShadowQuality.Disable;
            QualitySettings.shadowDistance = distance;
        }

        private static void ApplyFog(float density)
        {
            RenderSettings.fog = true;
            RenderSettings.fogDensity = density;
        }
    }
}
