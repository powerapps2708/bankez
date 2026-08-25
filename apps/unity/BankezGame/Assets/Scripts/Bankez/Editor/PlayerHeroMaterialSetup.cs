#if UNITY_EDITOR
using System.Collections.Generic;
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>Wires Mixamo textures to extracted materials and remaps BankezHero.fbx.</summary>
    public static class PlayerHeroMaterialSetup
    {
        private const string ModelPath = "Assets/Characters/Player/Models/BankezHero.fbx";
        private const string MaterialsDir = "Assets/Characters/Player/Materials/materials";
        private const string TexturesDir = "Assets/Characters/Player/Textures/textures";

        private static readonly Dictionary<string, string> MaterialTexturePrefix = new()
        {
            { "Bodymat", "Remy_Body" },
            { "Bottommat", "Remy_Bottom" },
            { "Topmat", "Remy_Top" },
            { "Shoesmat", "Remy_Shoes" },
            { "Hairmat", "Remy_Hair" },
            { "Eyelashmat", "Remy_Body" },
        };

        [MenuItem("Bankez/Wire Hero Materials & Textures")]
        public static void WireHeroMaterials()
        {
            if (AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath) == null)
            {
                EditorUtility.DisplayDialog("Bankez", "BankezHero.fbx not found in Models/ folder.", "OK");
                return;
            }

            var wired = 0;
            foreach (var entry in MaterialTexturePrefix)
            {
                if (WireMaterial(entry.Key, entry.Value))
                {
                    wired++;
                }
            }

            RemapModelMaterials();
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            EditorUtility.DisplayDialog(
                "Bankez",
                wired > 0
                    ? $"Wired {wired} material(s).\n\nNext:\n1. Bankez → Wire Production Model To Prefab\n2. Play MyWorld"
                    : "No materials wired. Check Materials/materials/ and Textures/textures/ folders.",
                "OK");
        }

        private static bool WireMaterial(string materialName, string texturePrefix)
        {
            var matPath = $"{MaterialsDir}/{materialName}.mat";
            var mat = AssetDatabase.LoadAssetAtPath<Material>(matPath);
            if (mat == null)
            {
                Debug.LogWarning($"[Bankez] Material not found: {matPath}");
                return false;
            }

            var shader = Shader.Find("Standard") ?? Shader.Find("Mobile/Diffuse");
            if (shader != null)
            {
                mat.shader = shader;
            }

            var diffuse = LoadTexture($"{texturePrefix}_Diffuse");
            var normal = LoadTexture($"{texturePrefix}_Normal");
            var gloss = LoadTexture($"{texturePrefix}_Gloss");
            var opacity = LoadTexture($"{texturePrefix}_Opacity");

            if (diffuse != null) mat.SetTexture("_MainTex", diffuse);
            if (normal != null) mat.SetTexture("_BumpMap", normal);
            if (gloss != null)
            {
                mat.SetTexture("_MetallicGlossMap", gloss);
                mat.SetFloat("_Metallic", 0f);
                mat.SetFloat("_Glossiness", 0.35f);
            }

            if (opacity != null && materialName == "Hairmat")
            {
                mat.SetTexture("_MainTex", diffuse ?? opacity);
                mat.SetFloat("_Mode", 1f); // Cutout
                mat.SetFloat("_Cutoff", 0.5f);
                mat.EnableKeyword("_ALPHATEST_ON");
                mat.renderQueue = 2450;
            }

            EditorUtility.SetDirty(mat);
            Debug.Log($"[Bankez] Wired {materialName} ← {texturePrefix}");
            return diffuse != null || normal != null;
        }

        private static Texture2D LoadTexture(string baseName)
        {
            var path = $"{TexturesDir}/{baseName}.png";
            return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
        }

        private static void RemapModelMaterials()
        {
            var importer = AssetImporter.GetAtPath(ModelPath) as ModelImporter;
            if (importer == null) return;

            importer.materialLocation = ModelImporterMaterialLocation.External;
            importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;

            foreach (var materialName in MaterialTexturePrefix.Keys)
            {
                var mat = AssetDatabase.LoadAssetAtPath<Material>($"{MaterialsDir}/{materialName}.mat");
                if (mat == null) continue;

                var id = new AssetImporter.SourceAssetIdentifier(typeof(Material), materialName);
                importer.AddRemap(id, mat);
            }

            importer.SaveAndReimport();
            Debug.Log("[Bankez] BankezHero.fbx material remap complete.");
        }
    }
}
#endif
