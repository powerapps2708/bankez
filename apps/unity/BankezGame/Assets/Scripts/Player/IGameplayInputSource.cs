using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Abstracts input source — Editor keyboard, mobile touch, or RN bridge.</summary>
    public interface IGameplayInputSource
    {
        Vector2 MoveInput { get; }
        Vector2 LookInput { get; }
        float ZoomInput { get; }
        bool RunHeld { get; }
        bool CameraFovWiderHeld { get; }
        bool CameraFovNarrowerHeld { get; }
        bool CameraOverviewTogglePressed { get; }
        bool JumpPressed { get; }
        bool InteractPressed { get; }
        bool EmotePressed { get; }
    }
}
