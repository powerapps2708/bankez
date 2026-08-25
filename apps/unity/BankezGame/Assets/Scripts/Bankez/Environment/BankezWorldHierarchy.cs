using UnityEngine;

namespace Bankez.Environment
{
    /// <summary>
    /// Creates proper world hierarchy nodes for scalable environment composition.
    /// </summary>
    public static class BankezWorldHierarchy
    {
        public sealed class Nodes
        {
            public Transform World { get; internal set; }
            public Transform Terrain { get; internal set; }
            public Transform RoadsAndPaths { get; internal set; }
            public Transform Vegetation { get; internal set; }
            public Transform Trees { get; internal set; }
            public Transform Bushes { get; internal set; }
            public Transform Grass { get; internal set; }
            public Transform Flowers { get; internal set; }
            public Transform Rocks { get; internal set; }
            public Transform Mountains { get; internal set; }
            public Transform Buildings { get; internal set; }
            public Transform Landmarks { get; internal set; }
            public Transform PlayerPlots { get; internal set; }
            public Transform AmbientWorld { get; internal set; }
        }

        public static Nodes Create(Transform parent)
        {
            var world = new GameObject("World").transform;
            world.SetParent(parent, false);

            var vegetation = CreateChild(world, "Vegetation");

            return new Nodes
            {
                World = world,
                Terrain = CreateChild(world, "Terrain"),
                RoadsAndPaths = CreateChild(world, "RoadsAndPaths"),
                Vegetation = vegetation,
                Trees = CreateChild(vegetation, "Trees"),
                Bushes = CreateChild(vegetation, "Bushes"),
                Grass = CreateChild(vegetation, "Grass"),
                Flowers = CreateChild(vegetation, "Flowers"),
                Rocks = CreateChild(world, "Rocks"),
                Mountains = CreateChild(world, "Mountains"),
                Buildings = CreateChild(world, "Buildings"),
                Landmarks = CreateChild(world, "Landmarks"),
                PlayerPlots = CreateChild(world, "PlayerPlots"),
                AmbientWorld = CreateChild(world, "AmbientWorld"),
            };
        }

        private static Transform CreateChild(Transform parent, string name)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            return go.transform;
        }
    }
}
