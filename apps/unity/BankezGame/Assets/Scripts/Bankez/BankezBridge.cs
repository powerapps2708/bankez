using System;
using UnityEngine;

namespace Bankez.Bridge
{
    /// <summary>
    /// Receives JSON bridge messages from React Native (Android Java/Kotlin calls SendMessage).
    /// Attach to a persistent GameObject in MyWorld.unity.
    /// </summary>
    public sealed class BankezBridge : MonoBehaviour
    {
        public static BankezBridge Instance { get; private set; }

        [SerializeField] private WorldSceneController worldScene;
        [SerializeField] private bool loadStarterWorldInEditor;

        public event Action<BridgeOutboundMessage> OutboundMessage;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            Instance = this;
            DontDestroyOnLoad(gameObject);

            if (worldScene == null)
            {
                worldScene = FindObjectOfType<WorldSceneController>();
            }
        }

        private void Start()
        {
            // RN waits for READY before sending LOAD_WORLD — emit immediately to avoid deadlock.
            Emit(new BridgeOutboundMessage { type = "READY" });
#if UNITY_EDITOR
            TryLoadEditorSample();
#endif
        }

#if UNITY_EDITOR
        private void TryLoadEditorSample()
        {
            var fileName = loadStarterWorldInEditor ? "sample-world-starter.json" : "sample-world.json";
            var path = System.IO.Path.Combine(Application.streamingAssetsPath, fileName);
            if (!System.IO.File.Exists(path)) return;

            var json = System.IO.File.ReadAllText(path);
            var envelope = JsonUtility.FromJson<LoadWorldEnvelope>(WrapLoadWorld(json));
            if (envelope?.payload != null)
            {
                worldScene?.LoadWorld(envelope.payload);
                Emit(new BridgeOutboundMessage { type = "READY" });
            }
        }

        private static string WrapLoadWorld(string snapshotJson)
        {
            return "{\"type\":\"LOAD_WORLD\",\"payload\":" + snapshotJson + "}";
        }
#endif

        /// <summary>Called from native Android: unityPlayer.UnitySendMessage("BankezBridge", "OnMessageFromReactNative", json)</summary>
        public void OnMessageFromReactNative(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return;

            try
            {
                var envelope = JsonUtility.FromJson<BridgeInboundEnvelope>(json);
                HandleInbound(envelope);
            }
            catch (Exception ex)
            {
                Debug.LogError("[BankezBridge] Failed to parse message: " + ex.Message);
                Emit(new BridgeOutboundMessage { type = "ERROR", message = ex.Message });
            }
        }

        private void HandleInbound(BridgeInboundEnvelope envelope)
        {
            if (envelope == null || string.IsNullOrEmpty(envelope.type)) return;

            switch (envelope.type)
            {
                case "LOAD_WORLD":
                    worldScene?.LoadWorld(envelope.payload);
                    Emit(new BridgeOutboundMessage { type = "READY" });
                    break;
                case "PATCH_WORLD":
                    worldScene?.PatchWorld(envelope.payload);
                    break;
                case "SET_BUILD_MODE":
                    worldScene?.SetBuildMode(envelope.buildModeEnabled, envelope.selectedBuilding);
                    break;
                case "SET_TOUCH_INPUT":
                    HandleTouchInput(envelope);
                    break;
                case "SET_ACTION_INPUT":
                    HandleActionInput(envelope);
                    break;
                case "PAUSE":
                    Time.timeScale = 0f;
                    break;
                case "RESUME":
                    Time.timeScale = 1f;
                    break;
            }
        }

        private void HandleTouchInput(BridgeInboundEnvelope envelope)
        {
            var touch = FindObjectOfType<Bankez.Player.MobileTouchInputSource>();
            if (touch == null) return;
            touch.SetMoveInput(new Vector2(envelope.moveStrafe, envelope.moveForward));
            touch.SetLookInput(new Vector2(envelope.lookDx, envelope.lookDy));
            touch.SetRunHeld(envelope.runHeld);
        }

        private void HandleActionInput(BridgeInboundEnvelope envelope)
        {
            var touch = FindObjectOfType<Bankez.Player.MobileTouchInputSource>();
            if (touch == null || string.IsNullOrEmpty(envelope.action)) return;

            switch (envelope.action)
            {
                case "jump":
                    touch.PressJump();
                    break;
                case "interact":
                    touch.PressInteract();
                    break;
                case "emote":
                case "sit":
                    touch.PressEmote();
                    break;
            }
        }

        public void Emit(BridgeOutboundMessage message)
        {
            OutboundMessage?.Invoke(message);
            SendToReactNative(message);
        }

        private void SendToReactNative(BridgeOutboundMessage message)
        {
            var json = JsonUtility.ToJson(message);
#if UNITY_ANDROID && !UNITY_EDITOR
            using (var unityPlayer = new AndroidJavaClass("com.bankez.unity.UnityBridge"))
            {
                unityPlayer.CallStatic("sendMessageToReactNative", json);
            }
#else
            Debug.Log("[BankezBridge] → RN: " + json);
#endif
        }

        public void NotifyExit() => Emit(new BridgeOutboundMessage { type = "EXIT" });

        public void NotifyPlaceRequest(int gridX, int gridY) =>
            Emit(new BridgeOutboundMessage
            {
                type = "REQUEST_PLACE",
                gridX = gridX,
                gridY = gridY,
            });

        public void NotifyEnterBuilding(string layoutId) =>
            Emit(new BridgeOutboundMessage
            {
                type = "ENTER_BUILDING",
                layoutId = layoutId,
            });

        public void NotifyOpenPractice() =>
            Emit(new BridgeOutboundMessage { type = "OPEN_PRACTICE" });
    }

    [Serializable]
    public sealed class BridgeInboundEnvelope
    {
        public string type;
        public WorldSnapshot payload;
        public bool buildModeEnabled;
        public SelectedBuildingSnapshot selectedBuilding;
        public float moveForward;
        public float moveStrafe;
        public float lookDx;
        public float lookDy;
        public bool runHeld;
        public string action;
    }

    [Serializable]
    public sealed class LoadWorldEnvelope
    {
        public string type;
        public WorldSnapshot payload;
    }

    [Serializable]
    public sealed class BridgeOutboundMessage
    {
        public string type;
        public string message;
        public int gridX;
        public int gridY;
        public string layoutId;
    }
}
