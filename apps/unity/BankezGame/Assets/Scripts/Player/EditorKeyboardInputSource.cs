using UnityEngine;

namespace Bankez.Player
{
    /// <summary>WASD + mouse look for Unity Editor / desktop testing.</summary>
    public sealed class EditorKeyboardInputSource : MonoBehaviour, IGameplayInputSource
    {
        [SerializeField] private float mouseSensitivity = 2.4f;
        [SerializeField] private bool requireRightMouseForLook = true;

        public Vector2 MoveInput =>
            new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));

        public Vector2 LookInput
        {
            get
            {
                if (requireRightMouseForLook && !Input.GetMouseButton(1))
                {
                    return Vector2.zero;
                }

                return new Vector2(
                    Input.GetAxis("Mouse X") * mouseSensitivity,
                    Input.GetAxis("Mouse Y") * mouseSensitivity);
            }
        }

        public float ZoomInput => Input.GetAxis("Mouse ScrollWheel");

        public bool RunHeld => Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);

        public bool CameraFovWiderHeld => Input.GetKey(KeyCode.RightBracket);

        public bool CameraFovNarrowerHeld => Input.GetKey(KeyCode.LeftBracket);

        public bool CameraOverviewTogglePressed => Input.GetKeyDown(KeyCode.O);

        public bool JumpPressed => Input.GetButtonDown("Jump");
        public bool InteractPressed => Input.GetKeyDown(KeyCode.E);
        public bool EmotePressed => Input.GetKeyDown(KeyCode.G);
    }
}
