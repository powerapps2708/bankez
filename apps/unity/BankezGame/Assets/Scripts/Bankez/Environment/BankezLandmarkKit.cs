using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Bankez landmark placeholders — stone/teal/gold, readable silhouettes.
    /// EXTERNAL PRODUCTION 3D ASSET REQUIRED for final hero meshes.
    /// </summary>
    public static class BankezLandmarkKit
    {
        public static GameObject CreateCoreLandmark() => BankezEnvironmentKitFactory.CreateCoreLandmark();

        public static GameObject CreateStreakFlame()
        {
            var root = new GameObject("Landmark_StreakFlame_TEMP");
            var basePad = MakeCylinder(root.transform, "Base", new Vector3(2.2f, 0.12f, 2.2f), new Vector3(0f, 0.06f, 0f), BankezEnvironmentPalette.StoneMat);
            var bowl = MakeCylinder(root.transform, "Bowl", new Vector3(1f, 0.35f, 1f), new Vector3(0f, 0.28f, 0f), BankezEnvironmentPalette.StoneMat);
            var flame = MakeCylinder(root.transform, "Flame", new Vector3(0.4f, 0.9f, 0.4f), new Vector3(0f, 0.85f, 0f), BankezEnvironmentPalette.GoldEmissiveMat);
            var ring = MakeCylinder(root.transform, "StreakRing", new Vector3(2.4f, 0.05f, 2.4f), new Vector3(0f, 0.12f, 0f), BankezEnvironmentPalette.TealEmissiveMat);
            StripColliders(root);
            return root;
        }

        public static GameObject CreateQuantObelisk()
        {
            var root = new GameObject("Landmark_QuantObelisk_TEMP");
            var basePad = MakeCylinder(root.transform, "Base", new Vector3(2f, 0.15f, 2f), new Vector3(0f, 0.08f, 0f), BankezEnvironmentPalette.StoneMat);
            var shaft = MakeCube(root.transform, "Shaft", new Vector3(0.55f, 2.8f, 0.55f), new Vector3(0f, 1.5f, 0f), BankezEnvironmentPalette.StoneMat);
            var cap = MakeCube(root.transform, "Cap", new Vector3(0.75f, 0.2f, 0.75f), new Vector3(0f, 3.05f, 0f), BankezEnvironmentPalette.TealEmissiveMat);
            var band = MakeCube(root.transform, "GoldBand", new Vector3(0.62f, 0.12f, 0.62f), new Vector3(0f, 2.1f, 0f), BankezEnvironmentPalette.GoldMat);
            StripColliders(root);
            return root;
        }

        public static GameObject CreateFriendGate()
        {
            var root = new GameObject("Landmark_FriendGate_TEMP");
            var left = MakeCube(root.transform, "PillarL", new Vector3(0.5f, 2.8f, 0.5f), new Vector3(-1.8f, 1.4f, 0f), BankezEnvironmentPalette.StoneMat);
            var right = MakeCube(root.transform, "PillarR", new Vector3(0.5f, 2.8f, 0.5f), new Vector3(1.8f, 1.4f, 0f), BankezEnvironmentPalette.StoneMat);
            var arch = MakeCube(root.transform, "Arch", new Vector3(4.2f, 0.35f, 0.55f), new Vector3(0f, 2.6f, 0f), BankezEnvironmentPalette.StoneMat);
            var portal = MakeCube(root.transform, "Portal", new Vector3(2.8f, 2f, 0.1f), new Vector3(0f, 1.5f, 0f), BankezEnvironmentPalette.TealEmissiveMat);
            var sign = MakeCube(root.transform, "Sign", new Vector3(2f, 0.35f, 0.08f), new Vector3(0f, 2.95f, 0.32f), BankezEnvironmentPalette.GoldEmissiveMat);
            StripColliders(root);
            return root;
        }

        public static GameObject CreateCoinMonument()
        {
            var root = new GameObject("Landmark_CoinMonument_TEMP");
            var pedestal = MakeCylinder(root.transform, "Pedestal", new Vector3(1.8f, 0.28f, 1.8f), new Vector3(0f, 0.14f, 0f), BankezEnvironmentPalette.StoneMat);
            var coin = MakeCylinder(root.transform, "Coin", new Vector3(1.4f, 0.14f, 1.4f), new Vector3(0f, 0.95f, 0f), BankezEnvironmentPalette.GoldEmissiveMat);
            var ring = MakeCylinder(root.transform, "Ring", new Vector3(2.1f, 0.05f, 2.1f), new Vector3(0f, 0.28f, 0f), BankezEnvironmentPalette.TealEmissiveMat);
            StripColliders(root);
            return root;
        }

        private static GameObject MakeCube(Transform parent, string name, Vector3 scale, Vector3 pos, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localScale = scale;
            go.transform.localPosition = pos;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go;
        }

        private static GameObject MakeCylinder(Transform parent, string name, Vector3 scale, Vector3 pos, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localScale = scale;
            go.transform.localPosition = pos;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go;
        }

        private static void StripColliders(GameObject root)
        {
            foreach (var col in root.GetComponentsInChildren<Collider>())
            {
                Object.Destroy(col);
            }
        }
    }
}
