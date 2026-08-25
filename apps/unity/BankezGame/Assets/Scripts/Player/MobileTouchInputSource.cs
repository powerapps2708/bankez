using UnityEngine;

namespace Bankez.Player
{
    /// <summary>
    /// Stub for mobile virtual joystick + camera drag.
    /// RN bridge will call SetMoveInput / SetLookInput in a later phase.
    /// </summary>
    public sealed class MobileTouchInputSource : MonoBehaviour, IGameplayInputSource
    {
        private Vector2 moveInput;
        private Vector2 lookInput;
        private float zoomInput;
        private bool runHeld;
        private bool jumpPressed;
        private bool interactPressed;
        private bool emotePressed;
        private bool fovWiderHeld;
        private bool fovNarrowerHeld;
        private bool overviewTogglePressed;

        public Vector2 MoveInput => moveInput;
        public Vector2 LookInput => lookInput;
        public float ZoomInput => zoomInput;
        public bool RunHeld => runHeld;
        public bool CameraFovWiderHeld => fovWiderHeld;
        public bool CameraFovNarrowerHeld => fovNarrowerHeld;
        public bool CameraOverviewTogglePressed => overviewTogglePressed;
        public bool JumpPressed => jumpPressed;
        public bool InteractPressed => interactPressed;
        public bool EmotePressed => emotePressed;

        public void SetMoveInput(Vector2 value) => moveInput = Vector2.ClampMagnitude(value, 1f);
        public void SetLookInput(Vector2 value) => lookInput = value;
        public void SetZoomInput(float value) => zoomInput = value;
        public void SetRunHeld(bool value) => runHeld = value;
        public void SetFovWiderHeld(bool value) => fovWiderHeld = value;
        public void SetFovNarrowerHeld(bool value) => fovNarrowerHeld = value;
        public void SetOverviewTogglePressed() => overviewTogglePressed = true;
        public void PressJump() => jumpPressed = true;
        public void PressInteract() => interactPressed = true;
        public void PressEmote() => emotePressed = true;

        private void LateUpdate()
        {
            jumpPressed = false;
            interactPressed = false;
            emotePressed = false;
            overviewTogglePressed = false;
            zoomInput = 0f;
        }
    }
}
