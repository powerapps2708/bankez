#if UNITY_EDITOR
using System.IO;
using Bankez.Environment;
using UnityEditor;
using UnityEngine;

namespace Bankez.Build
{
    /// <summary>
    /// Imports Kenney FBX from Assets/Environment/Models/Kenney → Resources/Bankez/Kenney/*.prefab
    /// CLI: Unity -executeMethod Bankez.Build.BankezKenneyPrefabImporter.ImportHeadless
    /// </summary>
    public static class BankezKenneyPrefabImporter
    {
        private const string ModelsRoot = "Assets/Environment/Models/Kenney";
        private const string PrefabRoot = "Assets/Resources/Bankez/Kenney";

        [MenuItem("Bankez/Phase 2/Import Kenney Prefabs")]
        public static void ImportFromMenu()
        {
            var count = ImportAll();
            EditorUtility.DisplayDialog(
                "Bankez Kenney Import",
                $"Created/updated {count} Kenney prefabs under Resources/Bankez/Kenney/.\n\n" +
                "Next: Bankez → Phase 2 → Sync Game Database",
                "OK");
        }

        public static void ImportHeadless()
        {
            var count = ImportAll();
            Debug.Log($"[Kenney] ImportHeadless complete — {count} prefabs");
            EditorApplication.Exit(0);
        }

        public static void ImportAllSilent()
        {
            ImportAll();
        }

        private static int ImportAll()
        {
            EnsureDirectory(PrefabRoot);
            var modelsDir = Path.Combine(Application.dataPath, "Environment/Models/Kenney");
            if (!Directory.Exists(modelsDir))
            {
                Debug.LogWarning("[Kenney] No models at " + modelsDir + " — run npm run import:kenney-unity first.");
                return 0;
            }

            var fbxFiles = Directory.GetFiles(modelsDir, "*.fbx", SearchOption.AllDirectories);
            var count = 0;

            foreach (var absolutePath in fbxFiles)
            {
                var relative = ToAssetPath(absolutePath);
                if (string.IsNullOrEmpty(relative)) continue;

                ConfigureModelImporter(relative);
                AssetDatabase.ImportAsset(relative, ImportAssetOptions.ForceUpdate);

                var slug = Path.GetFileNameWithoutExtension(relative);
                if (CreateKenneyPrefab(relative, slug))
                    count++;
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log($"[Kenney] {count} prefabs at {PrefabRoot}");
            return count;
        }

        private static bool CreateKenneyPrefab(string modelAssetPath, string slug)
        {
            var modelRoot = AssetDatabase.LoadAssetAtPath<GameObject>(modelAssetPath);
            if (modelRoot == null)
            {
                Debug.LogWarning("[Kenney] Failed to load " + modelAssetPath);
                return false;
            }

            var instance = Object.Instantiate(modelRoot);
            instance.name = "Kenney_" + slug;

            var bounds = ComputeRendererBounds(instance);
            if (bounds.size.sqrMagnitude > 0.01f)
            {
                var col = instance.GetComponent<BoxCollider>();
                if (col == null) col = instance.AddComponent<BoxCollider>();
                col.center = bounds.center;
                col.size = bounds.size;
            }

            BankezMaterialFixer.FixHierarchy(instance.transform);

            var prefabPath = $"{PrefabRoot}/{slug}.prefab";
            EnsureDirectory(PrefabRoot);
            PrefabUtility.SaveAsPrefabAsset(instance, prefabPath);
            Object.DestroyImmediate(instance);
            return true;
        }

        private static void ConfigureModelImporter(string assetPath)
        {
            var importer = AssetImporter.GetAtPath(assetPath) as ModelImporter;
            if (importer == null) return;

            importer.globalScale = 1f;
            importer.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
            importer.materialLocation = ModelImporterMaterialLocation.InPrefab;
            importer.animationType = ModelImporterAnimationType.None;
            importer.importAnimation = false;
            importer.meshCompression = ModelImporterMeshCompression.Medium;
            EditorUtility.SetDirty(importer);
        }

        private static Bounds ComputeRendererBounds(GameObject go)
        {
            var renderers = go.GetComponentsInChildren<Renderer>();
            if (renderers.Length == 0) return new Bounds(go.transform.position, Vector3.one);

            var bounds = renderers[0].bounds;
            for (var i = 1; i < renderers.Length; i++)
                bounds.Encapsulate(renderers[i].bounds);

            var localCenter = go.transform.InverseTransformPoint(bounds.center);
            var localSize = bounds.size;
            return new Bounds(localCenter, localSize);
        }

        private static string ToAssetPath(string absolutePath)
        {
            var dataPath = Application.dataPath.Replace('\\', '/');
            var normalized = absolutePath.Replace('\\', '/');
            if (!normalized.StartsWith(dataPath)) return null;
            return "Assets" + normalized.Substring(dataPath.Length);
        }

        private static void EnsureDirectory(string assetFolder)
        {
            var full = Path.Combine(Application.dataPath, assetFolder.Replace("Assets/", ""));
            if (!Directory.Exists(full)) Directory.CreateDirectory(full);

            if (!AssetDatabase.IsValidFolder(assetFolder))
            {
                var parts = assetFolder.Split('/');
                var current = parts[0];
                for (var i = 1; i < parts.Length; i++)
                {
                    var next = current + "/" + parts[i];
                    if (!AssetDatabase.IsValidFolder(next))
                        AssetDatabase.CreateFolder(current, parts[i]);
                    current = next;
                }
            }
        }
    }
}
#endif
