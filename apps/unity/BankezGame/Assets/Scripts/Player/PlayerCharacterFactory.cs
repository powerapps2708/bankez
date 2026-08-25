using UnityEngine;

namespace Bankez.Player
{
    /// <summary>
    /// TEMP runtime assembly — used only when PlayerCharacter.prefab is not assigned.
    /// CODE IS READY — PRODUCTION CHARACTER ASSET IS REQUIRED.
    /// </summary>
    public static class PlayerCharacterFactory
    {
        public const string PlaceholderLabel = "TEMP_PLACEHOLDER_NOT_PRODUCTION";

        public static GameObject CreateTemporaryPlaceholder()
        {
            var root = new GameObject("Player");

            var actor = root.AddComponent<PlayerActor>();
            var controller = root.AddComponent<CharacterController>();
            controller.height = 1.78f;
            controller.radius = 0.28f;
            controller.center = new Vector3(0f, 0.89f, 0f);
            controller.slopeLimit = 45f;
            controller.stepOffset = 0.28f;
            controller.skinWidth = 0.04f;

            root.AddComponent<PlayerInputAdapter>();
            root.AddComponent<PlayerMovementController>();
            root.AddComponent<PlayerAnimationController>();
            root.AddComponent<PlayerModelDropIn>();
            root.AddComponent<PlayerCharacterBootstrap>();
            root.AddComponent<PlayerIdleVariation>();

            var visualRoot = new GameObject("VisualRoot").transform;
            visualRoot.SetParent(root.transform, false);

            var productionRoot = new GameObject("ProductionModel_DROP_IN_FBX_HERE");
            productionRoot.transform.SetParent(visualRoot, false);
            productionRoot.SetActive(false);

            var placeholder = new GameObject(PlaceholderLabel);
            placeholder.transform.SetParent(visualRoot, false);
            BuildStylizedPlaceholderSilhouette(placeholder.transform);

            var attachmentRoot = new GameObject("AttachmentRoot").transform;
            attachmentRoot.SetParent(visualRoot, false);

            var visuals = root.AddComponent<PlayerCharacterVisuals>();
            RegisterSlots(attachmentRoot, visuals);

            var animatorRoot = new GameObject("AnimatorRoot").transform;
            animatorRoot.SetParent(visualRoot, false);
            var animator = animatorRoot.gameObject.AddComponent<Animator>();
            animator.applyRootMotion = false;
            animatorRoot.gameObject.AddComponent<PlayerFootIK>();

            actor.CacheReferences();
            actor.ConfigureLocal("local", "Player", true);

            visuals.BindRuntimeRoots(visualRoot, productionRoot, placeholder, animator);

            return root;
        }

        private static void BuildStylizedPlaceholderSilhouette(Transform parent)
        {
            var skin = CreateMaterial(new Color(0.92f, 0.78f, 0.68f), "TEMP_Skin");
            var jacket = CreateMaterial(new Color(0.12f, 0.38f, 0.82f), "TEMP_Jacket");
            var pants = CreateMaterial(new Color(0.15f, 0.16f, 0.22f), "TEMP_Pants");
            var accent = CreateMaterial(new Color(0.98f, 0.55f, 0.12f), "TEMP_Accent");

            CreatePart(parent, PrimitiveType.Capsule, "Torso", new Vector3(0f, 1.05f, 0f), new Vector3(0.52f, 0.62f, 0.34f), jacket);
            CreatePart(parent, PrimitiveType.Sphere, "Head", new Vector3(0f, 1.58f, 0f), new Vector3(0.36f, 0.36f, 0.36f), skin);
            CreatePart(parent, PrimitiveType.Capsule, "HairVolume", new Vector3(0f, 1.68f, -0.02f), new Vector3(0.38f, 0.22f, 0.36f), accent);
            CreatePart(parent, PrimitiveType.Capsule, "LegL", new Vector3(-0.13f, 0.42f, 0f), new Vector3(0.17f, 0.44f, 0.17f), pants);
            CreatePart(parent, PrimitiveType.Capsule, "LegR", new Vector3(0.13f, 0.42f, 0f), new Vector3(0.17f, 0.44f, 0.17f), pants);
            CreatePart(parent, PrimitiveType.Capsule, "ArmL", new Vector3(-0.36f, 1.06f, 0f), new Vector3(0.11f, 0.34f, 0.11f), jacket);
            CreatePart(parent, PrimitiveType.Capsule, "ArmR", new Vector3(0.36f, 1.06f, 0f), new Vector3(0.11f, 0.34f, 0.11f), jacket);
        }

        private static void RegisterSlots(Transform attachmentRoot, PlayerCharacterVisuals visuals)
        {
            visuals.RegisterSlot(CharacterAttachmentSlot.Head, CreateSlot(attachmentRoot, "Slot_Head", new Vector3(0f, 1.58f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Hair, CreateSlot(attachmentRoot, "Slot_Hair", new Vector3(0f, 1.72f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Face, CreateSlot(attachmentRoot, "Slot_Face", new Vector3(0f, 1.58f, 0.08f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Body, CreateSlot(attachmentRoot, "Slot_Body", new Vector3(0f, 1.05f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Top, CreateSlot(attachmentRoot, "Slot_Top", new Vector3(0f, 1.12f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Bottom, CreateSlot(attachmentRoot, "Slot_Bottom", new Vector3(0f, 0.72f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Shoes, CreateSlot(attachmentRoot, "Slot_Shoes", new Vector3(0f, 0.06f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Back, CreateSlot(attachmentRoot, "Slot_Back", new Vector3(0f, 1.08f, -0.16f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Hands, CreateSlot(attachmentRoot, "Slot_Hands", new Vector3(0.36f, 0.95f, 0.1f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Accessory, CreateSlot(attachmentRoot, "Slot_Accessory", new Vector3(0.3f, 1.14f, 0.06f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.Armor, CreateSlot(attachmentRoot, "Slot_Armor", new Vector3(0f, 1.05f, 0f)));
            visuals.RegisterSlot(CharacterAttachmentSlot.SpecialEffect, CreateSlot(attachmentRoot, "Slot_SpecialEffect", new Vector3(0f, 1f, 0f)));
        }

        private static Transform CreateSlot(Transform parent, string name, Vector3 localPos)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            return go.transform;
        }

        private static GameObject CreatePart(
            Transform parent,
            PrimitiveType type,
            string name,
            Vector3 localPos,
            Vector3 localScale,
            Material mat)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            RemoveCollider(go);
            return go;
        }

        private static void RemoveCollider(GameObject go)
        {
            var col = go.GetComponent<Collider>();
            if (col == null) return;

#if UNITY_EDITOR
            if (!Application.isPlaying)
            {
                Object.DestroyImmediate(col);
                return;
            }
#endif
            Object.Destroy(col);
        }

        private static Material CreateMaterial(Color color, string matName)
        {
            var shader = Shader.Find("Standard") ?? Shader.Find("Diffuse");
            return new Material(shader) { color = color, name = matName };
        }

        [System.Obsolete("Use CreateTemporaryPlaceholder")]
        public static GameObject CreatePlaceholderCharacter() => CreateTemporaryPlaceholder();
    }
}
