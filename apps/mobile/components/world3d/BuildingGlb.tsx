import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { hasWorldModel, WORLD_MODELS } from '@/lib/worldModelRegistry';

type Props = {
  modelGlb: string;
  footprint: number;
  ghost?: boolean;
};

function GlbModel({ modelGlb, footprint, ghost }: Props) {
  const asset = WORLD_MODELS[modelGlb];
  const { scene } = useGLTF(asset) as { scene: THREE.Group };
  const clone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (ghost && child.material) {
          const mat = (child.material as THREE.MeshStandardMaterial).clone();
          mat.transparent = true;
          mat.opacity = 0.45;
          child.material = mat;
        }
      }
    });
    return c;
  }, [scene, ghost]);

  const scale = footprint / 2.2;

  return <primitive object={clone} scale={scale} position={[0, 0, 0]} rotation={[0, Math.PI / 4, 0]} />;
}

export function BuildingGlb({ modelGlb, footprint, ghost }: Props) {
  if (!hasWorldModel(modelGlb)) return null;
  return (
    <Suspense fallback={null}>
      <GlbModel modelGlb={modelGlb} footprint={footprint} ghost={ghost} />
    </Suspense>
  );
}
