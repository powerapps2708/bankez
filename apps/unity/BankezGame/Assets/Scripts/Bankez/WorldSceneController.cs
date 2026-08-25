using System.Collections.Generic;
using Bankez.Environment;
using UnityEngine;

namespace Bankez.Bridge
{
    /// <summary>
    /// Loads land grid, composes Bankez personal plot, spawns data-driven buildings.
    /// </summary>
    public sealed class WorldSceneController : MonoBehaviour
    {
        [SerializeField] private Transform buildingsRoot;
        [SerializeField] private Transform playerSpawn;
        [SerializeField] private Material groundMaterial;
        [SerializeField] private Material buildingMaterial;
        [SerializeField] private Player.PlayerSpawnController playerSpawner;

        private readonly List<GameObject> spawnedBuildings = new();
        private readonly List<GameObject> boundaryWalls = new();
        private readonly BankezPersonalPlotComposer plotComposer = new();
        private WorldSnapshot current;

        public WorldSnapshot CurrentSnapshot => current;
        public LandSnapshot CurrentLand => current?.land;
        public bool IsBuildModeActive =>
            current != null && current.buildMode && current.selectedBuilding != null;
        public SelectedBuildingSnapshot SelectedBuilding => current?.selectedBuilding;

        private void Awake()
        {
            EnsureGameplayComponents();
        }

        private void OnDestroy()
        {
            plotComposer.Clear();
        }

        public void LoadWorld(WorldSnapshot snapshot)
        {
            current = snapshot;
            RebuildScene();
        }

        public void PatchWorld(WorldSnapshot partial)
        {
            if (current == null)
            {
                LoadWorld(partial);
                return;
            }

            var tierChanged = false;
            if (partial.land != null)
            {
                tierChanged = partial.land.tier > 0 && partial.land.tier != current.land.tier;
                if (partial.land.tier > 0) current.land.tier = partial.land.tier;
                if (partial.land.gridWidth > 0) current.land.gridWidth = partial.land.gridWidth;
                if (partial.land.gridHeight > 0) current.land.gridHeight = partial.land.gridHeight;
            }

            if (partial.placements != null) current.placements = partial.placements;
            if (partial.coins >= 0) current.coins = partial.coins;
            if (partial.character != null) current.character = partial.character;
            if (partial.buildMode != current.buildMode) current.buildMode = partial.buildMode;
            if (partial.selectedBuilding != null) current.selectedBuilding = partial.selectedBuilding;

            if (tierChanged)
            {
                RebuildScene();
                return;
            }

            RebuildBuildings();
            ApplyCharacterCustomization();
        }

        public void SetBuildMode(bool enabled, SelectedBuildingSnapshot selected)
        {
            if (current == null) return;
            current.buildMode = enabled;
            current.selectedBuilding = selected;
        }

        private void RebuildScene()
        {
            if (current?.land == null) return;

            EnsureGround();
            RebuildBuildings();
            CenterSpawn();
            SpawnPlayerCharacter();
        }

        private void SpawnPlayerCharacter()
        {
            if (playerSpawn == null) return;

            if (playerSpawner == null)
            {
                playerSpawner = FindObjectOfType<Player.PlayerSpawnController>();
            }

            if (playerSpawner == null)
            {
                var spawnerGo = new GameObject("PlayerSpawnController");
                spawnerGo.transform.SetParent(transform, false);
                playerSpawner = spawnerGo.AddComponent<Player.PlayerSpawnController>();
            }

            playerSpawner.SpawnAt(playerSpawn);
            ApplyCharacterCustomization();
            ConfigureArenaCamera();
        }

        private void ApplyCharacterCustomization()
        {
            if (current?.character == null || playerSpawner?.ActivePlayer == null) return;
            BankezCharacterApply.ApplyToPlayer(playerSpawner.ActivePlayer, current.character);
        }

        private void ConfigureArenaCamera()
        {
            if (current?.land == null) return;

            var cam = Camera.main != null
                ? Camera.main.GetComponent<Player.PlayerCameraController>()
                : null;
            if (cam == null) return;

            var visualX = plotComposer.VisualSizeX > 0f
                ? plotComposer.VisualSizeX
                : BankezWorldLayout.ExpandSize(current.land.gridWidth * current.land.tileSize);
            var visualZ = plotComposer.VisualSizeZ > 0f
                ? plotComposer.VisualSizeZ
                : BankezWorldLayout.ExpandSize(current.land.gridHeight * current.land.tileSize);
            cam.ConfigureArenaBounds(visualX, visualZ, Vector3.zero);
        }

        private void FrameMainCameraFallback()
        {
            var cam = Camera.main;
            if (cam == null || current?.land == null) return;
            if (cam.GetComponent<Player.PlayerCameraController>() != null) return;

            var land = current.land;
            var extent = Mathf.Max(land.gridWidth, land.gridHeight) * land.tileSize;
            var target = new Vector3(0f, 1.2f, 0f);
            var offset = new Vector3(-extent * 0.55f, extent * 0.65f, -extent * 0.55f);

            cam.transform.position = target + offset;
            cam.transform.LookAt(target);
        }

        private void EnsureGround()
        {
            plotComposer.Clear();
            ClearBoundaryWalls();

            var land = current.land;
            var context = new BankezWorldBuildContext(current);
            var sizeX = land.gridWidth * land.tileSize;
            var sizeZ = land.gridHeight * land.tileSize;

            plotComposer.Build(transform, context);

            var visualX = plotComposer.VisualSizeX;
            var visualZ = plotComposer.VisualSizeZ;
            EnsureBoundaryWalls(visualX, visualZ);

            Debug.Log($"[Bankez] World built — tier {context.LandTier}, {context.Coins} coins, " +
                      $"{current.placements?.Length ?? 0} owned placements");
        }

