using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// PLACEHOLDER vegetation factory — cone-based pine trees (NOT sphere foliage).
    /// Structured for prefab swap: attach production mesh to same root naming.
    /// EXTERNAL PRODUCTION ASSET REQUIRED for final tree models.
    /// </summary>
    public static class BankezVegetationFactory
    {
        public enum TreeSize
        {
            Small,
            Medium,
            Hero,
        }

        public static GameObject CreateTree(string name, TreeSize size, int variant = 0)
        {
            var root = new GameObject(name + "_PLACEHOLDER");
            root.AddComponent<BankezVegetationMarker>().Kind = BankezVegetationMarker.VegetationKind.Tree;

            var (trunkH, trunkR, layers) = size switch
            {
                TreeSize.Hero => (2.8f, 0.55f, 4),
                TreeSize.Medium => (1.8f, 0.38f, 3),
                _ => (1.2f, 0.28f, 2),
            };

            var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            trunk.name = "Trunk";
            trunk.transform.SetParent(root.transform, false);
            trunk.transform.localPosition = new Vector3(0f, trunkH * 0.5f, 0f);
            trunk.transform.localScale = new Vector3(trunkR, trunkH * 0.5f, trunkR);
            ApplyMat(trunk, BankezEnvironmentPalette.TrunkMat);

            var rng = variant * 0.17f;
            for (var i = 0; i < layers; i++)
            {
                var layer = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                layer.name = $"FoliageLayer_{i}";
                layer.transform.SetParent(root.transform, false);
                var t = i / (float)layers;
                var layerH = Mathf.Lerp(trunkH * 1.1f, trunkH * 2.6f, t);
                var layerR = Mathf.Lerp(trunkR * 2.8f, trunkR * 1.2f, t) * (1f + rng);
                layer.transform.localPosition = new Vector3(0f, layerH, 0f);
                layer.transform.localScale = new Vector3(layerR, layerR * 0.55f, layerR);
                ApplyMat(layer, i % 2 == 0 ? BankezEnvironmentPalette.FoliageMat : BankezEnvironmentPalette.FoliageDarkMat);
            }

            StripColliders(root);
            return root;
        }

        public static GameObject CreateBush(string name, int variant = 0)
        {
            var root = new GameObject(name + "_PLACEHOLDER");
            root.AddComponent<BankezVegetationMarker>().Kind = BankezVegetationMarker.VegetationKind.Bush;

            for (var i = 0; i < 3; i++)
            {
                var blob = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                blob.transform.SetParent(root.transform, false);
                blob.transform.localPosition = new Vector3((i - 1) * 0.25f, 0.35f + variant * 0.05f, 0f);
                blob.transform.localScale = new Vector3(0.55f, 0.4f, 0.55f);
                ApplyMat(blob, BankezEnvironmentPalette.FoliageDarkMat);
            }

            StripColliders(root);
            return root;
        }

        public static GameObject CreateRock(string name, float scale = 1f)
        {
            var root = new GameObject(name + "_PLACEHOLDER");
            root.AddComponent<BankezVegetationMarker>().Kind = BankezVegetationMarker.VegetationKind.Rock;

            var rock = GameObject.CreatePrimitive(PrimitiveType.Cube);
            rock.transform.SetParent(root.transform, false);
            rock.transform.localPosition = new Vector3(0f, 0.25f * scale, 0f);
            rock.transform.localScale = new Vector3(0.8f, 0.5f, 0.7f) * scale;
            rock.transform.localRotation = Quaternion.Euler(5f, 17f, 3f);
            ApplyMat(rock, BankezEnvironmentPalette.RockMat);

            StripColliders(root);
            return root;
        }

        private static void ApplyMat(GameObject go, Material mat)
        {
            var r = go.GetComponent<Renderer>();
            if (r != null) r.sharedMaterial = mat;
        }

        private static void StripColliders(GameObject root)
        {
            foreach (var col in root.GetComponentsInChildren<Collider>())
            {
                Object.Destroy(col);
            }
        }
    }

    /// <summary>Tags placeholder vegetation for future LOD / prefab swap.</summary>
    public sealed class BankezVegetationMarker : MonoBehaviour
    {
        public enum VegetationKind { Tree, Bush, Rock, Flower }

        public VegetationKind Kind;
    }
}
