import { useLoader } from '@react-three/fiber';
import { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { loadWorldBuildingTextureUri } from '@/components/world3d/worldAssetUri';

type Props = {
  assetKey: string;
  width: number;
  depth: number;
  ghost?: boolean;
};

function BillboardPlane({
  uri,
  footprint,
  ghost,
}: {
  uri: string;
  footprint: number;
  ghost?: boolean;
}) {
  const texture = useLoader(THREE.TextureLoader, uri);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const billboardW = footprint * 1.05;
  const billboardH = footprint * 1.35;

  return (
    <group>
      <mesh position={[0, billboardH * 0.48, 0]} castShadow receiveShadow>
        <planeGeometry args={[billboardW, billboardH]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          opacity={ghost ? 0.45 : 1}
          roughness={0.92}
          metalness={0}
          side={THREE.DoubleSide}
        />
      </mesh>
      {!ghost ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
          <circleGeometry args={[footprint * 0.42, 16]} />
          <meshStandardMaterial color="#1a2e1a" transparent opacity={0.22} roughness={1} />
        </mesh>
      ) : null}
    </group>
  );
}

function TentPlaceholder({ footprint, ghost }: { footprint: number; ghost?: boolean }) {
  const opacity = ghost ? 0.45 : 1;
  return (
    <group>
      <mesh castShadow position={[0, 0.55, 0]}>
        <coneGeometry args={[footprint * 0.45, 1.1, 4]} />
        <meshStandardMaterial color="#c4a574" roughness={0.9} transparent={ghost} opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.2, 6]} />
        <meshStandardMaterial color="#5c4033" />
      </mesh>
    </group>
  );
}

export function BuildingBillboard({ assetKey, width, depth, ghost }: Props) {
  const [uri, setUri] = useState<string | null>(null);
  const footprint = Math.max(width, depth);

  useEffect(() => {
    let alive = true;
    void loadWorldBuildingTextureUri(assetKey).then((loaded) => {
      if (alive) setUri(loaded);
    });
    return () => {
      alive = false;
    };
  }, [assetKey]);

  if (!uri) return <TentPlaceholder footprint={footprint} ghost={ghost} />;

  return (
    <Suspense fallback={<TentPlaceholder footprint={footprint} ghost={ghost} />}>
      <BillboardPlane uri={uri} footprint={footprint} ghost={ghost} />
    </Suspense>
  );
}
