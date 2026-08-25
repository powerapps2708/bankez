using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Building prefab categories — swap TEMP runtime meshes with production prefabs later.
    /// EXTERNAL PRODUCTION 3D ASSET REQUIRED for final art.
    /// </summary>
    public enum BankezBuildingCategory
    {
        BuildingSmall = 0,
        BuildingMedium = 1,
        BuildingLarge = 2,
        PlayerHouse = 3,
        SocialBuilding = 4,
        ArenaBuilding = 5,
        Landmark = 6,
    }

    public static class BankezBuildingCatalog
    {
        public static GameObject Create(BankezBuildingCategory category, string instanceName, Vector3 size)
        {
            var prefab = BankezEnvironmentPrefabResolver.TryLoad(category);
            if (prefab != null)
            {
                var instance = Object.Instantiate(prefab);
                instance.name = instanceName;
                BankezMaterialFixer.FixHierarchy(instance.transform);
                return instance;
            }

            return category switch
            {
                BankezBuildingCategory.PlayerHouse => BankezEnvironmentKitFactory.CreateModularBuilding(
                    instanceName, size, BankezEnvironmentKitFactory.BuildingStyle.House),
                BankezBuildingCategory.SocialBuilding => BankezEnvironmentKitFactory.CreateModularBuilding(
                    instanceName, size, BankezEnvironmentKitFactory.BuildingStyle.Shop),
                BankezBuildingCategory.ArenaBuilding => BankezEnvironmentKitFactory.CreateArenaGateway(),
                BankezBuildingCategory.Landmark => BankezLandmarkKit.CreateCoreLandmark(),
                BankezBuildingCategory.BuildingLarge => BankezEnvironmentKitFactory.CreateModularBuilding(
                    instanceName, size, BankezEnvironmentKitFactory.BuildingStyle.Tower),
                BankezBuildingCategory.BuildingMedium => BankezEnvironmentKitFactory.CreateModularBuilding(
                    instanceName, size, BankezEnvironmentKitFactory.BuildingStyle.Shop),
                _ => BankezEnvironmentKitFactory.CreateModularBuilding(
                    instanceName, size, BankezEnvironmentKitFactory.BuildingStyle.Shop),
            };
        }

        public static BankezBuildingCategory ResolveFromSlug(string slug, int width, int height)
        {
            if (slug.Contains("tent") || slug.Contains("house") || slug.Contains("home"))
                return BankezBuildingCategory.PlayerHouse;
            if (slug.Contains("arena") || slug.Contains("gate"))
                return BankezBuildingCategory.ArenaBuilding;
            if (slug.Contains("shop") || slug.Contains("social"))
                return BankezBuildingCategory.SocialBuilding;
            if (width >= 3 || height >= 3)
                return BankezBuildingCategory.BuildingLarge;
            if (width >= 2 || height >= 2)
                return BankezBuildingCategory.BuildingMedium;
            return BankezBuildingCategory.BuildingSmall;
        }
    }
}