        private void ClearBoundaryWalls()
        {
            foreach (var wall in boundaryWalls)
            {
                if (wall != null) Destroy(wall);
            }

            boundaryWalls.Clear();
        }

        private void EnsureBoundaryWalls(float sizeX, float sizeZ)
        {
            var wallHeight = 4f;
            var thickness = 0.6f;
            var halfX = sizeX * 0.5f;
            var halfZ = sizeZ * 0.5f;

            CreateBoundaryWall("Boundary_North", new Vector3(0f, wallHeight * 0.5f, halfZ), new Vector3(sizeX + thickness, wallHeight, thickness));
            CreateBoundaryWall("Boundary_South", new Vector3(0f, wallHeight * 0.5f, -halfZ), new Vector3(sizeX + thickness, wallHeight, thickness));
            CreateBoundaryWall("Boundary_East", new Vector3(halfX, wallHeight * 0.5f, 0f), new Vector3(thickness, wallHeight, sizeZ + thickness));
            CreateBoundaryWall("Boundary_West", new Vector3(-halfX, wallHeight * 0.5f, 0f), new Vector3(thickness, wallHeight, sizeZ + thickness));
        }

        private void CreateBoundaryWall(string name, Vector3 position, Vector3 scale)
        {
            var wall = GameObject.CreatePrimitive(PrimitiveType.Cube);
            wall.name = name;
            wall.transform.SetParent(transform, false);
            wall.transform.position = position;
            wall.transform.localScale = scale;

            var renderer = wall.GetComponent<Renderer>();
            if (renderer != null) renderer.enabled = false;

            boundaryWalls.Add(wall);
        }

        private void RebuildBuildings()
        {
            foreach (var go in spawnedBuildings)
            {
                if (go != null) Destroy(go);
            }
            spawnedBuildings.Clear();

            if (current?.placements == null || current.placements.Length == 0) return;

            var root = buildingsRoot != null ? buildingsRoot : transform;
            var land = current.land;

            foreach (var p in current.placements)
            {
                var item = BankezPlacementResolver.SpawnOwnedItem(p, land);
                if (item == null) continue;

                item.transform.SetParent(root, false);
                BankezMaterialFixer.FixHierarchy(item.transform);
                foreach (var col in item.GetComponentsInChildren<Collider>())
                {
                    Destroy(col);
                }

                spawnedBuildings.Add(item);
            }
        }

        private void CenterSpawn()
        {
            if (playerSpawn == null || current?.land == null) return;

            playerSpawn.position = plotComposer.PlayerSpawnPoint;
            playerSpawn.rotation = Quaternion.Euler(0f, plotComposer.PlayerSpawnYaw, 0f);
        }

        public static Vector3 GridToWorld(int gridX, int gridY, int width, int height, LandSnapshot land)
        {
            var tile = land.tileSize;
            var x = (gridX + width * 0.5f) * tile - (land.gridWidth * tile) * 0.5f;
            var z = (gridY + height * 0.5f) * tile - (land.gridHeight * tile) * 0.5f;
            return new Vector3(x, 0f, z);
        }

        public bool TryScreenToGrid(Ray ray, out int gridX, out int gridY)
        {
            gridX = 0;
            gridY = 0;
            if (current?.land == null) return false;

            if (!Physics.Raycast(ray, out var hit, 500f)) return false;

            var land = current.land;
            var tile = land.tileSize;
            var localX = hit.point.x + (land.gridWidth * tile) * 0.5f;
            var localZ = hit.point.z + (land.gridHeight * tile) * 0.5f;

            gridX = Mathf.FloorToInt(localX / tile);
            gridY = Mathf.FloorToInt(localZ / tile);

            return gridX >= 0 && gridY >= 0 && gridX < land.gridWidth && gridY < land.gridHeight;
        }

        public bool CanPlaceAt(int gridX, int gridY, int width, int height)
        {
            if (current?.land == null) return false;

            var land = current.land;
            if (gridX < 0 || gridY < 0 || gridX + width > land.gridWidth || gridY + height > land.gridHeight)
                return false;

            if (current.placements == null) return true;

            foreach (var p in current.placements)
            {
                if (RectanglesOverlap(gridX, gridY, width, height, p.gridX, p.gridY, p.width, p.height))
                    return false;
            }

            return true;
        }

        public PlacementSnapshot FindNearestInteriorPlacement(Vector3 worldPos, float maxDistance)
        {
            if (current?.placements == null || current.land == null) return null;

            PlacementSnapshot nearest = null;
            var bestDist = maxDistance;

            foreach (var p in current.placements)
            {
                if (!p.hasInterior) continue;

                var pos = GridToWorld(p.gridX, p.gridY, p.width, p.height, current.land);
                var dist = Vector3.Distance(worldPos, pos);
                if (dist < bestDist)
                {
                    bestDist = dist;
                    nearest = p;
                }
            }

            return nearest;
        }

        private static bool RectanglesOverlap(
            int ax, int ay, int aw, int ah,
            int bx, int by, int bw, int bh)
        {
            return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
        }

        private void EnsureGameplayComponents()
        {
            if (GetComponent<BankezBuildModeController>() == null)
                gameObject.AddComponent<BankezBuildModeController>();

            if (GetComponent<BankezWorldInteractionController>() == null)
                gameObject.AddComponent<BankezWorldInteractionController>();
        }
    }
}
