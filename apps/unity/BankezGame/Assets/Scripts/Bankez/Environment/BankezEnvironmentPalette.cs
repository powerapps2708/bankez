using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Bankez color + material palette — URP/Built-in safe with procedural textures.</summary>
    public static class BankezEnvironmentPalette
    {
        public static readonly Color DarkBase = new(0.11f, 0.13f, 0.18f);
        public static readonly Color DarkBaseAlt = new(0.16f, 0.19f, 0.26f);
        public static readonly Color GoldAccent = new(0.92f, 0.72f, 0.28f);
        public static readonly Color GoldBright = new(1f, 0.84f, 0.38f);
        public static readonly Color TealProgress = new(0.18f, 0.78f, 0.72f);
        public static readonly Color TealGlow = new(0.22f, 0.92f, 0.86f);
        public static readonly Color Grass = new(0.28f, 0.58f, 0.32f);
        public static readonly Color GrassDark = new(0.18f, 0.42f, 0.22f);
        public static readonly Color GrassHorizon = new(0.14f, 0.32f, 0.20f);
        public static readonly Color Path = new(0.68f, 0.60f, 0.44f);
        public static readonly Color PathBorder = new(0.42f, 0.36f, 0.26f);
        public static readonly Color Sidewalk = new(0.72f, 0.70f, 0.66f);
        public static readonly Color Trunk = new(0.40f, 0.26f, 0.14f);
        public static readonly Color Foliage = new(0.18f, 0.62f, 0.30f);
        public static readonly Color FoliageDark = new(0.12f, 0.48f, 0.22f);
        public static readonly Color Rock = new(0.48f, 0.50f, 0.54f);
        public static readonly Color Stone = new(0.56f, 0.58f, 0.62f);
        public static readonly Color Wood = new(0.52f, 0.38f, 0.24f);
        public static readonly Color Metal = new(0.62f, 0.66f, 0.72f);
        public static readonly Color WindowGlass = new(0.42f, 0.58f, 0.78f);
        public static readonly Color HouseWall = new(0.78f, 0.80f, 0.86f);
        public static readonly Color HouseRoof = new(0.30f, 0.34f, 0.44f);
        public static readonly Color SocialPlaza = new(0.24f, 0.28f, 0.34f);
        public static readonly Color SkylineSilhouette = new(0.38f, 0.44f, 0.52f);
        public static readonly Color HorizonBackdrop = new(0.32f, 0.40f, 0.48f);
        public static readonly Color MountainBase = new(0.28f, 0.34f, 0.38f);
        public static readonly Color MountainMid = new(0.38f, 0.44f, 0.48f);
        public static readonly Color MountainPeak = new(0.48f, 0.52f, 0.56f);
        public static readonly Color MountainSnow = new(0.88f, 0.92f, 0.96f);
        public static readonly Color FlowerPink = new(0.92f, 0.42f, 0.58f);
        public static readonly Color FlowerYellow = new(0.95f, 0.82f, 0.28f);
        public static readonly Color LockedPlot = new(0.55f, 0.58f, 0.62f);

        private static Material _grassPlot;
        private static Material _grassTerrain;
        private static Material _grassDark;
        private static Material _grassHorizon;
        private static Material _path;
        private static Material _pathBorder;
        private static Material _sidewalk;
        private static Material _darkBase;
        private static Material _darkBaseAlt;
        private static Material _gold;
        private static Material _goldEmissive;
        private static Material _teal;
        private static Material _tealEmissive;
        private static Material _trunk;
        private static Material _foliage;
        private static Material _foliageDark;
        private static Material _rock;
        private static Material _stone;
        private static Material _wood;
        private static Material _metal;
        private static Material _window;
        private static Material _houseWall;
        private static Material _houseRoof;
        private static Material _lampPost;
        private static Material _lampGlow;
        private static Material _socialPlaza;
        private static Material _skyline;
        private static Material _horizonBackdrop;
        private static Material _mountainBase;
        private static Material _mountainMid;
        private static Material _mountainPeak;
        private static Material _mountainSnow;
        private static Material _lockedPlot;

        public static Material GrassMat => _grassPlot ??= CreateTextured(Grass, BankezProceduralTextures.Grass, 0.22f, 0.04f, "Bankez_Mat_GrassPlot");
        public static Material GrassTerrainMat => _grassTerrain ??= CreateTextured(Grass, BankezProceduralTextures.Grass, 0.20f, 0.04f, "Bankez_Mat_GrassTerrain");
        public static Material GrassDarkMat => _grassDark ??= CreateTextured(GrassDark, BankezProceduralTextures.Grass, 0.18f, 0.04f, "Bankez_Mat_GrassDark");
        public static Material GrassHorizonMat => _grassHorizon ??= CreateLit(GrassHorizon, 0.10f, "Bankez_Mat_GrassHorizon");
        public static Material PathMat => _path ??= CreateTextured(Path, BankezProceduralTextures.Path, 0.24f, 0.04f, "Bankez_Mat_Path");
        public static Material PathBorderMat => _pathBorder ??= CreateLit(PathBorder, 0.18f, "Bankez_Mat_PathBorder");
        public static Material SidewalkMat => _sidewalk ??= CreateTextured(Sidewalk, BankezProceduralTextures.Stone, 0.28f, 0.06f, "Bankez_Mat_Sidewalk");
        public static Material DarkBaseMat => _darkBase ??= CreateLit(DarkBase, 0.38f, "Bankez_Mat_DarkBase");
        public static Material DarkBaseAltMat => _darkBaseAlt ??= CreateLit(DarkBaseAlt, 0.34f, "Bankez_Mat_DarkBaseAlt");
        public static Material GoldMat => _gold ??= CreateLit(GoldAccent, 0.48f, "Bankez_Mat_Gold");
        public static Material GoldEmissiveMat => _goldEmissive ??= CreateEmissive(GoldBright, 1.4f, 0.42f, "Bankez_Mat_GoldGlow");
        public static Material TealMat => _teal ??= CreateLit(TealProgress, 0.40f, "Bankez_Mat_Teal");
        public static Material TealEmissiveMat => _tealEmissive ??= CreateEmissive(TealGlow, 1.2f, 0.38f, "Bankez_Mat_TealGlow");
        public static Material TrunkMat => _trunk ??= CreateLit(Trunk, 0.12f, "Bankez_Mat_Trunk");
        public static Material FoliageMat => _foliage ??= CreateLit(Foliage, 0.16f, "Bankez_Mat_Foliage");
        public static Material FoliageDarkMat => _foliageDark ??= CreateLit(FoliageDark, 0.12f, "Bankez_Mat_FoliageDark");
        public static Material RockMat => _rock ??= CreateTextured(Rock, BankezProceduralTextures.Stone, 0.22f, 0.05f, "Bankez_Mat_Rock");
        public static Material StoneMat => _stone ??= CreateTextured(Stone, BankezProceduralTextures.Stone, 0.30f, 0.06f, "Bankez_Mat_Stone");
        public static Material WoodMat => _wood ??= CreateLit(Wood, 0.14f, "Bankez_Mat_Wood");
        public static Material MetalMat => _metal ??= CreateLit(Metal, 0.58f, "Bankez_Mat_Metal");
        public static Material WindowMat => _window ??= CreateEmissive(WindowGlass, 0.30f, 0.65f, "Bankez_Mat_Window");
        public static Material HouseWallMat => _houseWall ??= CreateLit(HouseWall, 0.26f, "Bankez_Mat_HouseWall");
        public static Material HouseRoofMat => _houseRoof ??= CreateLit(HouseRoof, 0.20f, "Bankez_Mat_HouseRoof");
        public static Material LampPostMat => _lampPost ??= CreateLit(Metal, 0.52f, "Bankez_Mat_LampPost");
        public static Material LampGlowMat => _lampGlow ??= CreateEmissive(GoldBright, 0.75f, 0.50f, "Bankez_Mat_LampGlow");
        public static Material SocialPlazaMat => _socialPlaza ??= CreateTextured(SocialPlaza, BankezProceduralTextures.Stone, 0.32f, 0.08f, "Bankez_Mat_SocialPlaza");
        public static Material SkylineSilhouetteMat => _skyline ??= CreateLit(SkylineSilhouette, 0.06f, "Bankez_Mat_Skyline");
        public static Material HorizonBackdropMat => _horizonBackdrop ??= CreateLit(HorizonBackdrop, 0.05f, "Bankez_Mat_HorizonBackdrop");
        public static Material MountainBaseMat => _mountainBase ??= CreateLit(MountainBase, 0.08f, "Bankez_Mat_MountainBase");
        public static Material MountainMidMat => _mountainMid ??= CreateLit(MountainMid, 0.10f, "Bankez_Mat_MountainMid");
        public static Material MountainPeakMat => _mountainPeak ??= CreateLit(MountainPeak, 0.12f, "Bankez_Mat_MountainPeak");
        public static Material MountainSnowMat => _mountainSnow ??= CreateLit(MountainSnow, 0.18f, "Bankez_Mat_MountainSnow");
        public static Material LockedPlotMat => _lockedPlot ??= CreateLit(LockedPlot, 0.18f, "Bankez_Mat_LockedPlot");

        private static Material CreateLit(Color color, float glossiness, string name)
        {
            var shader = BankezShaderLibrary.GetLitShader();
            var mat = new Material(shader) { name = name, color = color };
            SetSurface(mat, glossiness, glossiness > 0.5f ? 0.3f : 0.05f);
            return mat;
        }

        private static Material CreateTextured(Color tint, Texture2D tex, float glossiness, float metallic, string name)
        {
            var mat = CreateLit(tint, glossiness, name);
            if (mat.HasProperty("_MainTex")) mat.SetTexture("_MainTex", tex);
            if (mat.HasProperty("_BaseMap")) mat.SetTexture("_BaseMap", tex);
            SetSurface(mat, glossiness, metallic);
            return mat;
        }

        private static Material CreateEmissive(Color color, float intensity, float glossiness, string name)
        {
            var mat = CreateLit(color, glossiness, name);
            mat.EnableKeyword("_EMISSION");
            if (mat.HasProperty("_EmissionColor")) mat.SetColor("_EmissionColor", color * intensity);
            return mat;
        }

        private static void SetSurface(Material mat, float glossiness, float metallic)
        {
            if (mat.HasProperty("_Glossiness")) mat.SetFloat("_Glossiness", glossiness);
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", glossiness);
            if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", metallic);
        }
    }
}
