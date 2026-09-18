import {
  BLEND_NORMAL,
  Color,
  CULLFACE_NONE,
  Entity,
  SEMANTIC_POSITION,
  SEMANTIC_TEXCOORD0,
  ShaderMaterial,
  StandardMaterial,
  type Application,
} from 'playcanvas';
import { isLitePlay } from '../perf/litePlay';

export type RiverMaterial = StandardMaterial | ShaderMaterial;

/**
 * Wide, readable river surface.
 * Touch/WebView: static unlit material (no GLSL + no per-frame uTime — freeze source).
 */
export function createRiverMaterial(app: Application): RiverMaterial {
  if (isLitePlay()) {
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.12, 0.42, 0.52);
    mat.emissive = new Color(0.04, 0.18, 0.22);
    mat.useLighting = false;
    mat.shininess = 40;
    mat.update();
    return mat;
  }

  const material = new ShaderMaterial({
    uniqueName: 'BellwaterRiverRipple',
    attributes: {
      aPosition: SEMANTIC_POSITION,
      aUv0: SEMANTIC_TEXCOORD0,
    },
    vertexGLSL: `
      attribute vec3 aPosition;
      attribute vec2 aUv0;
      uniform mat4 matrix_model;
      uniform mat4 matrix_viewProjection;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main(void) {
        vec4 worldPos = matrix_model * vec4(aPosition, 1.0);
        worldPos.y += sin(worldPos.x * 0.55 + worldPos.z * 0.4) * 0.03;
        vWorldPos = worldPos.xyz;
        vUv = aUv0;
        gl_Position = matrix_viewProjection * worldPos;
      }
    `,
    fragmentGLSL: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main(void) {
        vec2 p = vWorldPos.xz;
        float t = uTime;
        float w1 = sin(p.x * 1.1 + p.z * 2.4 - t * 2.2);
        float w2 = sin(p.x * 2.6 - p.z * 1.7 - t * 1.6);
        float w3 = sin(p.x * 4.8 + p.z * 3.2 + t * 3.1) * 0.55;
        float ripple = (w1 + w2 * 0.7 + w3) * 0.33;
        float chop = sin((p.x + p.z) * 3.5 - t * 4.0) * 0.12;
        ripple += chop;
        vec3 deep = vec3(0.05, 0.28, 0.38);
        vec3 mid = vec3(0.12, 0.48, 0.58);
        vec3 highlight = vec3(0.45, 0.72, 0.78);
        vec3 col = mix(deep, mid, 0.55 + ripple * 0.35);
        col = mix(col, highlight, smoothstep(0.35, 0.85, ripple));
        float foam = smoothstep(0.55, 0.92, ripple);
        col = mix(col, vec3(0.78, 0.9, 0.95), foam * 0.45);
        float edge = max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)) * 2.0;
        col += vec3(0.04, 0.07, 0.08) * edge;
        gl_FragColor = vec4(col, 0.94);
      }
    `,
  });

  material.blendType = BLEND_NORMAL;
  material.cull = CULLFACE_NONE;
  material.depthWrite = true;
  material.setParameter('uTime', 0);
  material.update();

  let t = 0;
  app.on('update', (dt: number) => {
    t += dt;
    material.setParameter('uTime', t);
  });

  return material;
}

export function addRiverSurface(
  parent: Entity,
  name: string,
  x: number,
  y: number,
  z: number,
  width: number,
  length: number,
  rotationY: number,
  material: RiverMaterial,
) {
  const surface = new Entity(name);
  surface.addComponent('render', { type: 'box' });
  surface.setLocalScale(width, 0.12, length);
  surface.setPosition(x, y, z);
  surface.setEulerAngles(0, rotationY, 0);
  const mi = surface.render?.meshInstances?.[0];
  if (mi) mi.material = material;
  parent.addChild(surface);
  return surface;
}
