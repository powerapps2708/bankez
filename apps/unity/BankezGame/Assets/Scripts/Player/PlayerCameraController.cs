using UnityEngine;

namespace Bankez.Player
{
    /// <summary>Third-person follow + arena overview with orbit, zoom, and wide FOV.</summary>
    public sealed class PlayerCameraController : MonoBehaviour
    {
        public enum ViewMode
        {
            Follow = 0,
            ArenaOverview = 1,
        }

        [Header("Target")]
        [SerializeField] private Transform followTarget;
        [SerializeField] private Vector3 pivotOffset = new(0f, 1.28f, 0f);

        [Header("Follow — distance & height")]
        [SerializeField] private float defaultDistance = 19f;
        [SerializeField] private float minDistance = 6f;
        [SerializeField] private float maxDistance = 140f;
        [SerializeField] private float overviewMaxDistance = 260f;
        [SerializeField] private float minPitch = -68f;
        [SerializeField] private float maxPitch = 68f;
        [SerializeField] private float yaw = 40f;
        [SerializeField] private float pitch = 13f;

        [Header("Follow — smoothing & look-ahead")]
        [SerializeField] private float positionDamp = 6.5f;
        [SerializeField] private float rotationDamp = 8f;
        [SerializeField] private float pivotLag = 5.5f;
        [SerializeField] private float distanceLag = 7f;
        [SerializeField] private float lookSensitivity = 1f;
        [SerializeField] private float velocityLead = 0.2f;
        [SerializeField] private float runDistanceBoost = 2.2f;
        [SerializeField] private float modeBlendSpeed = 5f;

        [Header("Zoom")]
        [SerializeField] private float zoomSpeed = 4.5f;

        [Header("Collision")]
        [SerializeField] private float collisionRadius = 0.28f;
        [SerializeField] private LayerMask collisionMask = ~0;
        [SerializeField] private float collisionBuffer = 0.2f;
        [SerializeField] private bool disableCollisionInOverview = true;

        [Header("Lens — FOV")]
        [SerializeField] private float fieldOfView = 65f;
        [SerializeField] private float minFieldOfView = 42f;
        [SerializeField] private float maxFieldOfView = 82f;
        [SerializeField] private float fovAdjustSpeed = 48f;

        [Header("Arena overview")]
        [SerializeField] private ViewMode viewMode = ViewMode.Follow;
        [SerializeField] private Vector3 arenaCenter = Vector3.zero;
        [SerializeField] private float arenaSizeX = 70f;
        [SerializeField] private float arenaSizeZ = 70f;
        [SerializeField] private float overviewPitch = 58f;
        [SerializeField] private float overviewYaw = 42f;
        [SerializeField] private float overviewFov = 68f;
        [SerializeField] private float overviewPivotHeight = 12f;
        [SerializeField] private float overviewDistanceMultiplier = 1.05f;

        private PlayerInputAdapter targetInput;
        private PlayerMovementController targetMovement;
        private Camera cam;
        private float currentDistance;
        private float followDistance = 19f;
        private float followPitch = 13f;
        private float followFov = 65f;
        private Vector3 followPivotOffset = new(0f, 1.28f, 0f);
        private Vector3 currentPosition;
        private Vector3 laggedPivot;
        private Quaternion currentRotation;
        private bool initialized;
        private float overviewDistance;
        private float laggedDistance;

        public Transform YawReference => transform;
        public ViewMode CurrentViewMode => viewMode;
        public float FieldOfView => fieldOfView;
        public float CurrentDistance => currentDistance;

        public void ConfigureFraming(Vector3 pivot, float distance)
        {
            pivotOffset = pivot;
            followPivotOffset = pivot;
            defaultDistance = distance;
            followDistance = distance;
            currentDistance = distance;
        }

        public void ConfigureArenaBounds(float sizeX, float sizeZ, Vector3 center)
        {
            arenaSizeX = Mathf.Max(sizeX, 10f);
            arenaSizeZ = Mathf.Max(sizeZ, 10f);
            arenaCenter = center;
            overviewPivotHeight = ComputeOverviewPivotHeight();
            overviewDistance = ComputeOverviewDistance();
        }

        public void SetOverviewMode(bool enabled, bool snap = false)
        {
            if (enabled)
            {
                if (viewMode != ViewMode.ArenaOverview)
                {
                    followDistance = defaultDistance;
                    followPitch = pitch;
                    followFov = fieldOfView;
                    followPivotOffset = pivotOffset;
                }

                viewMode = ViewMode.ArenaOverview;
                overviewPivotHeight = ComputeOverviewPivotHeight();
                overviewDistance = ComputeOverviewDistance();
                defaultDistance = overviewDistance;
                pivotOffset = Vector3.zero;
            }
            else
            {
                viewMode = ViewMode.Follow;
                defaultDistance = followDistance;
                pivotOffset = followPivotOffset;
            }

            if (snap)
            {
                ApplyViewModeTargetsImmediate();
            }
        }

