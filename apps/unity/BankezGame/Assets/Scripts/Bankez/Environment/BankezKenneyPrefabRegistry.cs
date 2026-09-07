using System.IO;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Runtime lookup for Kenney CC0 prefabs by API modelGlb path (e.g. buildings/building-type-a.glb).
    /// Prefabs live in Resources/Bankez/Kenney/{basename}.prefab
    /// </summary>
    public static class BankezKenneyPrefabRegistry
    {
        private const string ResourcesPrefix = "Bankez/Kenney/";

        public static string SlugFromModelGlb(string modelGlb)
        {
            if (string.IsNullOrWhiteSpace(modelGlb)) return null;
            var file = Path.GetFileName(modelGlb);
            return Path.GetFileNameWithoutExtension(file);
        }

        public static GameObject TryLoadByModelGlb(string modelGlb)
        {
            var slug = SlugFromModelGlb(modelGlb);
            return string.IsNullOrEmpty(slug) ? null : TryLoadBySlug(slug);
        }

        public static GameObject TryLoadBySlug(string slug)
        {
            if (string.IsNullOrEmpty(slug)) return null;
            return Resources.Load<GameObject>(ResourcesPrefix + slug);
        }
    }
}
