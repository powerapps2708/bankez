using Bankez.Environment;
using UnityEngine;

namespace Bankez.Bridge
{
    /// <summary>
    /// Build mode: tap grid → REQUEST_PLACE (RN validates coins + persists).
    /// Supports mouse (editor) and touch (Android).
    /// </summary>
    public sealed class BankezBuildModeController : MonoBehaviour
    {
        [SerializeField] private WorldSceneController worldScene;
        [SerializeField] private Color validGhostColor = new(0.2f, 0.85f, 0.55f, 0.45f);
        [SerializeField] private Color invalidGhostColor = new(0.9f, 0.2f, 0.2f, 0.45f);

        private GameObject ghost;
        private Material ghostMat;
        private int hoverGridX = -1;
        private int hoverGridY;

#if UNITY_EDITOR
        private bool editorBuildMode;
#endif

        private void Awake()
        {
            worldScene ??= GetComponent<WorldSceneController>();
        }

        private void Update()
        {
            if (worldScene == null || Camera.main == null) return;

            var active = worldScene.IsBuildModeActive;
#if UNITY_EDITOR
            if (Input.GetKeyDown(KeyCode.B))
            {
                editorBuildMode = !editorBuildMode;
                worldScene.SetBuildMode(editorBuildMode, editorBuildMode
                    ? new SelectedBuildingSnapshot
                    {
                        id = "editor-tent",
                        slug = "starter-tent",
                        assetKey = "bld-tent",
                        width = 2,
                        height = 2,
                        coinPrice = 0,
                    }
                    : null);
            }

            active = active || editorBuildMode;
#endif
            if (!active)
            {
                HideGhost();
                return;
            }

            if (!TryGetPointer(out var screenPos, out var pressed)) return;

            var ray = Camera.main.ScreenPointToRay(screenPos);
            if (worldScene.TryScreenToGrid(ray, out var gridX, out var gridY))
            {
                hoverGridX = gridX;
                hoverGridY = gridY;
                UpdateGhost(gridX, gridY);
            }

            if (pressed && hoverGridX >= 0)
            {
                BankezBridge.Instance?.NotifyPlaceRequest(hoverGridX, hoverGridY);
            }
        }

        private static bool TryGetPointer(out Vector2 screenPos, out bool pressed)
        {
            pressed = false;
            screenPos = default;

            if (Input.touchCount > 0)
            {
                var touch = Input.GetTouch(0);
                screenPos = touch.position;
                pressed = touch.phase == TouchPhase.Began;
                return true;
            }

            screenPos = Input.mousePosition;
            pressed = Input.GetMouseButtonDown(0);
            return Input.mousePosition.x >= 0f;
        }

        private void UpdateGhost(int gridX, int gridY)
        {
            var selected = worldScene.SelectedBuilding;
            if (selected == null) return;

            var land = worldScene.CurrentLand;
            if (land == null) return;

            EnsureGhost();
            var pos = WorldSceneController.GridToWorld(gridX, gridY, selected.width, selected.height, land);
            pos.y = BankezTerrainMeshBuilder.SampleHeightAt(pos.x, pos.z) + 0.04f;
            ghost.transform.position = pos;

            var tile = land.tileSize;
            ghost.transform.localScale = new Vector3(selected.width * tile * 0.96f, 0.15f, selected.height * tile * 0.96f);

            var valid = worldScene.CanPlaceAt(gridX, gridY, selected.width, selected.height);
            ghostMat.color = valid ? validGhostColor : invalidGhostColor;
            ghost.SetActive(true);
        }

        private void EnsureGhost()
        {
            if (ghost != null) return;

            ghost = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ghost.name = "BuildMode_Ghost";
            Object.Destroy(ghost.GetComponent<Collider>());

            ghostMat = new Material(BankezShaderLibrary.GetLitShader()) { color = validGhostColor };
            ghostMat.SetFloat("_Mode", 3);
            ghostMat.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            ghostMat.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            ghostMat.SetInt("_ZWrite", 0);
            ghostMat.DisableKeyword("_ALPHATEST_ON");
            ghostMat.EnableKeyword("_ALPHABLEND_ON");
            ghostMat.renderQueue = 3000;

            ghost.GetComponent<Renderer>().sharedMaterial = ghostMat;
            ghost.SetActive(false);
        }

        private void HideGhost()
        {
            if (ghost != null) ghost.SetActive(false);
            hoverGridX = -1;
        }

        private void OnDestroy()
        {
            if (ghost != null) Destroy(ghost);
            if (ghostMat != null) Destroy(ghostMat);
        }
    }
}