        public void ToggleOverviewMode()
        {
            var entering = viewMode != ViewMode.ArenaOverview;
            SetOverviewMode(entering, snap: true);
            if (entering)
            {
                SnapOverviewPivot();
            }
        }

        private void SnapOverviewPivot()
        {
            laggedPivot = GetOverviewPivot();
            laggedDistance = overviewDistance;
            currentDistance = overviewDistance;
        }

        private void Awake()
        {
            cam = GetComponent<Camera>();
            ApplyFieldOfView();
            currentDistance = defaultDistance;
            followDistance = defaultDistance;
            laggedDistance = defaultDistance;
            followPitch = pitch;
            followFov = fieldOfView;
            followPivotOffset = pivotOffset;
            overviewDistance = ComputeOverviewDistance();
        }

        private void LateUpdate()
        {
            if (followTarget == null) return;

            ApplyCameraInput();
            ApplyViewModeBlending();
            UpdateCameraTransform();
        }

        public void SetFollowTarget(Transform target, bool snap = true)
        {
            followTarget = target;
            targetInput = target != null ? target.GetComponent<PlayerInputAdapter>() : null;
            targetMovement = target != null ? target.GetComponent<PlayerMovementController>() : null;

            if (snap && target != null)
            {
                ApplyViewModeTargetsImmediate();
                currentPosition = ComputeDesiredPosition(defaultDistance, Vector3.zero);
                var pivot = GetPivot(Vector3.zero);
                currentRotation = Quaternion.LookRotation((pivot - currentPosition).normalized, Vector3.up);
                transform.SetPositionAndRotation(currentPosition, currentRotation);
                initialized = true;
            }
        }

        private void ApplyCameraInput()
        {
            if (targetInput == null) return;

            if (targetInput.CameraOverviewTogglePressed)
            {
                ToggleOverviewMode();
            }

            var look = targetInput.LookInput * lookSensitivity;
            yaw += look.x;
            pitch = Mathf.Clamp(pitch - look.y, minPitch, maxPitch);

            var scroll = targetInput.ZoomInput;
            if (Mathf.Abs(scroll) > 0.001f)
            {
                var zoomMax = viewMode == ViewMode.ArenaOverview ? overviewMaxDistance : maxDistance;
                defaultDistance = Mathf.Clamp(
                    defaultDistance - scroll * zoomSpeed,
                    minDistance,
                    zoomMax);

                if (viewMode == ViewMode.Follow)
                {
                    followDistance = defaultDistance;
                }
                else
                {
                    overviewDistance = defaultDistance;
                }
            }

            if (targetInput.CameraFovWiderHeld)
            {
                fieldOfView = Mathf.Min(maxFieldOfView, fieldOfView + fovAdjustSpeed * Time.deltaTime);
            }

            if (targetInput.CameraFovNarrowerHeld)
            {
                fieldOfView = Mathf.Max(minFieldOfView, fieldOfView - fovAdjustSpeed * Time.deltaTime);
            }

            ApplyFieldOfView();
        }

        private void ApplyViewModeBlending()
        {
            if (viewMode == ViewMode.ArenaOverview)
            {
                overviewDistance = defaultDistance;
                pitch = Mathf.Lerp(pitch, overviewPitch, 1f - Mathf.Exp(-modeBlendSpeed * Time.deltaTime));
                yaw = Mathf.LerpAngle(yaw, overviewYaw, 1f - Mathf.Exp(-modeBlendSpeed * Time.deltaTime));
                fieldOfView = Mathf.Lerp(fieldOfView, overviewFov, 1f - Mathf.Exp(-modeBlendSpeed * Time.deltaTime));
                return;
            }

            pitch = Mathf.Lerp(pitch, followPitch, 1f - Mathf.Exp(-modeBlendSpeed * Time.deltaTime));
            fieldOfView = Mathf.Lerp(fieldOfView, followFov, 1f - Mathf.Exp(-modeBlendSpeed * Time.deltaTime));
            pivotOffset = Vector3.Lerp(pivotOffset, followPivotOffset, 1f - Mathf.Exp(-modeBlendSpeed * Time.deltaTime));
        }

        private void ApplyViewModeTargetsImmediate()
        {
            if (viewMode == ViewMode.ArenaOverview)
            {
                overviewPivotHeight = ComputeOverviewPivotHeight();
                overviewDistance = ComputeOverviewDistance();
                defaultDistance = overviewDistance;
                currentDistance = overviewDistance;
                laggedDistance = overviewDistance;
                pitch = overviewPitch;
                yaw = overviewYaw;
                fieldOfView = overviewFov;
                pivotOffset = Vector3.zero;
                SnapOverviewPivot();
            }
            else
            {
                defaultDistance = followDistance;
                currentDistance = followDistance;
                pitch = followPitch;
                fieldOfView = followFov;
                pivotOffset = followPivotOffset;
            }

            ApplyFieldOfView();
        }

