using System.Collections.Generic;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Composes shared world infrastructure only. Player-owned items spawn via BankezPlacementResolver.
    /// Uses scalable World hierarchy for production asset swap.
    /// </summary>
    public sealed class BankezPersonalPlotComposer
    {
        public const float PathWidth = 3f;
        public const float PathHeight = 0.05f;

        public Vector3 PlayerSpawnPoint { get; private set; } = BankezWorldLayout.PlayerSpawn;
        public float PlayerSpawnYaw { get; private set; }

        private readonly List<GameObject> spawned = new();
        private readonly BankezDistantWorldComposer distantComposer = new();
        private readonly BankezVegetationComposer vegetationComposer = new();
        private readonly BankezMountainComposer mountainComposer = new();
        private BankezWorldHierarchy.Nodes nodes;
        private float lastVisualSizeX;
        private float lastVisualSizeZ;
        private BankezWorldBuildContext lastContext;

        public float VisualSizeX => lastVisualSizeX;
        public float VisualSizeZ => lastVisualSizeZ;
        public BankezWorldBuildContext LastContext => lastContext;

        public void Build(Transform parent, BankezWorldBuildContext context)
        {
            Clear();
            lastContext = context;

            var ownedX = context.OwnedSizeX;
            var ownedZ = context.OwnedSizeZ;
            lastVisualSizeX = BankezWorldLayout.ExpandSize(ownedX);
            lastVisualSizeZ = BankezWorldLayout.ExpandSize(ownedZ);

            BankezMobileQualityManager.Apply(BankezMobileQualityManager.QualityTier.High);
            BankezWorldZoneRegistry.RegisterDefaults(lastVisualSizeX, lastVisualSizeZ);

            var root = new GameObject("Bankez_MyWorld");
            root.transform.SetParent(parent, false);
            spawned.Add(root);

            nodes = BankezWorldHierarchy.Create(root.transform);

            var playableRadius = Mathf.Max(lastVisualSizeX, lastVisualSizeZ) * 0.5f;

            distantComposer.Build(nodes.AmbientWorld, lastVisualSizeX, lastVisualSizeZ);
            mountainComposer.Build(nodes.Mountains, playableRadius);
            BuildTerrain(nodes.Terrain, lastVisualSizeX, lastVisualSizeZ);
            vegetationComposer.Build(nodes, lastVisualSizeX, lastVisualSizeZ);

            BuildMainStreet(nodes.RoadsAndPaths);
            BuildPersonalPlot(nodes.PlayerPlots);
            BuildHousePadZone(nodes.PlayerPlots);
            BuildCoreLandmark(nodes.Landmarks);
            BuildRewardPadZone(nodes.PlayerPlots);
            BuildArenaZone(nodes.Landmarks);
            BuildSocialPlaza(nodes.RoadsAndPaths);
            BuildPlotExpansionGrid(nodes.PlayerPlots, context);

            var spawn = BankezWorldLayout.PlayerSpawn;
            spawn.y = BankezTerrainMeshBuilder.SampleHeightAt(spawn.x, spawn.z) + 0.08f;
            PlayerSpawnPoint = spawn;
            PlayerSpawnYaw = 0f;

            BankezSceneLighting.Apply();
            BankezMaterialFixer.FixHierarchy(root.transform);
        }

        public void Clear()
        {
            distantComposer.Clear();
            vegetationComposer.Clear();
            mountainComposer.Clear();
            nodes = null;

            for (var i = spawned.Count - 1; i >= 0; i--)
            {
                if (spawned[i] != null) Object.Destroy(spawned[i]);
            }

            spawned.Clear();
        }

        private void BuildTerrain(Transform root, float visualSizeX, float visualSizeZ)
        {
            var segments = BankezMobileQualityManager.GetTerrainSegments(Mathf.Max(visualSizeX, visualSizeZ));
            var terrain = BankezTerrainMeshBuilder.CreateTerrain(
                "Terrain_Foundation",
                visualSizeX,
                visualSizeZ,
                segments,
                segments,
                BankezEnvironmentPalette.GrassTerrainMat);
            terrain.transform.SetParent(root, false);
        }

        private void BuildMainStreet(Transform root)
        {
            var street = new GameObject("Street_MainAxis");
            street.transform.SetParent(root, false);

            var length = BankezWorldLayout.SocialAreaCenterZ + 16f;
            PlacePath(street.transform, "Path_MainStreet", new Vector3(PathWidth, PathHeight, length),
                new Vector3(0f, 0.04f, (length * 0.5f) - 14f));
            PlaceSidewalk(street.transform, "Sidewalk_L", new Vector3(0.7f, PathHeight * 0.85f, length),
                new Vector3(-PathWidth * 0.5f - 0.85f, 0.035f, (length * 0.5f) - 14f));
            PlaceSidewalk(street.transform, "Sidewalk_R", new Vector3(0.7f, PathHeight * 0.85f, length),
                new Vector3(PathWidth * 0.5f + 0.85f, 0.035f, (length * 0.5f) - 14f));

            PlaceLampsAlongPath(street.transform, length);
            PlaceHedgesAlongPath(street.transform, length);
        }

        private static void PlaceLampsAlongPath(Transform parent, float length)
        {
            var lampZs = new[] { -8f, 4f, 18f, 32f, 46f };
            for (var i = 0; i < lampZs.Length; i++)
            {
                var side = i % 2 == 0 ? -1f : 1f;
                var lamp = BankezEnvironmentKitFactory.CreateLamp($"Prop_Lamp_{i + 1}");
                lamp.transform.SetParent(parent, false);
                lamp.transform.localPosition = new Vector3(side * (PathWidth + 1.2f), 0f, lampZs[i]);
            }
        }

        private static void PlaceHedgesAlongPath(Transform parent, float length)
        {
            var hedgeLength = 2.8f;
            var startZ = -12f;
            var endZ = length - 18f;
            var idx = 0;
            for (var z = startZ; z < endZ; z += 4.5f)
            {
                var hedgeL = BankezEnvironmentKitFactory.CreateHedgeSegment($"Prop_Hedge_L_{idx}", hedgeLength);
                hedgeL.transform.SetParent(parent, false);
                hedgeL.transform.localPosition = new Vector3(-PathWidth - 2.1f, 0f, z);

                var hedgeR = BankezEnvironmentKitFactory.CreateHedgeSegment($"Prop_Hedge_R_{idx}", hedgeLength);
                hedgeR.transform.SetParent(parent, false);
                hedgeR.transform.localPosition = new Vector3(PathWidth + 2.1f, 0f, z);
                idx++;
            }
        }

        private void BuildPersonalPlot(Transform root)
        {
            var plot = new GameObject("Zone_PersonalPlot");
            plot.transform.SetParent(root, false);

            var padSize = BankezWorldLayout.PlotRadius * 2f;
            var pad = BankezEnvironmentKitFactory.CreatePath(
                "Plot_Pad",
                new Vector3(padSize, 0.04f, padSize),
                BankezEnvironmentPalette.GrassMat);
            pad.transform.SetParent(plot.transform, false);
            pad.transform.localPosition = new Vector3(0f, 0.025f, 0f);
            Object.Destroy(pad.GetComponent<Collider>());

            var spots = new[]
            {
                new Vector3(-9f, 0f, 8f), new Vector3(9f, 0f, 8f),
                new Vector3(-9f, 0f, -8f), new Vector3(9f, 0f, -8f),
            };
            for (var i = 0; i < spots.Length; i++)
            {
                var slot = BankezEnvironmentKitFactory.CreateBuildSlotMarker($"Plot_BuildSlot_{i + 1}");
                slot.transform.SetParent(plot.transform, false);
                slot.transform.localPosition = spots[i];
            }
        }

        private static void BuildHousePadZone(Transform root)
        {
            var zone = new GameObject("Zone_HousePad");
            zone.transform.SetParent(root, false);
            zone.transform.localPosition = BankezWorldLayout.HouseAnchor;

            var pad = BankezEnvironmentKitFactory.CreatePath(
                "House_Pad",
                new Vector3(11f, 0.04f, 9f),
                BankezEnvironmentPalette.StoneMat);
            pad.transform.SetParent(zone.transform, false);
            pad.transform.localPosition = new Vector3(0f, 0.02f, 0f);
            Object.Destroy(pad.GetComponent<Collider>());

            var slot = BankezEnvironmentKitFactory.CreateBuildSlotMarker("House_BuildSlot");
            slot.transform.SetParent(zone.transform, false);
            slot.transform.localPosition = Vector3.zero;
        }

        private static void BuildCoreLandmark(Transform root)
        {
            var zone = new GameObject("Zone_CoreLandmark");
            zone.transform.SetParent(root, false);
            zone.transform.localPosition = BankezWorldLayout.CoreLandmark;

            var landmark = BankezBuildingCatalog.Create(
                BankezBuildingCategory.Landmark,
                "BANKez_CORE_LANDMARK",
                Vector3.one);
            landmark.transform.SetParent(zone.transform, false);
            BankezMaterialFixer.FixHierarchy(landmark.transform);
            StripColliders(landmark);
        }

        private static void BuildRewardPadZone(Transform root)
        {
            var zone = new GameObject("Zone_RewardPad");
            zone.transform.SetParent(root, false);
            zone.transform.localPosition = BankezWorldLayout.RewardAnchor;

            var platform = BankezEnvironmentKitFactory.CreateRewardPlatform();
            platform.transform.SetParent(zone.transform, false);
            platform.name = "RewardPlatform_Empty";
            StripColliders(platform);

            var slot = BankezEnvironmentKitFactory.CreateBuildSlotMarker("Reward_BuildSlot");
            slot.transform.SetParent(zone.transform, false);
            slot.transform.localPosition = new Vector3(0f, 0f, 1.5f);
        }

        private static void BuildArenaZone(Transform root)
        {
            var zone = new GameObject("Zone_ArenaEntrance");
            zone.transform.SetParent(root, false);
            zone.transform.localPosition = BankezWorldLayout.ArenaAnchor;

            var gateway = BankezBuildingCatalog.Create(
                BankezBuildingCategory.ArenaBuilding,
                "ArenaGateway_TEMP",
                Vector3.one);
            gateway.transform.SetParent(zone.transform, false);
            BankezMaterialFixer.FixHierarchy(gateway.transform);
            StripColliders(gateway);
        }

        private static void BuildSocialPlaza(Transform root)
        {
            var zone = new GameObject("Zone_SocialPlaza");
            zone.transform.SetParent(root, false);
            zone.transform.localPosition = BankezWorldLayout.SocialAnchor;

            var plaza = BankezEnvironmentKitFactory.CreatePath(
                "Social_Plaza",
                new Vector3(34f, 0.04f, 20f),
                BankezEnvironmentPalette.SocialPlazaMat);
            plaza.transform.SetParent(zone.transform, false);
            plaza.transform.localPosition = new Vector3(0f, 0.02f, 0f);
            Object.Destroy(plaza.GetComponent<Collider>());

            var gate = BankezLandmarkKit.CreateFriendGate();
            gate.transform.SetParent(zone.transform, false);
            gate.transform.localPosition = new Vector3(0f, 0f, -10f);

            var buildSlots = new[]
            {
                new Vector3(-8f, 0f, 4f), new Vector3(8f, 0f, 4f),
                new Vector3(-10f, 0f, 2f), new Vector3(10f, 0f, 2f),
            };
            for (var i = 0; i < buildSlots.Length; i++)
            {
                var slot = BankezEnvironmentKitFactory.CreateBuildSlotMarker($"Social_BuildSlot_{i + 1}");
                slot.transform.SetParent(zone.transform, false);
                slot.transform.localPosition = buildSlots[i];
            }
        }

        private static void BuildPlotExpansionGrid(Transform root, BankezWorldBuildContext context)
        {
            BankezPlotExpansionGrid.Build(root, context);
        }

        private static void PlacePath(Transform parent, string name, Vector3 size, Vector3 pos)
        {
            var path = BankezEnvironmentKitFactory.CreatePath(name, size, BankezEnvironmentPalette.PathMat);
            path.transform.SetParent(parent, false);
            path.transform.localPosition = pos;
            Object.Destroy(path.GetComponent<Collider>());
        }

        private static void PlaceSidewalk(Transform parent, string name, Vector3 size, Vector3 pos)
        {
            var sidewalk = BankezEnvironmentKitFactory.CreateSidewalk(name, size);
            sidewalk.transform.SetParent(parent, false);
            sidewalk.transform.localPosition = pos;
            Object.Destroy(sidewalk.GetComponent<Collider>());
        }

        private static void StripColliders(GameObject go)
        {
            foreach (var col in go.GetComponentsInChildren<Collider>())
            {
                Object.Destroy(col);
            }
        }
    }
}
