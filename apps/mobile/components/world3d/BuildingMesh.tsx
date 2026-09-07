import * as THREE from 'three';
import { BuildingGlb } from '@/components/world3d/BuildingGlb';
import type { WorldPlacement } from '@/types';
import { gridToWorld, TILE } from '@/components/world3d/worldCoords';

type Props = {
  placement: WorldPlacement;
  gridWidth: number;
  gridHeight: number;
  ghost?: boolean;
  ghostValid?: boolean;
};

type MatProps = {
  color: string;
  ghost?: boolean;
  ghostValid?: boolean;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
};

function stdMat({
  color,
  ghost,
  ghostValid,
  roughness = 0.85,
  metalness = 0,
  transparent,
  opacity,
  side,
}: MatProps) {
  const tint =
    ghost && ghostValid === true ? '#4ade80' : ghost && ghostValid === false ? '#f87171' : color;
  return {
    color: tint,
    roughness,
    metalness,
    transparent: transparent ?? Boolean(ghost),
    opacity: opacity ?? (ghost ? 0.55 : 1),
    side,
    emissive: ghost ? tint : '#000000',
    emissiveIntensity: ghost ? 0.35 : 0,
  };
}

function StudyTent({ w, d, ghost }: { w: number; d: number; ghost?: boolean }) {
  const cx = w / 2 - TILE / 2;
  const cz = d / 2 - TILE / 2;
  const span = Math.max(w, d) * 0.52;
  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow position={[0, 0.04, 0]}>
        <boxGeometry args={[span * 1.7, 0.08, span * 1.2]} />
        <meshStandardMaterial {...stdMat({ color: '#8b7355', ghost, roughness: 0.95 })} />
      </mesh>
      <mesh castShadow position={[-span * 0.42, 0.62, 0]} rotation={[0, 0, 0.72]}>
        <planeGeometry args={[span * 1.05, 1.15]} />
        <meshStandardMaterial {...stdMat({ color: '#d4a574', ghost, side: THREE.DoubleSide })} />
      </mesh>
      <mesh castShadow position={[span * 0.42, 0.62, 0]} rotation={[0, 0, -0.72]}>
        <planeGeometry args={[span * 1.05, 1.15]} />
        <meshStandardMaterial {...stdMat({ color: '#c4956a', ghost, side: THREE.DoubleSide })} />
      </mesh>
      <mesh castShadow position={[0, 0.78, 0]} rotation={[0, 0, Math.PI]}>
        <planeGeometry args={[span * 1.35, 0.95]} />
        <meshStandardMaterial {...stdMat({ color: '#e8c9a0', ghost, side: THREE.DoubleSide })} />
      </mesh>
      <mesh castShadow position={[0, 0.35, span * 0.48]}>
        <planeGeometry args={[span * 0.55, 0.72]} />
        <meshStandardMaterial {...stdMat({ color: '#3d2817', ghost, side: THREE.DoubleSide })} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1.35, 6]} />
        <meshStandardMaterial {...stdMat({ color: '#5c4033', ghost })} />
      </mesh>
      <mesh position={[-span * 0.55, 0.05, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.9, 6]} />
        <meshStandardMaterial {...stdMat({ color: '#5c4033', ghost })} />
      </mesh>
      <mesh position={[span * 0.55, 0.05, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.9, 6]} />
        <meshStandardMaterial {...stdMat({ color: '#5c4033', ghost })} />
      </mesh>
    </group>
  );
}

