using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Distant horizon — soft silhouettes ONLY beyond playable bounds.
    /// No inner-ring black pillars inside the walkable world.
    /// </summary>
    public sealed class BankezDistantWorldComposer
    {
        private readonly List<GameObject> spawned = new();

        public void Build(Transform parent, float playableSizeX, float playableSizeZ)
        {
            Clear();

            var root = new GameObject("Bankez_DistantHorizon");
            root.transform.SetParent(parent, false);
            spawned.Add(root);

            var playableRadius = Mathf.Max(playableSizeX, playableSizeZ) * 0.5f;
            BuildHorizonBackdrop(root.transform, playableSizeX, playableSizeZ);
            BuildDistantHills(root.transform, playableRadius);
            BuildFarSkyline(root.transform, playableRadius);
        }

        public void Clear()
        {
            for (var i = spawned.Count - 1; i >= 0; i--)
            {
                if (spawned[i] != null) Object.Destroy(spawned[i]);
            }

            spawned.Clear();
        }

        private static void BuildHorizonBackdrop(Transform root, float sizeX, float sizeZ)
        {
            var horizonSize = Mathf.Max(sizeX, sizeZ) * 2.8f;
            var horizon = BankezEnvironmentKitFactory.CreateGround(
                "TEMP_HorizonBackdrop",
                new Vector3(horizonSize, 1f, horizonSize),
                BankezEnvironmentPalette.HorizonBackdropMat);
            horizon.transform.SetParent(root, false);
            horizon.transform.localPosition = new Vector3(0f, -0.08f, 0f);
            Object.Destroy(horizon.GetComponent<Collider>());
        }

        private static void BuildDistantHills(Transform root, float playableRadius)
        {
            var hills = new GameObject("TEMP_DistantHills");
            hills.transform.SetParent(root, false);

            var spots = new (Vector3 pos, Vector3 scale)[]
            {
                (new Vector3(-playableRadius - 28f, 0f, 50f), new Vector3(18f, 2.5f, 12f)),
                (new Vector3(playableRadius + 24f, 0f, 52f), new Vector3(20f, 2.8f, 14f)),
            };

            for (var i = 0; i < spots.Length; i++)
            {
                var hill = BankezEnvironmentKitFactory.CreateDistantHill($"TEMP_DistantHill_{i + 1}", spots[i].scale);
                hill.transform.SetParent(hills.transform, false);
                hill.transform.localPosition = spots[i].pos;
            }
        }

        private static void BuildFarSkyline(Transform root, float playableRadius)
        {
            var skyline = new GameObject("TEMP_FarSkyline");
            skyline.transform.SetParent(root, false);

            var minRadius = playableRadius + 22f;
            var count = 10;
            for (var i = 0; i < count; i++)
            {
                var angle = (i * 37f + 10f) * Mathf.Deg2Rad;
                var radius = minRadius + (i % 3) * 8f;
                var x = Mathf.Sin(angle) * radius;
                var z = Mathf.Cos(angle) * radius;

                if (Mathf.Abs(x) < playableRadius * 0.55f && Mathf.Abs(z) < playableRadius * 0.55f)
                    continue;

                var height = 4f + (i % 4) * 1.2f;
                var building = BankezEnvironmentKitFactory.CreateDistantSilhouette(
                    $"TEMP_FarSkyline_{i + 1}",
                    new Vector3(3.5f + (i % 2), height, 2.8f));
                building.transform.SetParent(skyline.transform, false);
                building.transform.localPosition = new Vector3(x, 0f, z);
                building.transform.localRotation = Quaternion.Euler(0f, -angle * Mathf.Rad2Deg, 0f);
            }
        }
    }
}
