using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Sparse authored vegetation zones — NOT hundreds of primitives.
    /// Density budget per art direction: forest belt at perimeter + hero trees near paths.
    /// PLACEHOLDER — EXTERNAL PRODUCTION ASSET REQUIRED for final vegetation prefabs.
    /// </summary>
    public sealed class BankezVegetationComposer
    {
        private readonly List<GameObject> spawned = new();

        public void Build(BankezWorldHierarchy.Nodes nodes, float worldSizeX, float worldSizeZ)
        {
            Clear();
            if (nodes == null) return;

            var density = BankezMobileQualityManager.GetVegetationDensityMultiplier();
            BuildForestBelt(nodes.Trees, worldSizeX, worldSizeZ, density);
            BuildHeroTrees(nodes.Trees);
            BuildBushes(nodes.Bushes, density);
            BuildRocks(nodes.Rocks, density);
            BuildPathFlowers(nodes.Flowers);
        }

        public void Clear()
        {
            for (var i = spawned.Count - 1; i >= 0; i--)
            {
                if (spawned[i] != null) Object.Destroy(spawned[i]);
            }

            spawned.Clear();
        }

        private void BuildForestBelt(Transform parent, float sizeX, float sizeZ, float density)
        {
            var halfX = sizeX * 0.5f;
            var halfZ = sizeZ * 0.5f;
            var belt = new GameObject("ForestBelt_PLACEHOLDER");
            belt.transform.SetParent(parent, false);
            spawned.Add(belt);

            var spots = new List<(Vector3 pos, BankezVegetationFactory.TreeSize size, int variant)>();

            // North forest edge — large trees at distance
            for (var i = 0; i < Mathf.RoundToInt(5 * density); i++)
            {
                var x = Mathf.Lerp(-halfX + 8f, halfX - 8f, i / 4f);
                spots.Add((new Vector3(x, 0f, halfZ - 6f - i * 2f), BankezVegetationFactory.TreeSize.Hero, i));
            }

            // East / West belts
            for (var i = 0; i < Mathf.RoundToInt(4 * density); i++)
            {
                var z = Mathf.Lerp(-halfZ + 10f, halfZ - 10f, i / 3f);
                spots.Add((new Vector3(halfX - 5f, 0f, z), BankezVegetationFactory.TreeSize.Medium, i + 2));
                spots.Add((new Vector3(-halfX + 5f, 0f, z), BankezVegetationFactory.TreeSize.Medium, i + 4));
            }

            // South distant trees
            for (var i = 0; i < Mathf.RoundToInt(3 * density); i++)
            {
                var x = (i - 1) * 14f;
                spots.Add((new Vector3(x, 0f, -halfZ + 8f), BankezVegetationFactory.TreeSize.Hero, i + 1));
            }

            foreach (var (pos, size, variant) in spots)
            {
                var tree = BankezVegetationFactory.CreateTree($"ForestTree_{variant}", size, variant);
                tree.transform.SetParent(belt.transform, false);
                var y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z);
                tree.transform.localPosition = new Vector3(pos.x, y, pos.z);
                tree.transform.localRotation = Quaternion.Euler(0f, variant * 47f, 0f);
                tree.transform.localScale = Vector3.one * (0.9f + variant * 0.08f);
            }
        }

        private void BuildHeroTrees(Transform parent)
        {
            var heroSpots = new[]
            {
                new Vector3(-24f, 0f, 8f),
                new Vector3(24f, 0f, 8f),
                new Vector3(-22f, 0f, -12f),
                new Vector3(22f, 0f, -10f),
            };

            for (var i = 0; i < heroSpots.Length; i++)
            {
                var tree = BankezVegetationFactory.CreateTree($"HeroTree_{i + 1}", BankezVegetationFactory.TreeSize.Hero, i);
                tree.transform.SetParent(parent, false);
                var pos = heroSpots[i];
                pos.y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z);
                tree.transform.localPosition = pos;
                tree.transform.localRotation = Quaternion.Euler(0f, i * 55f, 0f);
                spawned.Add(tree);
            }
        }

        private void BuildBushes(Transform parent, float density)
        {
            if (density < 0.5f) return;

            var bushSpots = new[]
            {
                new Vector3(-8f, 0f, 6f), new Vector3(8f, 0f, 6f),
                new Vector3(-6f, 0f, 22f), new Vector3(6f, 0f, 22f),
            };

            for (var i = 0; i < bushSpots.Length; i++)
            {
                var bush = BankezVegetationFactory.CreateBush($"Bush_{i + 1}", i);
                bush.transform.SetParent(parent, false);
                var pos = bushSpots[i];
                pos.y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z);
                bush.transform.localPosition = pos;
                spawned.Add(bush);
            }
        }

        private void BuildRocks(Transform parent, float density)
        {
            var rockSpots = new[]
            {
                (new Vector3(-14f, 0f, 14f), 1.2f),
                (new Vector3(15f, 0f, -8f), 0.9f),
                (new Vector3(-18f, 0f, -6f), 1.4f),
                (new Vector3(12f, 0f, 30f), 1f),
            };

            var count = Mathf.RoundToInt(rockSpots.Length * density);
            for (var i = 0; i < count; i++)
            {
                var (pos, scale) = rockSpots[i];
                var rock = BankezVegetationFactory.CreateRock($"Rock_{i + 1}", scale);
                rock.transform.SetParent(parent, false);
                pos.y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z);
                rock.transform.localPosition = pos;
                spawned.Add(rock);
            }
        }

        private void BuildPathFlowers(Transform parent)
        {
            var flowerSpots = new[]
            {
                new Vector3(-4.5f, 0f, -2f), new Vector3(4.5f, 0f, -2f),
                new Vector3(-4.8f, 0f, 12f), new Vector3(4.8f, 0f, 12f),
            };

            for (var i = 0; i < flowerSpots.Length; i++)
            {
                var flowers = BankezEnvironmentKitFactory.CreateFlowerCluster($"Flowers_{i + 1}", yellow: i % 2 == 0);
                flowers.transform.SetParent(parent, false);
                var pos = flowerSpots[i];
                pos.y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z);
                flowers.transform.localPosition = pos;
                spawned.Add(flowers);
            }
        }
    }
}
