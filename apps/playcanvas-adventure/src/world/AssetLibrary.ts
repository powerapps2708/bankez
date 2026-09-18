import { Asset, Entity, type Application } from 'playcanvas';
import { instantiateGlb, loadContainer } from './loadGlb';

/** Loads each unique model once and clones instances. */
export class AssetLibrary {
  readonly app: Application;
  private readonly cache = new Map<string, Asset>();

  constructor(app: Application) {
    this.app = app;
  }

  async preload(urls: string[]) {
    await Promise.all(
      urls.map(async (url) => {
        try {
          await this.load(url);
        } catch (err) {
          console.warn('[Bellwater] preload skip', url, err);
        }
      }),
    );
  }

  async load(url: string): Promise<Asset> {
    const hit = this.cache.get(url);
    if (hit) return hit;
    const asset = await loadContainer(this.app, url, url);
    this.cache.set(url, asset);
    return asset;
  }

  async spawn(
    url: string,
    name: string,
    position: [number, number, number],
    opts: {
      rotationY?: number;
      scale?: number | [number, number, number];
      parent?: Entity;
    } = {},
  ): Promise<Entity | null> {
    try {
      const asset = await this.load(url);
      const ent = instantiateGlb(asset, name);
      ent.setPosition(position[0], position[1], position[2]);
      if (opts.rotationY) ent.setEulerAngles(0, opts.rotationY, 0);
      if (typeof opts.scale === 'number') {
        ent.setLocalScale(opts.scale, opts.scale, opts.scale);
      } else if (opts.scale) {
        ent.setLocalScale(opts.scale[0], opts.scale[1], opts.scale[2]);
      }
      (opts.parent ?? this.app.root).addChild(ent);
      return ent;
    } catch (err) {
      console.warn('[Bellwater] spawn skip', url, err);
      return null;
    }
  }
}

export const V = (name: string) => `assets/bellwater/village/${name}.gltf`;
export const N = (name: string) => `assets/bellwater/nature/${name}.gltf`;
export const P = (name: string) => `assets/bellwater/props/${name}.glb`;
export const F = (name: string) => `assets/bellwater/furniture/${name}.glb`;
