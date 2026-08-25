using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Spawns local player at PlayerSpawn — single spawn authority.</summary>
    public sealed class PlayerSpawnController : MonoBehaviour
    {
        [SerializeField] private GameObject playerPrefab;
        [SerializeField] private PlayerCameraController cameraController;
        [SerializeField] private EditorKeyboardInputSource editorInput;
        private GameObject activePlayer;

        public GameObject ActivePlayer => activePlayer;

        private void Awake()
        {
            if (cameraController == null && Camera.main != null)
            {
                cameraController = Camera.main.GetComponent<PlayerCameraController>();
            }

            EnsureInputRouter();
        }

        public void SpawnAt(Transform spawnPoint)
        {
            if (spawnPoint == null) return;

            Despawn();
            EnsureInputRouter();

            activePlayer = playerPrefab != null
                ? Instantiate(playerPrefab, spawnPoint.position, Quaternion.identity)
                : PlayerCharacterFactory.CreateTemporaryPlaceholder();

            activePlayer.name = "Player";
            var yaw = spawnPoint.rotation.eulerAngles.y;
            activePlayer.transform.SetPositionAndRotation(
                spawnPoint.position,
                Quaternion.Euler(0f, yaw, 0f));

            WirePlayerSystems(activePlayer, yaw);
        }

        public void Despawn()
        {
            if (activePlayer != null)
            {
                Destroy(activePlayer);
                activePlayer = null;
            }
        }

        private void EnsureInputRouter()
        {
            if (GameplayInputRouter.Instance != null) return;

            if (editorInput == null)
            {
                editorInput = FindObjectOfType<EditorKeyboardInputSource>();
            }

            if (editorInput == null)
            {
                var inputGo = new GameObject("GameplayInput");
                editorInput = inputGo.AddComponent<EditorKeyboardInputSource>();
            }

            var routerGo = new GameObject("GameplayInputRouter");
            var router = routerGo.AddComponent<GameplayInputRouter>();
            router.SetSource(editorInput);
        }

        private void WirePlayerSystems(GameObject player, float yaw)
        {
            var actor = player.GetComponent<PlayerActor>();
            var movement = player.GetComponent<PlayerMovementController>();
            var input = player.GetComponent<PlayerInputAdapter>();
            var animation = player.GetComponent<PlayerAnimationController>();

            if (editorInput == null)
            {
                editorInput = FindObjectOfType<EditorKeyboardInputSource>();
            }

            if (GameplayInputRouter.Instance != null)
            {
                GameplayInputRouter.Instance.SetSource(editorInput);
            }

            input?.SetInputSource(editorInput);

            if (cameraController == null && Camera.main != null)
            {
                cameraController = Camera.main.GetComponent<PlayerCameraController>();
                if (cameraController == null)
                {
                    cameraController = Camera.main.gameObject.AddComponent<PlayerCameraController>();
                }
            }

            if (cameraController != null)
            {
                cameraController.SetFollowTarget(player.transform, snap: true);
                movement?.SetCameraYawReference(cameraController.YawReference);
            }

            movement?.SnapFacing(yaw);

            var bootstrap = player.GetComponent<PlayerCharacterBootstrap>();
            if (bootstrap != null)
            {
                bootstrap.Initialize(cameraController);
            }
            else
            {
                animation?.BindAnimator(player.GetComponentInChildren<Animator>());
            }

            actor?.ConfigureLocal("local", "Player", true);
        }
    }
}
