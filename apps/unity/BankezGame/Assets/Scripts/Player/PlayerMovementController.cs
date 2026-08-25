using UnityEngine;

namespace Bankez.Player
{
    [RequireComponent(typeof(CharacterController))]
    [RequireComponent(typeof(PlayerActor))]
    public sealed class PlayerMovementController : MonoBehaviour
    {
        [SerializeField] private PlayerMovementSettings settings = new();
        [SerializeField] private PlayerInputAdapter input;
        [SerializeField] private Transform cameraYawReference;
        [SerializeField] private LayerMask groundMask = ~0;

        private CharacterController controller;
        private PlayerActor actor;
        private Vector3 velocity;
        private float currentHorizontalSpeed;
        private float speedSmoothVelocity;
        private float facingYaw;
        private float rotationVelocity;
        private bool wasGrounded = true;
        private Vector3 lastMoveDirection = Vector3.forward;

        public Vector3 Velocity => velocity;
        public float LocomotionSpeed => currentHorizontalSpeed;
        public float HorizontalSpeed => new Vector3(velocity.x, 0f, velocity.z).magnitude;
        public bool IsGrounded { get; private set; }
        public bool IsRunning { get; private set; }
        public float FacingYaw => facingYaw;

        private void Awake()
        {
            controller = GetComponent<CharacterController>();
            actor = GetComponent<PlayerActor>();
            if (input == null) input = GetComponent<PlayerInputAdapter>();
        }

        private void Update()
        {
            if (settings == null) return;
            if (actor != null && !actor.IsLocalPlayer) return;
            if (input == null) return;

            var dt = Time.deltaTime;
            IsGrounded = CheckGrounded();

            if (IsGrounded && velocity.y < 0f)
            {
                velocity.y = settings.groundedStickForce;
            }

            var moveInput = input.MoveInput;
            var inputMag = Mathf.Clamp01(moveInput.magnitude);
            var hasMove = inputMag > 0.01f;

            var targetSpeed = ResolveTargetSpeed(inputMag);
            IsRunning = hasMove && input.RunHeld;

            var smoothTime = hasMove ? settings.accelerationSmoothTime : settings.decelerationSmoothTime;
            var smoothRate = hasMove ? settings.acceleration : settings.deceleration;
            currentHorizontalSpeed = Mathf.SmoothDamp(
                currentHorizontalSpeed,
                targetSpeed,
                ref speedSmoothVelocity,
                smoothTime,
                smoothRate,
                dt);

            if (!hasMove && currentHorizontalSpeed < 0.05f)
            {
                currentHorizontalSpeed = 0f;
                speedSmoothVelocity = 0f;
            }

            var moveDir = Vector3.zero;
            if (hasMove)
            {
                moveDir = GetCameraRelativeDirection(moveInput.normalized);
                lastMoveDirection = moveDir;
                RotateTowardDirection(moveDir, dt);
            }
            else if (currentHorizontalSpeed < 0.01f)
            {
                lastMoveDirection = transform.forward;
            }

            var horizontalVelocity = hasMove || currentHorizontalSpeed > 0.01f
                ? lastMoveDirection * currentHorizontalSpeed
                : Vector3.zero;

            if (!IsGrounded)
            {
                horizontalVelocity *= settings.airControl;
            }

            velocity.x = horizontalVelocity.x;
            velocity.z = horizontalVelocity.z;

            if (IsGrounded && input.JumpPressed)
            {
                velocity.y = Mathf.Sqrt(settings.jumpHeight * -2f * settings.gravity);
            }

            velocity.y += settings.gravity * dt;
            controller.Move(velocity * dt);

            if (IsGrounded && !wasGrounded)
            {
                PlayerHapticsHook.OnLand(Mathf.Abs(velocity.y));
            }

            wasGrounded = IsGrounded;
        }

        private bool CheckGrounded()
        {
            if (controller.isGrounded) return true;

            var origin = transform.position + Vector3.up * (controller.radius + 0.05f);
            return Physics.SphereCast(
                origin,
                settings.groundCheckRadius,
                Vector3.down,
                out _,
                settings.groundCheckDistance + controller.radius,
                groundMask,
                QueryTriggerInteraction.Ignore);
        }

        private float ResolveTargetSpeed(float inputMag)
        {
            if (inputMag < 0.01f) return 0f;
            if (input.RunHeld) return settings.runSpeed * inputMag;
            return settings.walkSpeed * inputMag;
        }

        private Vector3 GetCameraRelativeDirection(Vector2 moveInput)
        {
            var yawRef = cameraYawReference != null ? cameraYawReference : Camera.main?.transform;
            if (yawRef == null)
            {
                return new Vector3(moveInput.x, 0f, moveInput.y).normalized;
            }

            var forward = yawRef.forward;
            forward.y = 0f;
            forward.Normalize();
            var right = yawRef.right;
            right.y = 0f;
            right.Normalize();
            return (forward * moveInput.y + right * moveInput.x).normalized;
        }

        private void RotateTowardDirection(Vector3 direction, float dt)
        {
            if (direction.sqrMagnitude < 0.0001f) return;
            var targetYaw = Mathf.Atan2(direction.x, direction.z) * Mathf.Rad2Deg;
            facingYaw = Mathf.SmoothDampAngle(facingYaw, targetYaw, ref rotationVelocity, settings.rotationSmoothTime);
            transform.rotation = Quaternion.Euler(0f, facingYaw, 0f);
        }

        public void SetCameraYawReference(Transform reference)
        {
            cameraYawReference = reference;
        }

        public void SnapFacing(float yawDegrees)
        {
            facingYaw = yawDegrees;
            rotationVelocity = 0f;
            transform.rotation = Quaternion.Euler(0f, facingYaw, 0f);
        }
    }
}