function CottageHouse({
  w,
  d,
  ghost,
  wall,
  roof,
  tall = false,
}: {
  w: number;
  d: number;
  ghost?: boolean;
  wall: string;
  roof: string;
  tall?: boolean;
}) {
  const cx = w / 2 - TILE / 2;
  const cz = d / 2 - TILE / 2;
  const h = tall ? 1.65 : 1.35;
  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w * 0.88, h, d * 0.88]} />
        <meshStandardMaterial {...stdMat({ color: wall, ghost })} />
      </mesh>
      <mesh castShadow position={[0, h + 0.35, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(w, d) * 0.68, 0.95, 4]} />
        <meshStandardMaterial {...stdMat({ color: roof, ghost })} />
      </mesh>
      <mesh position={[0, h * 0.38, d * 0.42]}>
        <boxGeometry args={[0.55, 0.95, 0.08]} />
        <meshStandardMaterial {...stdMat({ color: "#3d2b1f", ghost })} />
      </mesh>
      <mesh position={[-w * 0.18, h * 0.58, d * 0.41]}>
        <boxGeometry args={[0.32, 0.32, 0.05]} />
        <meshStandardMaterial {...stdMat({ color: "#7dd3fc", ghost, roughness: 0.2, metalness: 0.1 })} />
      </mesh>
      <mesh position={[w * 0.18, h * 0.58, d * 0.41]}>
        <boxGeometry args={[0.32, 0.32, 0.05]} />
        <meshStandardMaterial {...stdMat({ color: "#7dd3fc", ghost, roughness: 0.2, metalness: 0.1 })} />
      </mesh>
    </group>
  );
}

function CornerShop({ w, d, ghost }: { w: number; d: number; ghost?: boolean }) {
  const cx = w / 2 - TILE / 2;
  const cz = d / 2 - TILE / 2;
  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow position={[0, 0.75, 0]}>
        <boxGeometry args={[w * 0.9, 1.5, d * 0.9]} />
        <meshStandardMaterial {...stdMat({ color: "#fef3c7", ghost })} />
      </mesh>
      <mesh castShadow position={[0, 1.62, 0]}>
        <boxGeometry args={[w * 0.95, 0.18, d * 0.55]} />
        <meshStandardMaterial {...stdMat({ color: "#dc2626", ghost })} />
      </mesh>
      <mesh position={[0, 0.95, d * 0.42]}>
        <boxGeometry args={[w * 0.55, 0.75, 0.06]} />
        <meshStandardMaterial {...stdMat({ color: "#bae6fd", ghost, roughness: 0.15, metalness: 0.2, transparent: true, opacity: ghost ? 0.35 : 0.75 })} />
      </mesh>
      <mesh position={[0, 1.72, d * 0.2]}>
        <boxGeometry args={[w * 0.35, 0.22, 0.08]} />
        <meshStandardMaterial {...stdMat({ color: "#fbbf24", ghost })} />
      </mesh>
    </group>
  );
}

function FocusTree({ ghost }: { ghost?: boolean }) {
  return (
    <group>
      <mesh castShadow position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.12, 0.16, 0.9, 8]} />
        <meshStandardMaterial {...stdMat({ color: "#5c3d2e", ghost })} />
      </mesh>
      <mesh castShadow position={[0, 1.35, 0]}>
        <coneGeometry args={[0.62, 1.15, 8]} />
        <meshStandardMaterial {...stdMat({ color: "#22863a", ghost })} />
      </mesh>
      <mesh castShadow position={[0, 1.85, 0]}>
        <coneGeometry args={[0.45, 0.85, 8]} />
        <meshStandardMaterial {...stdMat({ color: "#2ea043", ghost })} />
      </mesh>
    </group>
  );
}

function GardenBench({ ghost }: { ghost?: boolean }) {
  return (
    <group>
      <mesh castShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[1.2, 0.08, 0.45]} />
        <meshStandardMaterial {...stdMat({ color: "#92400e", ghost })} />
      </mesh>
      <mesh castShadow position={[-0.45, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.24, 0.4]} />
        <meshStandardMaterial {...stdMat({ color: "#78350f", ghost })} />
      </mesh>
      <mesh castShadow position={[0.45, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.24, 0.4]} />
        <meshStandardMaterial {...stdMat({ color: "#78350f", ghost })} />
      </mesh>
    </group>
  );
}

function CoinFountain({ w, d, ghost }: { w: number; d: number; ghost?: boolean }) {
  const cx = w / 2 - TILE / 2;
  const cz = d / 2 - TILE / 2;
  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
        <cylinderGeometry args={[Math.min(w, d) * 0.42, 0.18, 24]} />
        <meshStandardMaterial {...stdMat({ color: "#94a3b8", ghost, metalness: 0.35, roughness: 0.35 })} />
      </mesh>
      <mesh castShadow position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.55, 12]} />
        <meshStandardMaterial {...stdMat({ color: "#38bdf8", ghost, metalness: 0.2, roughness: 0.25, transparent: true, opacity: ghost ? 0.35 : 0.8 })} />
      </mesh>
    </group>
  );
}

