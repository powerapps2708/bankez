using Bankez.Bridge;
using Bankez.Data;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Spawns player-owned placements from world data via GameDatabase assetKey → prefab pipeline.
    /// </summary>
    public static class BankezPlacementResolver
    {
        public static GameObject SpawnOwnedItem(PlacementSnapshot p, LandSnapshot land)
        {
            if (p == null || land == null) return null;

            var pos = WorldSceneController.GridToWorld(p.gridX, p.gridY, p.width, p.height, land);
            pos.y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z);

            if (TrySpawnFromDatabase(p, pos, land, out var fromDb))
                return fromDb;

            if (TrySpawnFromModelGlb(p, pos, out var fromKenney))
                return fromKenney;

            if (TrySpawnFromAssetKeyPrefab(p, pos, land, out var fromPrefab))
                return fromPrefab;

            return SpawnByFactoryFallback(p, pos, land);
        }

        private static bool TrySpawnFromDatabase(
            PlacementSnapshot p, Vector3 pos, LandSnapshot land, out GameObject go)
        {
            go = null;
            if (!BankezGameDatabase.Instance.TryResolvePlacement(p.slug, p.assetKey, out var def))
                return false;

            if (def.prefab != null)
            {
                go = Object.Instantiate(def.prefab);
                go.name = $"Owned_{p.slug}_{p.id}";
                PositionOwnedItem(go, pos, p);
                BankezMaterialFixer.FixHierarchy(go.transform);
                return true;
            }

            if (!string.IsNullOrEmpty(def.placeholderFactoryMethod))
            {
                go = SpawnFactory(def.placeholderFactoryMethod, p, pos, land);
                return go != null;
            }

            return false;
        }

        private static bool TrySpawnFromModelGlb(PlacementSnapshot p, Vector3 pos, out GameObject go)
        {
            go = null;
            if (string.IsNullOrEmpty(p.modelGlb)) return false;

            var prefab = BankezKenneyPrefabRegistry.TryLoadByModelGlb(p.modelGlb);
            if (prefab == null) return false;

            go = Object.Instantiate(prefab);
            go.name = $"Owned_{p.slug}_{p.id}";
            PositionOwnedItem(go, pos, p);
            BankezMaterialFixer.FixHierarchy(go.transform);
            return true;
        }

        private static bool TrySpawnFromAssetKeyPrefab(
            PlacementSnapshot p, Vector3 pos, LandSnapshot land, out GameObject go)
        {
            go = null;
            var prefab = BankezEnvironmentPrefabResolver.TryLoadByAssetKey(p.assetKey);
            if (prefab == null) return false;

            go = Object.Instantiate(prefab);
            go.name = $"Owned_{p.slug}_{p.id}";
            PositionOwnedItem(go, pos, p);
            BankezMaterialFixer.FixHierarchy(go.transform);
            return true;
        }

        private static GameObject SpawnByFactoryFallback(PlacementSnapshot p, Vector3 pos, LandSnapshot land)
        {
            if (BankezBuildableAssetMap.TryGet(p.assetKey, out var map) &&
                !string.IsNullOrEmpty(map.FactoryMethod))
            {
                var go = SpawnFactory(map.FactoryMethod, p, pos, land);
                if (go != null) return go;
            }

            return SpawnLegacySlugFallback(p, pos, land);
        }

        private static GameObject SpawnFactory(string method, PlacementSnapshot p, Vector3 pos, LandSnapshot land)
        {
            return method switch
            {
                "tree" => SpawnTree(p, pos),
                "bench" => SpawnBench(p, pos),
                "fountain" => SpawnFountain(p, pos, land),
                "painting" => SpawnPainting(p, pos),
                "pet" => SpawnPet(p, pos),
                "npc" => SpawnNpc(p, pos),
                "statue" => SpawnStatue(p, pos),
                "flowers" => SpawnFlowers(p, pos),
                _ => null,
            };
        }

        private static GameObject SpawnLegacySlugFallback(PlacementSnapshot p, Vector3 pos, LandSnapshot land)
        {
            if (p.slug.Contains("tree")) return SpawnTree(p, pos);
            if (p.slug.Contains("bench")) return SpawnBench(p, pos);
            if (p.slug.Contains("fountain")) return SpawnFountain(p, pos, land);
            if (p.slug.Contains("shop") || p.slug.Contains("tent") || p.slug.Contains("house"))
                return SpawnBuilding(p, pos, land);
            return SpawnBuilding(p, pos, land);
        }

        private static void PositionOwnedItem(GameObject go, Vector3 pos, PlacementSnapshot p)
        {
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, p.rotation, 0f);
        }

        private static GameObject SpawnTree(PlacementSnapshot p, Vector3 pos)
        {
            var tree = BankezVegetationFactory.CreateTree(
                $"Owned_Tree_{p.id}",
                BankezVegetationFactory.TreeSize.Hero,
                p.id?.GetHashCode() ?? 0);
            tree.transform.position = pos;
            return tree;
        }

        private static GameObject SpawnFlowers(PlacementSnapshot p, Vector3 pos)
        {
            var flowers = BankezEnvironmentKitFactory.CreateFlowerCluster($"Owned_Flowers_{p.id}");
            flowers.transform.position = pos;
            return flowers;
        }

        private static GameObject SpawnBench(PlacementSnapshot p, Vector3 pos)
        {
            var bench = BankezEnvironmentKitFactory.CreateBench($"Owned_Bench_{p.id}");
            bench.transform.position = pos;
            return bench;
        }

        private static GameObject SpawnFountain(PlacementSnapshot p, Vector3 pos, LandSnapshot land)
        {
            var size = new Vector3(p.width * land.tileSize * 0.95f, 3.2f, p.height * land.tileSize * 0.95f);
            var fountain = BankezEnvironmentKitFactory.CreateModularBuilding(
                $"Owned_Fountain_{p.id}", size, BankezEnvironmentKitFactory.BuildingStyle.Pavilion);
            fountain.transform.position = pos;
            return fountain;
        }

        private static GameObject SpawnPainting(PlacementSnapshot p, Vector3 pos)
        {
            var sign = BankezEnvironmentKitFactory.CreateSign($"Owned_Painting_{p.id}", gold: true);
            sign.transform.position = pos;
            sign.transform.localRotation = Quaternion.Euler(0f, p.rotation, 0f);
            return sign;
        }

        private static GameObject SpawnPet(PlacementSnapshot p, Vector3 pos)
        {
            var pet = BankezEnvironmentKitFactory.CreatePetPlaceholder($"Owned_Pet_{p.id}");
            pet.transform.position = pos;
            return pet;
        }

        private static GameObject SpawnNpc(PlacementSnapshot p, Vector3 pos)
        {
            var npc = BankezEnvironmentKitFactory.CreateNpcPlaceholder($"Owned_Npc_{p.id}");
            npc.transform.position = pos;
            npc.transform.rotation = Quaternion.Euler(0f, p.rotation, 0f);
            return npc;
        }

        private static GameObject SpawnStatue(PlacementSnapshot p, Vector3 pos)
        {
            var statue = BankezEnvironmentKitFactory.CreateStatue($"Owned_Statue_{p.id}");
            statue.transform.position = pos;
            return statue;
        }

        private static GameObject SpawnBuilding(PlacementSnapshot p, Vector3 pos, LandSnapshot land)
        {
            var height = ResolveHeight(p);
            var size = new Vector3(p.width * land.tileSize * 0.98f, height, p.height * land.tileSize * 0.98f);
            var category = BankezBuildingCatalog.ResolveFromSlug(p.slug, p.width, p.height);
            var building = BankezBuildingCatalog.Create(category, $"Owned_{p.slug}_{p.id}", size);
            building.transform.position = pos;
            building.transform.rotation = Quaternion.Euler(0f, p.rotation, 0f);
            return building;
        }

        private static float ResolveHeight(PlacementSnapshot p)
        {
            if (p.slug.Contains("shop") || p.slug.Contains("tent")) return 6f;
            if (p.slug.Contains("house") || p.slug.Contains("home")) return 5.5f;
            if (p.width >= 3 || p.height >= 3) return 5f;
            return 4.2f;
        }
    }
}
