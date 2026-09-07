using Bankez.Environment;
using Bankez.Player;
using UnityEngine;

namespace Bankez.Bridge
{
    /// <summary>
    /// Proximity interactions: enter buildings, open practice/arena from world zones.
    /// Economy stays server-side — Unity only emits bridge events.
    /// </summary>
    public sealed class BankezWorldInteractionController : MonoBehaviour
    {
        [SerializeField] private WorldSceneController worldScene;
        [SerializeField] private float buildingInteractRadius = 4f;
        [SerializeField] private float practiceZoneRadius = 8f;

        private Transform playerTransform;
        private Player.PlayerInputAdapter playerInput;

        private void Awake()
        {
            worldScene ??= GetComponent<WorldSceneController>();
        }

        private void Update()
        {
            ResolvePlayer();
            if (playerTransform == null || worldScene?.CurrentSnapshot == null) return;

            var interact = playerInput != null && playerInput.InteractPressed;
            if (interact || Input.GetKeyDown(KeyCode.E))
            {
                TryInteractBuilding();
                TryOpenPractice();
            }
        }

        private void ResolvePlayer()
        {
            if (playerTransform != null) return;
            var spawner = FindObjectOfType<PlayerSpawnController>();
            var player = spawner?.ActivePlayer;
            playerTransform = player?.transform;
            if (player != null)
            {
                playerInput = player.GetComponent<Player.PlayerInputAdapter>();
            }
        }

        private void TryInteractBuilding()
        {
            var nearest = worldScene.FindNearestInteriorPlacement(playerTransform.position, buildingInteractRadius);
            if (nearest == null) return;

            BankezBridge.Instance?.NotifyEnterBuilding(nearest.id);
            Debug.Log($"[Bankez] ENTER_BUILDING → {nearest.slug} ({nearest.id})");
        }

        private void TryOpenPractice()
        {
            if (!IsNearPracticeZone()) return;

            BankezBridge.Instance?.NotifyOpenPractice();
            Debug.Log("[Bankez] OPEN_PRACTICE — Answer questions to earn coins");
        }

        private bool IsNearPracticeZone()
        {
            var pos = playerTransform.position;
            var landmarkDist = Vector3.Distance(pos, BankezWorldLayout.CoreLandmark);
            var arenaDist = Vector3.Distance(pos, BankezWorldLayout.ArenaAnchor);
            return landmarkDist <= practiceZoneRadius || arenaDist <= practiceZoneRadius;
        }
    }
}
