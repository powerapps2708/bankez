using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// LARGE distant mountain silhouettes — player should feel small vs the world.
    /// PLACEHOLDER meshes — EXTERNAL PRODUCTION ASSET REQUIRED for final mountain art.
    /// </summary>
    public sealed class BankezMountainComposer
    {
        private readonly List<GameObject> spawned = new();

        public void Build(Transform parent, float playableRadius)
        {
            Clear();

            var root = new GameObject("Mountains_PLACEHOLDER");
            root.transform.SetParent(parent, false);
            spawned.Add(root);

            // Mountains FAR from player — min 70m, height 22-38m
            var peaks = new (Vector3 pos, Vector3 scale, float rotY)[]
            {
                (new Vector3(-playableRadius - 55f, 0f, 45f), new Vector3(48f, 32f, 38f), 12f),
                (new Vector3(playableRadius + 50f, 0f, 55f), new Vector3(56f, 38f, 42f), -18f),
                (new Vector3(-playableRadius - 40f, 0f, -35f), new Vector3(44f, 28f, 36f), 25f),
                (new Vector3(playableRadius + 45f, 0f, -40f), new Vector3(52f, 34f, 40f), -8f),
                (new Vector3(0f, 0f, playableRadius + 65f), new Vector3(72f, 42f, 50f), 0f),
            };

            for (var i = 0; i < peaks.Length; i++)
            {
                var peak = CreateMountainPeak($"Mountain_{i + 1}", peaks[i].scale);
                peak.transform.SetParent(root.transform, false);
                peak.transform.localPosition = peaks[i].pos;
                peak.transform.localRotation = Quaternion.Euler(0f, peaks[i].rotY, 0f);
            }
        }

        public void Clear()
        {
            for (var i = spawned.Count - 1; i >= 0; i--)
            {
                if (spawned[i] != null) Object.Destroy(spawned[i]);
            }

            spawned.Clear();
        }

        private static GameObject CreateMountainPeak(string name, Vector3 scale)
        {
            var root = new GameObject(name);

            // Layered cones for mountain silhouette — NOT tiny hills behind player
            var baseLayer = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            baseLayer.name = "Base";
            baseLayer.transform.SetParent(root.transform, false);
            baseLayer.transform.localScale = new Vector3(scale.x, scale.y * 0.35f, scale.z);
            baseLayer.transform.localPosition = new Vector3(0f, scale.y * 0.175f, 0f);
            ApplyMat(baseLayer, BankezEnvironmentPalette.MountainBaseMat);

            var midLayer = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            midLayer.name = "Mid";
            midLayer.transform.SetParent(root.transform, false);
            midLayer.transform.localScale = new Vector3(scale.x * 0.72f, scale.y * 0.35f, scale.z * 0.72f);
            midLayer.transform.localPosition = new Vector3(0f, scale.y * 0.52f, 0f);
            ApplyMat(midLayer, BankezEnvironmentPalette.MountainMidMat);

            var peakLayer = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            peakLayer.name = "Peak";
            peakLayer.transform.SetParent(root.transform, false);
            peakLayer.transform.localScale = new Vector3(scale.x * 0.38f, scale.y * 0.3f, scale.z * 0.38f);
            peakLayer.transform.localPosition = new Vector3(0f, scale.y * 0.82f, 0f);
            ApplyMat(peakLayer, BankezEnvironmentPalette.MountainPeakMat);

            // Snow cap
            var snow = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            snow.name = "SnowCap";
            snow.transform.SetParent(root.transform, false);
            snow.transform.localScale = new Vector3(scale.x * 0.22f, scale.y * 0.12f, scale.z * 0.22f);
            snow.transform.localPosition = new Vector3(0f, scale.y * 0.96f, 0f);
            ApplyMat(snow, BankezEnvironmentPalette.MountainSnowMat);

            foreach (var col in root.GetComponentsInChildren<Collider>())
            {
                Object.Destroy(col);
            }

            return root;
        }

        private static void ApplyMat(GameObject go, Material mat)
        {
            var r = go.GetComponent<Renderer>();
            if (r != null) r.sharedMaterial = mat;
        }
    }
}