        private float ComputeOverviewPivotHeight()
        {
            var extent = Mathf.Max(arenaSizeX, arenaSizeZ);
            return Mathf.Clamp(extent * 0.1f, 10f, 32f);
        }

        private float ComputeOverviewDistance()
        {
            var extent = Mathf.Max(arenaSizeX, arenaSizeZ);
            var pitchRad = overviewPitch * Mathf.Deg2Rad;
            var halfFovRad = overviewFov * 0.5f * Mathf.Deg2Rad;
            var verticalFit = (extent * 0.62f) / Mathf.Max(Mathf.Tan(halfFovRad), 0.35f);
            var pitchFit = verticalFit / Mathf.Max(Mathf.Sin(pitchRad), 0.45f);
            var fitDistance = pitchFit * overviewDistanceMultiplier;
            return Mathf.Clamp(fitDistance, minDistance, overviewMaxDistance);
        }

        private Vector3 GetOverviewPivot()
        {
            return arenaCenter + new Vector3(0f, overviewPivotHeight, 0f);
        }

        private void ApplyFieldOfView()
        {
            if (cam != null)
            {
                cam.fieldOfView = fieldOfView;
            }
        }

        private void UpdateCameraTransform()
        {
            var lead = Vector3.zero;
            var speedBoost = 0f;
            if (viewMode == ViewMode.Follow && targetMovement != null)
            {
                lead = targetMovement.Velocity * velocityLead;
                lead.y = 0f;
                speedBoost = Mathf.Clamp01(targetMovement.HorizontalSpeed / 6.5f) * runDistanceBoost;
            }

            var targetDistance = defaultDistance + speedBoost;
            laggedDistance = Mathf.Lerp(
                laggedDistance,
                targetDistance,
                1f - Mathf.Exp(-distanceLag * Time.deltaTime));

            var desiredDistance = viewMode == ViewMode.ArenaOverview && disableCollisionInOverview
                ? defaultDistance
                : ResolveCollisionDistance(laggedDistance, lead);

            currentDistance = Mathf.Lerp(currentDistance, desiredDistance, 1f - Mathf.Exp(-positionDamp * Time.deltaTime));

            var targetPivot = viewMode == ViewMode.ArenaOverview
                ? GetOverviewPivot()
                : GetPivot(lead);

            if (!initialized)
            {
                laggedPivot = targetPivot;
            }
            else if (viewMode == ViewMode.ArenaOverview)
            {
                laggedPivot = targetPivot;
            }
            else
            {
                laggedPivot = Vector3.Lerp(
                    laggedPivot,
                    targetPivot,
                    1f - Mathf.Exp(-pivotLag * Time.deltaTime));
            }

            var desiredPos = ComputeDesiredPosition(currentDistance, lead, laggedPivot);
            var desiredRot = Quaternion.LookRotation((laggedPivot - desiredPos).normalized, Vector3.up);

            if (!initialized)
            {
                currentPosition = desiredPos;
                currentRotation = desiredRot;
                laggedDistance = targetDistance;
                initialized = true;
            }

            var t = 1f - Mathf.Exp(-positionDamp * Time.deltaTime);
            currentPosition = Vector3.Lerp(currentPosition, desiredPos, t);
            currentRotation = Quaternion.Slerp(currentRotation, desiredRot, 1f - Mathf.Exp(-rotationDamp * Time.deltaTime));

            transform.SetPositionAndRotation(currentPosition, currentRotation);
        }

        private Vector3 GetPivot(Vector3 lead)
        {
            if (viewMode == ViewMode.ArenaOverview)
            {
                return GetOverviewPivot();
            }

            return followTarget.position + pivotOffset + lead;
        }

        private float ResolveCollisionDistance(float distance, Vector3 lead)
        {
            var pivot = GetPivot(lead);
            var rotation = Quaternion.Euler(pitch, yaw, 0f);
            var desiredPos = pivot + rotation * new Vector3(0f, 0f, -distance);

            var dir = desiredPos - pivot;
            var mag = dir.magnitude;
            if (mag < 0.01f) return distance;

            dir /= mag;
            if (Physics.SphereCast(
                    pivot,
                    collisionRadius,
                    dir,
                    out var hit,
                    mag,
                    collisionMask,
                    QueryTriggerInteraction.Ignore))
            {
                if (hit.transform.IsChildOf(followTarget) || hit.transform == followTarget)
                {
                    return distance;
                }

                return Mathf.Clamp(hit.distance - collisionBuffer, minDistance, maxDistance);
            }

            return distance;
        }

        private Vector3 ComputeDesiredPosition(float distance, Vector3 lead, Vector3 pivot)
        {
            var rotation = Quaternion.Euler(pitch, yaw, 0f);
            return pivot + rotation * new Vector3(0f, 0f, -distance);
        }

        private Vector3 ComputeDesiredPosition(float distance, Vector3 lead)
        {
            return ComputeDesiredPosition(distance, lead, GetPivot(lead));
        }
    }
}
