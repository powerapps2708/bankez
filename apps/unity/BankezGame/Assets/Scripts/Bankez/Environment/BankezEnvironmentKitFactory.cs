using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Builds labeled TEMP environment prefab hierarchies at runtime.
    /// EXTERNAL PRODUCTION ASSET REQUIRED — swap prefabs when art is ready.
    /// </summary>
    public static class BankezEnvironmentKitFactory
    {
        public const string ExternalAssetLabel = "EXTERNAL PRODUCTION ASSET REQUIRED";

        public enum BuildingStyle
        {
            House = 0,
            Shop = 1,
            Tower = 2,
            Pavilion = 3,
        }

        public static GameObject CreateGround(string name, Vector3 size, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Plane);
            go.name = name;
            go.transform.localScale = new Vector3(size.x / 10f, 1f, size.z / 10f);
            ApplyMat(go, mat);
            return go;
        }

        public static GameObject CreatePath(string name, Vector3 size, Material mat)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.localScale = size;
            go.transform.localPosition = new Vector3(0f, size.y * 0.5f, 0f);
            ApplyMat(go, mat);
            return go;
        }

        public static GameObject CreateSidewalk(string name, Vector3 size)
        {
            return CreatePath(name, size, BankezEnvironmentPalette.SidewalkMat);
        }

        public static GameObject CreateFlowerCluster(string name, bool yellow = false)
        {
            var root = new GameObject(name);
            var stem = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            stem.transform.SetParent(root.transform, false);
            stem.transform.localPosition = new Vector3(0f, 0.15f, 0f);
            stem.transform.localScale = new Vector3(0.04f, 0.15f, 0.04f);
            ApplyMat(stem, BankezEnvironmentPalette.FoliageDarkMat);

            var bloom = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            bloom.transform.SetParent(root.transform, false);
            bloom.transform.localPosition = new Vector3(0f, 0.32f, 0f);
            bloom.transform.localScale = Vector3.one * 0.18f;
            ApplyMat(bloom, yellow ? CreateFlowerMat(BankezEnvironmentPalette.FlowerYellow) : CreateFlowerMat(BankezEnvironmentPalette.FlowerPink));

            for (var i = 0; i < 2; i++)
            {
                var extra = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                extra.transform.SetParent(root.transform, false);
                extra.transform.localPosition = new Vector3((i - 0.5f) * 0.12f, 0.28f, 0.08f);
                extra.transform.localScale = Vector3.one * 0.12f;
                ApplyMat(extra, CreateFlowerMat(yellow ? BankezEnvironmentPalette.FlowerYellow : BankezEnvironmentPalette.FlowerPink));
            }

            StripColliders(root);
            return root;
        }

        private static Material CreateFlowerMat(Color c)
        {
            var mat = new Material(BankezShaderLibrary.GetLitShader()) { color = c, name = "Bankez_Mat_Flower" };
            if (mat.HasProperty("_Glossiness")) mat.SetFloat("_Glossiness", 0.35f);
            return mat;
        }

        public static GameObject CreateTree(string name, bool large = false)
        {
            var size = large ? BankezVegetationFactory.TreeSize.Hero : BankezVegetationFactory.TreeSize.Medium;
            return BankezVegetationFactory.CreateTree(name, size);
        }

        public static GameObject CreateHedgeSegment(string name, float length)
        {
            var root = new GameObject(name);
            var segments = Mathf.Max(2, Mathf.RoundToInt(length / 0.8f));
            for (var i = 0; i < segments; i++)
            {
                var blob = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                blob.transform.SetParent(root.transform, false);
                blob.transform.localPosition = new Vector3((i - segments * 0.5f) * 0.75f, 0.35f, 0f);
                blob.transform.localScale = new Vector3(0.65f, 0.5f, 0.65f);
                ApplyMat(blob, BankezEnvironmentPalette.FoliageDarkMat);
            }

            StripColliders(root);
            return root;
        }

        public static GameObject CreatePetPlaceholder(string name)
        {
            var root = new GameObject(name + " /* EXTERNAL PRODUCTION ASSET REQUIRED */");
            var body = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            body.transform.SetParent(root.transform, false);
            body.transform.localPosition = new Vector3(0f, 0.35f, 0f);
            body.transform.localScale = new Vector3(0.5f, 0.45f, 0.6f);
            ApplyMat(body, BankezEnvironmentPalette.StoneMat);

            var head = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            head.transform.SetParent(root.transform, false);
            head.transform.localPosition = new Vector3(0f, 0.65f, 0.15f);
            head.transform.localScale = new Vector3(0.32f, 0.32f, 0.32f);
            ApplyMat(head, BankezEnvironmentPalette.StoneMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateExpansionMarker(string name, int coinCost)
        {
            var root = new GameObject(name);
            var pad = GameObject.CreatePrimitive(PrimitiveType.Cube);
            pad.name = "LockedPad";
            pad.transform.SetParent(root.transform, false);
            pad.transform.localScale = new Vector3(4f, 0.06f, 4f);
            pad.transform.localPosition = new Vector3(0f, 0.03f, 0f);
            ApplyMat(pad, BankezEnvironmentPalette.LockedPlotMat);

            var post = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            post.name = "Marker";
            post.transform.SetParent(root.transform, false);
            post.transform.localPosition = new Vector3(0f, 0.6f, 0f);
            post.transform.localScale = new Vector3(0.08f, 0.6f, 0.08f);
            ApplyMat(post, BankezEnvironmentPalette.GoldMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateOwnedPlotTile(string name, float size)
        {
            var root = new GameObject(name);
            var pad = GameObject.CreatePrimitive(PrimitiveType.Cube);
            pad.name = "OwnedPad";
            pad.transform.SetParent(root.transform, false);
            pad.transform.localScale = new Vector3(size, 0.06f, size);
            pad.transform.localPosition = new Vector3(0f, 0.03f, 0f);
            ApplyMat(pad, BankezEnvironmentPalette.GrassMat);

            var border = GameObject.CreatePrimitive(PrimitiveType.Cube);
            border.name = "Border";
            border.transform.SetParent(root.transform, false);
            border.transform.localScale = new Vector3(size + 0.3f, 0.04f, size + 0.3f);
            border.transform.localPosition = new Vector3(0f, 0.01f, 0f);
            ApplyMat(border, BankezEnvironmentPalette.TealMat);
            Object.Destroy(border.GetComponent<Collider>());

            StripColliders(root);
            return root;
        }

        public static GameObject CreateLockedPlotTile(string name, float size, int coinCost)
        {
            var root = new GameObject(name);
            var pad = GameObject.CreatePrimitive(PrimitiveType.Cube);
            pad.name = "LockedPad";
            pad.transform.SetParent(root.transform, false);
            pad.transform.localScale = new Vector3(size, 0.06f, size);
            pad.transform.localPosition = new Vector3(0f, 0.03f, 0f);
            ApplyMat(pad, BankezEnvironmentPalette.LockedPlotMat);

            var lockPost = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            lockPost.name = "LockMarker";
            lockPost.transform.SetParent(root.transform, false);
            lockPost.transform.localPosition = new Vector3(0f, 0.8f, 0f);
            lockPost.transform.localScale = new Vector3(0.12f, 0.8f, 0.12f);
            ApplyMat(lockPost, BankezEnvironmentPalette.GoldMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateNpcPlaceholder(string name)
        {
            var root = new GameObject(name + " /* EXTERNAL PRODUCTION ASSET REQUIRED */");
            var body = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            body.transform.SetParent(root.transform, false);
            body.transform.localPosition = new Vector3(0f, 0.9f, 0f);
            body.transform.localScale = new Vector3(0.45f, 0.9f, 0.45f);
            ApplyMat(body, BankezEnvironmentPalette.HouseWallMat);

            var head = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            head.transform.SetParent(root.transform, false);
            head.transform.localPosition = new Vector3(0f, 1.75f, 0f);
            head.transform.localScale = new Vector3(0.35f, 0.35f, 0.35f);
            ApplyMat(head, BankezEnvironmentPalette.HouseWallMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateStatue(string name)
        {
            var root = new GameObject(name);
            var basePed = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            basePed.transform.SetParent(root.transform, false);
            basePed.transform.localScale = new Vector3(0.8f, 0.15f, 0.8f);
            basePed.transform.localPosition = new Vector3(0f, 0.08f, 0f);
            ApplyMat(basePed, BankezEnvironmentPalette.StoneMat);

            var figure = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            figure.transform.SetParent(root.transform, false);
            figure.transform.localScale = new Vector3(0.35f, 0.7f, 0.35f);
            figure.transform.localPosition = new Vector3(0f, 0.85f, 0f);
            ApplyMat(figure, BankezEnvironmentPalette.GoldMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateFurniture(string name, bool isTable = false)
        {
            var root = new GameObject(name);
            if (isTable)
            {
                var top = GameObject.CreatePrimitive(PrimitiveType.Cube);
                top.transform.SetParent(root.transform, false);
                top.transform.localScale = new Vector3(1.2f, 0.08f, 0.8f);
                top.transform.localPosition = new Vector3(0f, 0.75f, 0f);
                ApplyMat(top, BankezEnvironmentPalette.WoodMat);

                for (var i = 0; i < 4; i++)
                {
                    var leg = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                    leg.transform.SetParent(root.transform, false);
                    leg.transform.localScale = new Vector3(0.06f, 0.75f, 0.06f);
                    var x = (i % 2 == 0 ? -0.5f : 0.5f);
                    var z = (i < 2 ? -0.3f : 0.3f);
                    leg.transform.localPosition = new Vector3(x, 0.375f, z);
                    ApplyMat(leg, BankezEnvironmentPalette.WoodMat);
                }
            }
            else
            {
                var seat = GameObject.CreatePrimitive(PrimitiveType.Cube);
                seat.transform.SetParent(root.transform, false);
                seat.transform.localScale = new Vector3(0.55f, 0.08f, 0.55f);
                seat.transform.localPosition = new Vector3(0f, 0.45f, 0f);
                ApplyMat(seat, BankezEnvironmentPalette.WoodMat);

                var back = GameObject.CreatePrimitive(PrimitiveType.Cube);
                back.transform.SetParent(root.transform, false);
                back.transform.localScale = new Vector3(0.55f, 0.55f, 0.06f);
                back.transform.localPosition = new Vector3(0f, 0.72f, -0.24f);
                ApplyMat(back, BankezEnvironmentPalette.WoodMat);
            }

            StripColliders(root);
            return root;
        }

        public static GameObject CreateDistantTree(string name)
        {
            var root = new GameObject(name);
            var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            trunk.transform.SetParent(root.transform, false);
            trunk.transform.localPosition = new Vector3(0f, 1.5f, 0f);
            trunk.transform.localScale = new Vector3(0.5f, 1.5f, 0.5f);
            ApplyMat(trunk, BankezEnvironmentPalette.FoliageDarkMat);

            var foliage = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            foliage.transform.SetParent(root.transform, false);
            foliage.transform.localPosition = new Vector3(0f, 3.2f, 0f);
            foliage.transform.localScale = new Vector3(2.6f, 2f, 2.6f);
            ApplyMat(foliage, BankezEnvironmentPalette.FoliageDarkMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateDistantHill(string name, Vector3 size)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.localScale = size;
            go.transform.localPosition = new Vector3(0f, size.y * 0.5f, 0f);
            ApplyMat(go, BankezEnvironmentPalette.GrassHorizonMat);
            Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        public static GameObject CreateDistantSilhouette(string name, Vector3 size)
        {
            var root = new GameObject(name);
            var body = GameObject.CreatePrimitive(PrimitiveType.Cube);
            body.name = "Silhouette";
            body.transform.SetParent(root.transform, false);
            body.transform.localScale = size;
            body.transform.localPosition = new Vector3(0f, size.y * 0.5f, 0f);
            ApplyMat(body, BankezEnvironmentPalette.SkylineSilhouetteMat);

            if (size.y > 10f)
            {
                var spire = GameObject.CreatePrimitive(PrimitiveType.Cube);
                spire.name = "Spire";
                spire.transform.SetParent(root.transform, false);
                spire.transform.localScale = new Vector3(size.x * 0.25f, size.y * 0.35f, size.z * 0.25f);
                spire.transform.localPosition = new Vector3(0f, size.y + size.y * 0.15f, 0f);
                ApplyMat(spire, BankezEnvironmentPalette.SkylineSilhouetteMat);
                Object.Destroy(spire.GetComponent<Collider>());
            }

            Object.Destroy(body.GetComponent<Collider>());
            return root;
        }

        public static GameObject CreateBush(string name)
        {
            var root = new GameObject(name);
            for (var i = 0; i < 3; i++)
            {
                var blob = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                blob.transform.SetParent(root.transform, false);
                blob.transform.localPosition = new Vector3((i - 1) * 0.35f, 0.35f, 0f);
                blob.transform.localScale = Vector3.one * 0.7f;
                ApplyMat(blob, BankezEnvironmentPalette.FoliageMat);
            }

            StripColliders(root);
            return root;
        }

        public static GameObject CreateRock(string name, float scale = 1f)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.localScale = new Vector3(1.2f, 0.7f, 1f) * scale;
            go.transform.localRotation = Quaternion.Euler(0f, Random.Range(0f, 45f), 0f);
            ApplyMat(go, BankezEnvironmentPalette.RockMat);
            Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        public static GameObject CreateLamp(string name)
        {
            var root = new GameObject(name);
            var post = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            post.name = "Post";
            post.transform.SetParent(root.transform, false);
            post.transform.localPosition = new Vector3(0f, 1.4f, 0f);
            post.transform.localScale = new Vector3(0.14f, 1.4f, 0.14f);
            ApplyMat(post, BankezEnvironmentPalette.LampPostMat);

            var head = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            head.name = "Glow";
            head.transform.SetParent(root.transform, false);
            head.transform.localPosition = new Vector3(0f, 2.85f, 0f);
            head.transform.localScale = Vector3.one * 0.38f;
            ApplyMat(head, BankezEnvironmentPalette.LampGlowMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateSign(string name, bool gold = false)
        {
            var root = new GameObject(name);
            var post = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            post.transform.SetParent(root.transform, false);
            post.transform.localPosition = new Vector3(0f, 1f, 0f);
            post.transform.localScale = new Vector3(0.1f, 1f, 0.1f);
            ApplyMat(post, BankezEnvironmentPalette.WoodMat);

            var board = GameObject.CreatePrimitive(PrimitiveType.Cube);
            board.transform.SetParent(root.transform, false);
            board.transform.localScale = new Vector3(1.4f, 0.9f, 0.08f);
            board.transform.localPosition = new Vector3(0f, 1.8f, 0f);
            ApplyMat(board, gold ? BankezEnvironmentPalette.GoldEmissiveMat : BankezEnvironmentPalette.TealMat);

            StripColliders(root);
            return root;
        }

        public static GameObject CreateBench(string name)
        {
            var root = new GameObject(name);
            var seat = GameObject.CreatePrimitive(PrimitiveType.Cube);
            seat.transform.SetParent(root.transform, false);
            seat.transform.localScale = new Vector3(1.6f, 0.12f, 0.5f);
            seat.transform.localPosition = new Vector3(0f, 0.45f, 0f);
            ApplyMat(seat, BankezEnvironmentPalette.WoodMat);

            for (var i = -1; i <= 1; i += 2)
            {
                var leg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                leg.transform.SetParent(root.transform, false);
                leg.transform.localScale = new Vector3(0.12f, 0.45f, 0.45f);
                leg.transform.localPosition = new Vector3(i * 0.65f, 0.22f, 0f);
                ApplyMat(leg, BankezEnvironmentPalette.WoodMat);
            }

            StripColliders(root);
            return root;
        }

        public static GameObject CreateFenceSegment(string name, Vector3 size)
        {
            var root = new GameObject(name);
            var rail = GameObject.CreatePrimitive(PrimitiveType.Cube);
            rail.name = "Rail";
            rail.transform.SetParent(root.transform, false);
            rail.transform.localScale = size;
            rail.transform.localPosition = new Vector3(0f, size.y * 0.5f, 0f);
            ApplyMat(rail, BankezEnvironmentPalette.WoodMat);

            var postL = GameObject.CreatePrimitive(PrimitiveType.Cube);
            postL.name = "PostL";
            postL.transform.SetParent(root.transform, false);
            postL.transform.localScale = new Vector3(0.15f, 0.9f, 0.15f);
            postL.transform.localPosition = new Vector3(-size.x * 0.5f, 0.45f, 0f);
            ApplyMat(postL, BankezEnvironmentPalette.DarkBaseMat);

            var postR = GameObject.CreatePrimitive(PrimitiveType.Cube);
            postR.name = "PostR";
            postR.transform.SetParent(root.transform, false);
            postR.transform.localScale = new Vector3(0.15f, 0.9f, 0.15f);
            postR.transform.localPosition = new Vector3(size.x * 0.5f, 0.45f, 0f);
            ApplyMat(postR, BankezEnvironmentPalette.DarkBaseMat);

            StripColliders(root);
            return root;
        }

        public static BuildingStyle ResolveBuildingStyle(string slug, int width, int height)
        {
            if (slug.Contains("tent") || slug.Contains("house") || slug.Contains("home")) return BuildingStyle.House;
            if (slug.Contains("shop") || slug.Contains("store")) return BuildingStyle.Shop;
            if (slug.Contains("fountain") || slug.Contains("pavilion")) return BuildingStyle.Pavilion;
            if (slug.Contains("tower") || width >= 3 || height >= 3) return BuildingStyle.Tower;
            return BuildingStyle.Shop;
        }

        public static GameObject CreateStyledBuilding(string name, Vector3 size, bool isHouse = false)
        {
            var style = isHouse ? BuildingStyle.House : BuildingStyle.Shop;
            return CreateModularBuilding(name, size, style);
        }

        public static GameObject CreateModularBuilding(string name, Vector3 size, BuildingStyle style)
        {
            var root = new GameObject(name);

            var foundation = GameObject.CreatePrimitive(PrimitiveType.Cube);
            foundation.name = "Foundation";
            foundation.transform.SetParent(root.transform, false);
            foundation.transform.localScale = new Vector3(size.x * 1.02f, 0.18f, size.z * 1.02f);
            foundation.transform.localPosition = new Vector3(0f, 0.09f, 0f);
            ApplyMat(foundation, BankezEnvironmentPalette.StoneMat);

            var body = GameObject.CreatePrimitive(PrimitiveType.Cube);
            body.name = "Body";
            body.transform.SetParent(root.transform, false);
            body.transform.localScale = new Vector3(size.x, size.y * 0.82f, size.z);
            body.transform.localPosition = new Vector3(0f, size.y * 0.41f + 0.18f, 0f);
            ApplyMat(body, style == BuildingStyle.House ? BankezEnvironmentPalette.HouseWallMat : BankezEnvironmentPalette.DarkBaseAltMat);

            AddWindows(root.transform, size, style);
            AddDoor(root.transform, size, style);

            if (style == BuildingStyle.House || style == BuildingStyle.Shop)
            {
                AddBalcony(root.transform, size);
            }

            AddRoof(root.transform, size, style);

            if (style == BuildingStyle.Tower)
            {
                var cap = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                cap.name = "TowerCap";
                cap.transform.SetParent(root.transform, false);
                cap.transform.localScale = new Vector3(size.x * 0.55f, size.y * 0.12f, size.z * 0.55f);
                cap.transform.localPosition = new Vector3(0f, size.y + size.y * 0.12f, 0f);
                ApplyMat(cap, BankezEnvironmentPalette.MetalMat);
                Object.Destroy(cap.GetComponent<Collider>());
            }

            Object.Destroy(foundation.GetComponent<Collider>());
            return root;
        }

        private static void AddWindows(Transform root, Vector3 size, BuildingStyle style)
        {
            var rows = style == BuildingStyle.Tower ? 3 : 2;
            var cols = style == BuildingStyle.Pavilion ? 2 : 3;
            var winW = size.x * 0.12f;
            var winH = size.y * 0.14f;

            for (var r = 0; r < rows; r++)
            {
                for (var c = 0; c < cols; c++)
                {
                    var win = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    win.name = $"Window_{r}_{c}";
                    win.transform.SetParent(root, false);
                    win.transform.localScale = new Vector3(winW, winH, 0.08f);
                    var x = (c - (cols - 1) * 0.5f) * (size.x * 0.22f);
                    var y = size.y * (0.35f + r * 0.22f);
                    win.transform.localPosition = new Vector3(x, y, size.z * 0.5f + 0.04f);
                    ApplyMat(win, BankezEnvironmentPalette.WindowMat);
                    Object.Destroy(win.GetComponent<Collider>());
                }
            }
        }

        private static void AddDoor(Transform root, Vector3 size, BuildingStyle style)
        {
            if (style == BuildingStyle.Pavilion) return;

            var door = GameObject.CreatePrimitive(PrimitiveType.Cube);
            door.name = "Door";
            door.transform.SetParent(root, false);
            door.transform.localScale = new Vector3(size.x * 0.18f, size.y * 0.28f, 0.1f);
            door.transform.localPosition = new Vector3(0f, size.y * 0.14f + 0.18f, size.z * 0.5f + 0.05f);
            ApplyMat(door, BankezEnvironmentPalette.WoodMat);
            Object.Destroy(door.GetComponent<Collider>());
        }

        private static void AddBalcony(Transform root, Vector3 size)
        {
            var balcony = GameObject.CreatePrimitive(PrimitiveType.Cube);
            balcony.name = "Balcony";
            balcony.transform.SetParent(root, false);
            balcony.transform.localScale = new Vector3(size.x * 0.55f, 0.08f, size.z * 0.22f);
            balcony.transform.localPosition = new Vector3(0f, size.y * 0.55f, size.z * 0.5f + size.z * 0.08f);
            ApplyMat(balcony, BankezEnvironmentPalette.MetalMat);
            Object.Destroy(balcony.GetComponent<Collider>());
        }

        private static void AddRoof(Transform root, Vector3 size, BuildingStyle style)
        {
            if (style == BuildingStyle.Pavilion)
            {
                var canopy = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                canopy.name = "Canopy";
                canopy.transform.SetParent(root, false);
                canopy.transform.localScale = new Vector3(size.x * 0.9f, 0.08f, size.z * 0.9f);
                canopy.transform.localPosition = new Vector3(0f, size.y * 0.75f, 0f);
                ApplyMat(canopy, BankezEnvironmentPalette.TealMat);
                Object.Destroy(canopy.GetComponent<Collider>());
                return;
            }

            var roof = GameObject.CreatePrimitive(PrimitiveType.Cube);
            roof.name = "Roof";
            roof.transform.SetParent(root, false);
            roof.transform.localScale = new Vector3(size.x * 0.94f, size.y * (style == BuildingStyle.Tower ? 0.12f : 0.18f), size.z * 0.94f);
            roof.transform.localPosition = new Vector3(0f, size.y + size.y * 0.06f, 0f);
            ApplyMat(roof, BankezEnvironmentPalette.HouseRoofMat);
            Object.Destroy(roof.GetComponent<Collider>());

            if (style == BuildingStyle.House)
            {
                var peakL = GameObject.CreatePrimitive(PrimitiveType.Cube);
                peakL.name = "RoofPeakL";
                peakL.transform.SetParent(root, false);
                peakL.transform.localScale = new Vector3(size.x * 0.48f, size.y * 0.14f, size.z * 0.5f);
                peakL.transform.localPosition = new Vector3(-size.x * 0.24f, size.y + size.y * 0.14f, 0f);
                peakL.transform.localRotation = Quaternion.Euler(0f, 0f, 18f);
                ApplyMat(peakL, BankezEnvironmentPalette.HouseRoofMat);
                Object.Destroy(peakL.GetComponent<Collider>());

                var peakR = GameObject.CreatePrimitive(PrimitiveType.Cube);
                peakR.name = "RoofPeakR";
                peakR.transform.SetParent(root, false);
                peakR.transform.localScale = new Vector3(size.x * 0.48f, size.y * 0.14f, size.z * 0.5f);
                peakR.transform.localPosition = new Vector3(size.x * 0.24f, size.y + size.y * 0.14f, 0f);
                peakR.transform.localRotation = Quaternion.Euler(0f, 0f, -18f);
                ApplyMat(peakR, BankezEnvironmentPalette.HouseRoofMat);
                Object.Destroy(peakR.GetComponent<Collider>());
            }
        }

        public static GameObject CreateRewardChest(string name)
        {
            var root = new GameObject(name);
            var baseBox = GameObject.CreatePrimitive(PrimitiveType.Cube);
            baseBox.name = "Base";
            baseBox.transform.SetParent(root.transform, false);
            baseBox.transform.localScale = new Vector3(1.2f, 0.7f, 0.9f);
            baseBox.transform.localPosition = new Vector3(0f, 0.35f, 0f);
            ApplyMat(baseBox, BankezEnvironmentPalette.WoodMat);

            var lid = GameObject.CreatePrimitive(PrimitiveType.Cube);
            lid.name = "Lid";
            lid.transform.SetParent(root.transform, false);
            lid.transform.localScale = new Vector3(1.25f, 0.25f, 0.95f);
            lid.transform.localPosition = new Vector3(0f, 0.82f, 0f);
            ApplyMat(lid, BankezEnvironmentPalette.GoldMat);

            var coin = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            coin.name = "CoinMotif";
            coin.transform.SetParent(root.transform, false);
            coin.transform.localPosition = new Vector3(0f, 1.05f, 0f);
            coin.transform.localScale = new Vector3(0.5f, 0.06f, 0.5f);
            ApplyMat(coin, BankezEnvironmentPalette.GoldEmissiveMat);
            Object.Destroy(coin.GetComponent<Collider>());
            Object.Destroy(lid.GetComponent<Collider>());

            return root;
        }

        public static GameObject CreateCoreLandmark()
        {
            var root = new GameObject("BANKez_CORE_LANDMARK");

            var outerPad = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            outerPad.name = "OuterPad";
            outerPad.transform.SetParent(root.transform, false);
            outerPad.transform.localScale = new Vector3(10f, 0.15f, 10f);
            outerPad.transform.localPosition = new Vector3(0f, 0.08f, 0f);
            ApplyMat(outerPad, BankezEnvironmentPalette.StoneMat);

            var platform = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            platform.name = "Platform";
            platform.transform.SetParent(root.transform, false);
            platform.transform.localScale = new Vector3(7f, 0.3f, 7f);
            platform.transform.localPosition = new Vector3(0f, 0.2f, 0f);
            ApplyMat(platform, BankezEnvironmentPalette.StoneMat);

            var ring = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            ring.name = "ProgressRing";
            ring.transform.SetParent(root.transform, false);
            ring.transform.localScale = new Vector3(6.2f, 0.1f, 6.2f);
            ring.transform.localPosition = new Vector3(0f, 0.38f, 0f);
            ApplyMat(ring, BankezEnvironmentPalette.TealEmissiveMat);
            Object.Destroy(ring.GetComponent<Collider>());

            var glowDisc = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            glowDisc.name = "GroundGlow";
            glowDisc.transform.SetParent(root.transform, false);
            glowDisc.transform.localScale = new Vector3(8.5f, 0.04f, 8.5f);
            glowDisc.transform.localPosition = new Vector3(0f, 0.06f, 0f);
            ApplyMat(glowDisc, BankezEnvironmentPalette.GoldEmissiveMat);
            Object.Destroy(glowDisc.GetComponent<Collider>());

            var pillar = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            pillar.name = "KnowledgePillar";
            pillar.transform.SetParent(root.transform, false);
            pillar.transform.localScale = new Vector3(0.65f, 3.2f, 0.65f);
            pillar.transform.localPosition = new Vector3(0f, 1.85f, 0f);
            ApplyMat(pillar, BankezEnvironmentPalette.StoneMat);
            Object.Destroy(pillar.GetComponent<Collider>());

            var coinTop = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            coinTop.name = "CoinCrown";
            coinTop.transform.SetParent(root.transform, false);
            coinTop.transform.localScale = new Vector3(2f, 0.14f, 2f);
            coinTop.transform.localPosition = new Vector3(0f, 3.55f, 0f);
            ApplyMat(coinTop, BankezEnvironmentPalette.GoldEmissiveMat);
            Object.Destroy(coinTop.GetComponent<Collider>());

            var beacon = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            beacon.name = "Beacon";
            beacon.transform.SetParent(root.transform, false);
            beacon.transform.localScale = new Vector3(0.2f, 1.2f, 0.2f);
            beacon.transform.localPosition = new Vector3(0f, 4.2f, 0f);
            ApplyMat(beacon, BankezEnvironmentPalette.TealEmissiveMat);
            Object.Destroy(beacon.GetComponent<Collider>());

            for (var i = 0; i < 4; i++)
            {
                var angle = i * 90f * Mathf.Deg2Rad;
                var tick = GameObject.CreatePrimitive(PrimitiveType.Cube);
                tick.name = $"ProgressTick_{i + 1}";
                tick.transform.SetParent(root.transform, false);
                tick.transform.localScale = new Vector3(0.18f, 1.1f, 0.45f);
                tick.transform.localPosition = new Vector3(Mathf.Sin(angle) * 2.8f, 0.65f, Mathf.Cos(angle) * 2.8f);
                tick.transform.localRotation = Quaternion.Euler(0f, -i * 90f, 0f);
                ApplyMat(tick, BankezEnvironmentPalette.TealMat);
                Object.Destroy(tick.GetComponent<Collider>());
            }

            var lightGo = new GameObject("LandmarkLight");
            lightGo.transform.SetParent(root.transform, false);
            lightGo.transform.localPosition = new Vector3(0f, 4.5f, 0f);
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Point;
            light.color = BankezEnvironmentPalette.GoldBright;
            light.intensity = 1.3f;
            light.range = 18f;
            light.shadows = LightShadows.None;

            Object.Destroy(outerPad.GetComponent<Collider>());
            Object.Destroy(platform.GetComponent<Collider>());
            return root;
        }

        public static GameObject CreateArenaGateway()
        {
            var root = new GameObject("TEMP_ArenaGateway");

            var left = GameObject.CreatePrimitive(PrimitiveType.Cube);
            left.name = "PillarL";
            left.transform.SetParent(root.transform, false);
            left.transform.localScale = new Vector3(0.9f, 4.2f, 0.9f);
            left.transform.localPosition = new Vector3(-3.2f, 2.1f, 0f);
            ApplyMat(left, BankezEnvironmentPalette.StoneMat);

            var right = GameObject.CreatePrimitive(PrimitiveType.Cube);
            right.name = "PillarR";
            right.transform.SetParent(root.transform, false);
            right.transform.localScale = new Vector3(0.9f, 4.2f, 0.9f);
            right.transform.localPosition = new Vector3(3.2f, 2.1f, 0f);
            ApplyMat(right, BankezEnvironmentPalette.StoneMat);

            var lintel = GameObject.CreatePrimitive(PrimitiveType.Cube);
            lintel.name = "Lintel";
            lintel.transform.SetParent(root.transform, false);
            lintel.transform.localScale = new Vector3(8f, 0.55f, 0.85f);
            lintel.transform.localPosition = new Vector3(0f, 4.2f, 0f);
            ApplyMat(lintel, BankezEnvironmentPalette.StoneMat);

            var portal = GameObject.CreatePrimitive(PrimitiveType.Cube);
            portal.name = "PortalGlow";
            portal.transform.SetParent(root.transform, false);
            portal.transform.localScale = new Vector3(6f, 4.5f, 0.15f);
            portal.transform.localPosition = new Vector3(0f, 3.2f, 0f);
            ApplyMat(portal, BankezEnvironmentPalette.TealEmissiveMat);
            Object.Destroy(portal.GetComponent<Collider>());

            var sign = GameObject.CreatePrimitive(PrimitiveType.Cube);
            sign.name = "CompeteSign";
            sign.transform.SetParent(root.transform, false);
            sign.transform.localScale = new Vector3(4f, 0.65f, 0.12f);
            sign.transform.localPosition = new Vector3(0f, 5.4f, 0.6f);
            ApplyMat(sign, BankezEnvironmentPalette.GoldEmissiveMat);
            Object.Destroy(sign.GetComponent<Collider>());

            var lightGo = new GameObject("GatewayLight");
            lightGo.transform.SetParent(root.transform, false);
            lightGo.transform.localPosition = new Vector3(0f, 4f, 1.5f);
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Point;
            light.color = BankezEnvironmentPalette.TealGlow;
            light.intensity = 1.5f;
            light.range = 16f;
            light.shadows = LightShadows.None;

            Object.Destroy(lintel.GetComponent<Collider>());
            Object.Destroy(left.GetComponent<Collider>());
            Object.Destroy(right.GetComponent<Collider>());

            return root;
        }

        public static GameObject CreateRewardPlatform()
        {
            var root = new GameObject("TEMP_RewardArea");

            var platform = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            platform.name = "Platform";
            platform.transform.SetParent(root.transform, false);
            platform.transform.localScale = new Vector3(5f, 0.2f, 5f);
            platform.transform.localPosition = new Vector3(0f, 0.1f, 0f);
            ApplyMat(platform, BankezEnvironmentPalette.StoneMat);

            var ring = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            ring.name = "GoldRing";
            ring.transform.SetParent(root.transform, false);
            ring.transform.localScale = new Vector3(5.3f, 0.06f, 5.3f);
            ring.transform.localPosition = new Vector3(0f, 0.22f, 0f);
            ApplyMat(ring, BankezEnvironmentPalette.GoldEmissiveMat);
            Object.Destroy(ring.GetComponent<Collider>());

            var chest = CreateRewardChest("TEMP_RewardChest");
            chest.transform.SetParent(root.transform, false);
            chest.transform.localPosition = new Vector3(0f, 0.2f, 0f);

            var lightGo = new GameObject("RewardLight");
            lightGo.transform.SetParent(root.transform, false);
            lightGo.transform.localPosition = new Vector3(0f, 3.5f, 0f);
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Point;
            light.color = BankezEnvironmentPalette.GoldBright;
            light.intensity = 1.2f;
            light.range = 12f;
            light.shadows = LightShadows.None;

            Object.Destroy(platform.GetComponent<Collider>());
            return root;
        }

        public static GameObject CreateBuildSlotMarker(string name)
        {
            var root = new GameObject(name);
            var pad = GameObject.CreatePrimitive(PrimitiveType.Cube);
            pad.name = "Pad";
            pad.transform.SetParent(root.transform, false);
            pad.transform.localScale = new Vector3(3.5f, 0.08f, 3.5f);
            pad.transform.localPosition = new Vector3(0f, 0.04f, 0f);
            ApplyMat(pad, BankezEnvironmentPalette.TealMat);
            Object.Destroy(pad.GetComponent<Collider>());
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
}
