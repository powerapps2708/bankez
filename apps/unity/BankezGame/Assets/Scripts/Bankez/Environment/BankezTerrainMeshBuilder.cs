using System;
using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>Procedural terrain mesh with gentle elevation — replaces flat green planes.</summary>
    public static class BankezTerrainMeshBuilder
    {
        public static GameObject CreateTerrain(
            string name,
            float sizeX,
            float sizeZ,
            int segmentsX,
            int segmentsZ,
            Material material,
            Func<float, float, float> heightSampler = null)
        {
            heightSampler ??= DefaultHeightSampler;

            var root = new GameObject(name);
            var meshFilter = root.AddComponent<MeshFilter>();
            var meshRenderer = root.AddComponent<MeshRenderer>();
            var meshCollider = root.AddComponent<MeshCollider>();

            var mesh = BuildMesh(sizeX, sizeZ, segmentsX, segmentsZ, heightSampler);
            mesh.name = name + "_Mesh";
            meshFilter.sharedMesh = mesh;
            meshCollider.sharedMesh = mesh;
            meshRenderer.sharedMaterial = material;

            return root;
        }

        public static float DefaultHeightSampler(float worldX, float worldZ)
        {
            var dist = Mathf.Sqrt(worldX * worldX + worldZ * worldZ);
            var plotFlat = Mathf.SmoothStep(0f, 1f, (dist - 22f) / 20f);
            var socialFlat = Mathf.SmoothStep(0f, 1f, Mathf.Abs(worldZ - BankezWorldLayout.SocialAreaCenterZ) / 16f);

            var macro =
                Mathf.PerlinNoise(worldX * 0.018f + 12f, worldZ * 0.018f + 7f) * 2.4f +
                Mathf.PerlinNoise(worldX * 0.045f, worldZ * 0.045f) * 0.9f;
            var forestBump = Mathf.PerlinNoise(worldX * 0.06f + 50f, worldZ * 0.06f) * plotFlat;

            var height = (macro + forestBump * 0.5f) * plotFlat * socialFlat;

            if (dist > 50f)
            {
                height += (dist - 50f) * 0.035f;
            }

            return height;
        }

        public static float SampleHeightAt(float worldX, float worldZ)
        {
            return DefaultHeightSampler(worldX, worldZ);
        }

        private static Mesh BuildMesh(
            float sizeX,
            float sizeZ,
            int segmentsX,
            int segmentsZ,
            Func<float, float, float> heightSampler)
        {
            var vertCountX = segmentsX + 1;
            var vertCountZ = segmentsZ + 1;
            var vertices = new Vector3[vertCountX * vertCountZ];
            var uvs = new Vector2[vertices.Length];
            var normals = new Vector3[vertices.Length];
            var triangles = new int[segmentsX * segmentsZ * 6];

            var halfX = sizeX * 0.5f;
            var halfZ = sizeZ * 0.5f;

            for (var z = 0; z < vertCountZ; z++)
            {
                for (var x = 0; x < vertCountX; x++)
                {
                    var idx = z * vertCountX + x;
                    var px = Mathf.Lerp(-halfX, halfX, x / (float)segmentsX);
                    var pz = Mathf.Lerp(-halfZ, halfZ, z / (float)segmentsZ);
                    var py = heightSampler(px, pz);
                    vertices[idx] = new Vector3(px, py, pz);
                    uvs[idx] = new Vector2(x / (float)segmentsX * 6f, z / (float)segmentsZ * 6f);
                }
            }

            var tri = 0;
            for (var z = 0; z < segmentsZ; z++)
            {
                for (var x = 0; x < segmentsX; x++)
                {
                    var i = z * vertCountX + x;
                    triangles[tri++] = i;
                    triangles[tri++] = i + vertCountX;
                    triangles[tri++] = i + 1;
                    triangles[tri++] = i + 1;
                    triangles[tri++] = i + vertCountX;
                    triangles[tri++] = i + vertCountX + 1;
                }
            }

            var mesh = new Mesh();
            mesh.indexFormat = vertices.Length > 65000
                ? UnityEngine.Rendering.IndexFormat.UInt32
                : UnityEngine.Rendering.IndexFormat.UInt16;
            mesh.vertices = vertices;
            mesh.uv = uvs;
            mesh.triangles = triangles;
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }
    }
}
