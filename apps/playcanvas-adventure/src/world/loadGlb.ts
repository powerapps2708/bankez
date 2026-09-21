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

export function instantiateGlb(
  asset: Asset,
  name: string,
  opts: { castShadows?: boolean; receiveShadows?: boolean } = {},
): Entity {
  const resource = asset.resource as {
    instantiateRenderEntity: (options?: { castShadows?: boolean }) => Entity;
  };
  // Default: receive soft sun shadows, don't cast (hundreds of casters thrash mobile GPUs)
  const cast = opts.castShadows === true;
  const receive = opts.receiveShadows !== false;
  const entity = resource.instantiateRenderEntity({ castShadows: cast });
  entity.name = name;
  entity.findComponents('render').forEach((comp) => {
    const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
    for (const mi of render.meshInstances ?? []) {
      mi.castShadow = cast;
      mi.receiveShadow = receive;
    }
  });
  return entity;
}

/** Opt a spawned prop into casting soft contact shadows (houses, hero, large trees). */
export function setShadowCasting(entity: Entity, cast: boolean, receive = true) {
  entity.findComponents('render').forEach((comp) => {
    const render = comp as { meshInstances?: Array<{ castShadow: boolean; receiveShadow: boolean }> };
    for (const mi of render.meshInstances ?? []) {
      mi.castShadow = cast;
      mi.receiveShadow = receive;
    }
  });
}
