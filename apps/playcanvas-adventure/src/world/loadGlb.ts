import { Asset, Entity, type Application } from 'playcanvas';

export function loadContainer(
  app: Application,
  url: string,
  name: string,
): Promise<Asset> {
  return new Promise((resolve, reject) => {
    const asset = new Asset(name, 'container', { url });
    app.assets.add(asset);
    asset.ready((a) => resolve(a));
    asset.on('error', (err) => reject(err ?? new Error(`Failed to load ${url}`)));
    app.assets.load(asset);
  });
}

export function instantiateGlb(asset: Asset, name: string): Entity {
  const resource = asset.resource as {
    instantiateRenderEntity: (options?: { castShadows?: boolean }) => Entity;
  };
  // Shadows off by default — hundreds of casters freeze Firefox with a directional light
  const entity = resource.instantiateRenderEntity({ castShadows: false });
  entity.name = name;
  entity.findComponents('render').forEach((comp) => {
    const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
    for (const mi of render.meshInstances ?? []) {
      mi.castShadow = false;
      mi.receiveShadow = false;
    }
  });
  return entity;
}