function PathTile({ w, d, slug }: { w: number; d: number; slug: string }) {
  const color = slug.includes('marble') ? '#e7e5e4' : slug.includes('stone') ? '#78716c' : '#6b7280';
  return (
    <mesh receiveShadow position={[w / 2 - TILE / 2, 0.03, d / 2 - TILE / 2]}>
      <boxGeometry args={[w * 0.96, 0.06, d * 0.96]} />
      <meshStandardMaterial
        color={color}
        roughness={slug.includes('marble') ? 0.25 : 0.95}
        metalness={slug.includes('marble') ? 0.15 : 0}
      />
    </mesh>
  );
}

function ProceduralBuilding({
  slug,
  category,
  w,
  d,
  ghost,
}: {
  slug: string;
  category: string;
  w: number;
  d: number;
  ghost?: boolean;
}) {
  if (slug.includes('tent') || slug === 'starter-tent') return <StudyTent w={w} d={d} ghost={ghost} />;
  if (slug.includes('tree')) return <FocusTree ghost={ghost} />;
  if (slug.includes('bench') || slug.includes('seats')) return <GardenBench ghost={ghost} />;
  if (slug.includes('fountain')) return <CoinFountain w={w} d={d} ghost={ghost} />;
  if (category === 'shop' || slug.includes('shop')) return <CornerShop w={w} d={d} ghost={ghost} />;
  if (category === 'house' || category === 'landmark' || category === 'trophy') {
    return <CottageHouse w={w} d={d} ghost={ghost} wall="#e7e5e4" roof="#92400e" tall={slug.includes('tower') || slug.includes('hall')} />;
  }
  if (category === 'arena') {
    return (
      <group position={[w / 2 - TILE / 2, 0, d / 2 - TILE / 2]}>
        <mesh castShadow position={[0, 0.08, 0]}>
          <boxGeometry args={[w * 0.9, 0.16, d * 0.9]} />
          <meshStandardMaterial {...stdMat({ color: "#9ca3af", ghost, metalness: 0.2 })} />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <torusGeometry args={[Math.min(w, d) * 0.35, 0.05, 8, 24]} />
          <meshStandardMaterial {...stdMat({ color: "#fbbf24", ghost, metalness: 0.5, roughness: 0.35 })} />
        </mesh>
      </group>
    );
  }
  return <CottageHouse w={w} d={d} ghost={ghost} wall="#d4d4d8" roof="#57534e" />;
}

export function BuildingMesh({ placement, gridWidth, gridHeight, ghost, ghostValid }: Props) {
  const [x, z] = gridToWorld(placement.gridX, placement.gridY, gridWidth, gridHeight);
  const w = placement.building.width * TILE;
  const d = placement.building.height * TILE;
  const { slug, category } = placement.building;
  const modelGlb = placement.building.modelGlb;
  const footprint = Math.max(w, d);

  if (category === 'path') {
    return (
      <group position={[x, 0, z]}>
        <PathTile w={w} d={d} slug={slug} />
      </group>
    );
  }

  return (
    <group position={[x, 0, z]}>
      {ghost ? (
        <mesh position={[w / 2 - TILE / 2, 0.06, d / 2 - TILE / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w * 0.96, d * 0.96]} />
          <meshStandardMaterial
            color={ghostValid === false ? '#ef4444' : '#22c55e'}
            transparent
            opacity={0.55}
            emissive={ghostValid === false ? '#ef4444' : '#22c55e'}
            emissiveIntensity={0.4}
          />
        </mesh>
      ) : null}
      {modelGlb && !ghost ? (
        <group position={[w / 2 - TILE / 2, 0, d / 2 - TILE / 2]}>
          <BuildingGlb modelGlb={modelGlb} footprint={footprint} ghost={ghost} />
        </group>
      ) : (
        <ProceduralBuilding slug={slug} category={category} w={w} d={d} ghost={ghost} />
      )}
    </group>
  );
}
