using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Routes gameplay input from any IGameplayInputSource to movement/camera systems.</summary>
    public sealed class PlayerInputAdapter : MonoBehaviour
    {
        [SerializeField] private MonoBehaviour inputSourceBehaviour;

        private IGameplayInputSource inputSource;

        public Vector2 MoveInput => inputSource?.MoveInput ?? Vector2.zero;
        public Vector2 LookInput => inputSource?.LookInput ?? Vector2.zero;
        public float ZoomInput => inputSource?.ZoomInput ?? 0f;
        public bool RunHeld => inputSource != null && inputSource.RunHeld;
        public bool CameraFovWiderHeld => inputSource != null && inputSource.CameraFovWiderHeld;
        public bool CameraFovNarrowerHeld => inputSource != null && inputSource.CameraFovNarrowerHeld;
        public bool CameraOverviewTogglePressed => inputSource != null && inputSource.CameraOverviewTogglePressed;
        public bool JumpPressed => inputSource != null && inputSource.JumpPressed;
        public bool InteractPressed => inputSource != null && inputSource.InteractPressed;
        public bool EmotePressed => inputSource != null && inputSource.EmotePressed;

        private void Awake()
        {
            ResolveInputSource();
        }

        public void SetInputSource(IGameplayInputSource source)
        {
            inputSource = source;
        }

        private void ResolveInputSource()
        {
            if (GameplayInputRouter.Instance != null && GameplayInputRouter.Instance.ActiveSource != null)
            {
                inputSource = GameplayInputRouter.Instance.ActiveSource;
                return;
            }

            if (inputSourceBehaviour is IGameplayInputSource typed)
            {
                inputSource = typed;
                return;
            }

            var editor = FindObjectOfType<EditorKeyboardInputSource>();
            if (editor != null)
            {
                inputSource = editor;
                return;
            }

            var mobile = FindObjectOfType<MobileTouchInputSource>();
            if (mobile != null)
            {
                inputSource = mobile;
            }
        }
    }
}
