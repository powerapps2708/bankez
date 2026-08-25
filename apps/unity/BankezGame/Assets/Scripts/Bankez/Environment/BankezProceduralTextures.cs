using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Runtime procedural surface textures — mobile-friendly, no external files required.</summary>
    public static class BankezProceduralTextures
    {
        private static Texture2D _grass;
        private static Texture2D _path;
        private static Texture2D _stone;
        private static Texture2D _dirt;

        public static Texture2D Grass => _grass ??= CreateGrass(256);
        public static Texture2D Path => _path ??= CreatePath(256);
        public static Texture2D Stone => _stone ??= CreateStone(256);
        public static Texture2D Dirt => _dirt ??= CreateDirt(256);

        private static Texture2D CreateGrass(int size)
        {
            var tex = NewTex(size);
            var baseCol = BankezEnvironmentPalette.Grass;
            var dark = BankezEnvironmentPalette.GrassDark;
            var bright = Color.Lerp(baseCol, Color.white, 0.12f);
            for (var y = 0; y < size; y++)
            {
                for (var x = 0; x < size; x++)
                {
                    var u = x / (float)size;
                    var v = y / (float)size;
                    var macro = Mathf.PerlinNoise(u * 6f, v * 6f);
                    var detail = Mathf.PerlinNoise(u * 18f + 0.31f, v * 18f + 0.17f);
                    var blade = Mathf.PerlinNoise(u * 48f, v * 48f);
                    var n = macro * 0.45f + detail * 0.35f + blade * 0.2f;
                    var col = Color.Lerp(dark, baseCol, n);
                    if (blade > 0.72f) col = Color.Lerp(col, bright, (blade - 0.72f) * 2.5f);
                    tex.SetPixel(x, y, col);
                }
            }

            tex.Apply();
            return tex;
        }

        private static Texture2D CreatePath(int size)
        {
            var tex = NewTex(size);
            var baseCol = BankezEnvironmentPalette.Path;
            var border = BankezEnvironmentPalette.PathBorder;
            for (var y = 0; y < size; y++)
            {
                for (var x = 0; x < size; x++)
                {
                    var u = x / (float)size;
                    var v = y / (float)size;
                    var n = Mathf.PerlinNoise(u * 12f, v * 12f);
                    tex.SetPixel(x, y, Color.Lerp(border, baseCol, n));
                }
            }

            tex.Apply();
            return tex;
        }

        private static Texture2D CreateStone(int size)
        {
            var tex = NewTex(size);
            var baseCol = BankezEnvironmentPalette.Stone;
            var dark = BankezEnvironmentPalette.DarkBaseAlt;
            for (var y = 0; y < size; y++)
            {
                for (var x = 0; x < size; x++)
                {
                    var u = x / (float)size;
                    var v = y / (float)size;
                    var n = Mathf.PerlinNoise(u * 16f, v * 16f);
                    tex.SetPixel(x, y, Color.Lerp(dark, baseCol, n));
                }
            }

            tex.Apply();
            return tex;
        }

        private static Texture2D CreateDirt(int size)
        {
            var tex = NewTex(size);
            var baseCol = new Color(0.42f, 0.34f, 0.24f);
            var dark = new Color(0.32f, 0.26f, 0.18f);
            for (var y = 0; y < size; y++)
            {
                for (var x = 0; x < size; x++)
                {
                    var u = x / (float)size;
                    var v = y / (float)size;
                    var n = Mathf.PerlinNoise(u * 10f, v * 10f);
                    tex.SetPixel(x, y, Color.Lerp(dark, baseCol, n));
                }
            }

            tex.Apply();
            return tex;
        }

        private static Texture2D NewTex(int size)
        {
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, true)
            {
                wrapMode = TextureWrapMode.Repeat,
                filterMode = FilterMode.Bilinear,
                name = "Bankez_ProcTex"
            };
            return tex;
        }
    }
}
