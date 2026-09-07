import { OrbitControls } from '@react-three/drei';
import { Platform } from 'react-native';
import * as THREE from 'three';
import { TILE } from '@/components/interior3d/interiorCoords';

const IS_WEB = Platform.OS === 'web';

type Props = {
  gridWidth: number;
  gridHeight: number;
};

/** Cozy room shell — wood floor, three walls, warm lighting. */
export function InteriorRoomShell({ gridWidth, gridHeight }: Props) {
  const roomW = gridWidth * TILE;
  const roomD = gridHeight * TILE;
  const wallH = 3.4;
  const halfW = roomW / 2;
  const halfD = roomD / 2;

  return (
    <>
      <color attach="background" args={['#1a1520']} />
      <fog attach="fog" args={['#1a1520', roomD * 1.2, roomD * 3.5]} />
      <ambientLight intensity={0.55} color="#fff5e6" />
      <hemisphereLight intensity={0.35} color="#ffe8cc" groundColor="#3d2817" />
      <pointLight position={[0, wallH - 0.3, 0]} intensity={1.1} color="#ffd699" distance={roomD * 2.2} />
      <directionalLight
        castShadow={IS_WEB}
        position={[roomW * 0.4, wallH + 1.5, roomD * 0.6]}
        intensity={0.65}
        color="#fff0dc"
      />

      {/* Floor */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[roomW + 0.08, roomD + 0.08]} />
        <meshStandardMaterial color="#b8956a" roughness={0.82} metalness={0.02} />
      </mesh>

      {/* Baseboard trim */}
      <mesh position={[0, 0.06, -halfD + 0.04]}>
        <boxGeometry args={[roomW, 0.12, 0.08]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      <mesh position={[-halfW + 0.04, 0.06, 0]}>
        <boxGeometry args={[0.08, 0.12, roomD]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      <mesh position={[halfW - 0.04, 0.06, 0]}>
        <boxGeometry args={[0.08, 0.12, roomD]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>

      {/* Back wall */}
      <mesh receiveShadow position={[0, wallH / 2, -halfD]}>
        <boxGeometry args={[roomW, wallH, 0.14]} />
        <meshStandardMaterial color="#f5ebe0" roughness={0.95} />
      </mesh>
      {/* Side walls */}
      <mesh receiveShadow position={[-halfW, wallH / 2, 0]}>
        <boxGeometry args={[0.14, wallH, roomD]} />
        <meshStandardMaterial color="#ede4d8" roughness={0.95} />
      </mesh>
      <mesh receiveShadow position={[halfW, wallH / 2, 0]}>
        <boxGeometry args={[0.14, wallH, roomD]} />
        <meshStandardMaterial color="#ede4d8" roughness={0.95} />
      </mesh>

      {/* Ceiling edge (open top — dollhouse view) */}
      <mesh position={[0, wallH, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roomW, roomD]} />
        <meshStandardMaterial color="#2a2430" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

export function InteriorFloorPicker({
  gridWidth,
  gridHeight,
  onPointerMove,
  onPointerDown,
}: {
  gridWidth: number;
  gridHeight: number;
  onPointerMove?: (point: { x: number; z: number }) => void;
  onPointerDown?: (point: { x: number; z: number }) => void;
}) {
  const w = gridWidth * TILE + 0.2;
  const h = gridHeight * TILE + 0.2;

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.02, 0]}
      onPointerMove={(e: { stopPropagation: () => void; point: { x: number; z: number } }) => {
        e.stopPropagation();
        onPointerMove?.(e.point);
      }}
      onPointerDown={(e: { stopPropagation: () => void; point: { x: number; z: number } }) => {
        e.stopPropagation();
        onPointerDown?.(e.point);
      }}
    >
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

export function InteriorCameraRig({ gridWidth, gridHeight }: Props) {
  const roomW = gridWidth * TILE;
  const roomD = gridHeight * TILE;
  const dist = Math.max(roomW, roomD);

  return (
    <OrbitControls
      enablePan={false}
      minDistance={dist * 0.65}
      maxDistance={dist * 2.4}
      minPolarAngle={0.35}
      maxPolarAngle={1.35}
      target={[0, 0.8, 0]}
      enableDamping
      dampingFactor={0.08}
    />
  );
}

export function interiorCameraPosition(gridWidth: number, gridHeight: number): [number, number, number] {
  const dist = Math.max(gridWidth, gridHeight) * TILE;
  return [dist * 0.55, dist * 1.05, dist * 0.85];
}
