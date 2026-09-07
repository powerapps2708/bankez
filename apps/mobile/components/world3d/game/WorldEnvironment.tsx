import { Sky } from '@react-three/drei';
import { useMemo } from 'react';
import { Platform } from 'react-native';
import * as THREE from 'three';
import { TILE } from '@/components/world3d/worldCoords';

const IS_WEB = Platform.OS === 'web';
const USE_SHADOWS = IS_WEB;

type Props = {
  gridWidth: number;
  gridHeight: number;
};

/** Deterministic pseudo-random for stable scenery across re-renders. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function terrainHeight(x: number, z: number, flatRadius: number, maxAmp: number): number {
  const dist = Math.sqrt(x * x + z * z);
  if (dist < flatRadius) return 0;
  const t = Math.min(1, (dist - flatRadius) / (flatRadius * 0.85));
  const smooth = t * t * (3 - 2 * t);
  const wave =
    Math.sin(x * 0.22) * Math.cos(z * 0.19) * 0.55 +
    Math.sin(x * 0.11 + z * 0.14) * 0.35 +
    Math.cos(x * 0.07 - z * 0.09) * 0.2;
  return wave * maxAmp * smooth;
}

function TerrainMesh({ size, flatRadius }: { size: number; flatRadius: number }) {
  const geometry = useMemo(() => {
    const segs = 56;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const cLow = new THREE.Color('#5aad48');
    const cMid = new THREE.Color('#6fbf59');
    const cHigh = new THREE.Color('#8ed46a');
    const cDirt = new THREE.Color('#9a7b4f');

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = terrainHeight(x, z, flatRadius, 0.55);
      pos.setY(i, h);

      const dist = Math.sqrt(x * x + z * z);
      const heightNorm = Math.min(1, Math.max(0, (h + 0.1) / 0.55));
      const color = cMid.clone();
      if (heightNorm > 0.55) color.lerp(cHigh, (heightNorm - 0.55) / 0.45);
      else color.lerp(cLow, (0.55 - heightNorm) / 0.55);
      if (dist > flatRadius * 1.05 && h < 0.08) color.lerp(cDirt, 0.35);
      colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [size, flatRadius]);

  return (
    <mesh receiveShadow={USE_SHADOWS} castShadow={USE_SHADOWS} geometry={geometry} position={[0, -0.03, 0]}>
      <meshStandardMaterial vertexColors roughness={0.94} metalness={0.01} />
    </mesh>
  );
}

function StylizedTree({
  x,
  z,
  scale,
  variant,
  flatRadius,
}: {
  x: number;
  z: number;
  scale: number;
  variant: number;
  flatRadius: number;
}) {
  const foliage = variant % 3 === 0 ? '#3d9a52' : variant % 3 === 1 ? '#52c46a' : '#2f8a4a';
  const foliage2 = variant % 2 === 0 ? '#6fd47a' : '#45b55c';
  const trunkH = 0.9 * scale;
  const trunkR = 0.11 * scale;
  const groundY = terrainHeight(x, z, flatRadius, 0.55);

  return (
    <group position={[x, groundY, z]} scale={scale}>
      <mesh castShadow={USE_SHADOWS} position={[0, trunkH * 0.45, 0]}>
        <cylinderGeometry args={[trunkR * 0.75, trunkR, trunkH, 7]} />
        <meshStandardMaterial color="#6b4423" roughness={0.96} />
      </mesh>
      <mesh castShadow={USE_SHADOWS} position={[0, trunkH + 0.35 * scale, 0]}>
        <coneGeometry args={[0.62 * scale, 0.95 * scale, 8]} />
        <meshStandardMaterial color={foliage} roughness={0.88} />
      </mesh>
      <mesh castShadow={USE_SHADOWS} position={[0, trunkH + 0.75 * scale, 0]}>
        <coneGeometry args={[0.48 * scale, 0.72 * scale, 8]} />
        <meshStandardMaterial color={foliage2} roughness={0.86} />
      </mesh>
      {variant % 4 === 0 ? (
        <mesh castShadow={USE_SHADOWS} position={[0, trunkH + 1.05 * scale, 0]}>
          <coneGeometry args={[0.3 * scale, 0.45 * scale, 7]} />
          <meshStandardMaterial color="#7ee08a" roughness={0.84} />
        </mesh>
      ) : null}
    </group>
  );
}

function FlowerPatch({
  cx,
  cz,
  count,
  palette,
  seed,
  flatRadius,
}: {
  cx: number;
  cz: number;
  count: number;
  palette: string[];
  seed: number;
  flatRadius: number;
}) {
  const rand = seeded(seed);
  const baseY = terrainHeight(cx, cz, flatRadius, 0.55) + 0.06;
  return (
    <group position={[cx, baseY, cz]}>
      {Array.from({ length: count }).map((_, i) => {
        const a = rand() * Math.PI * 2;
        const r = rand() * 0.65;
        const fx = Math.cos(a) * r;
        const fz = Math.sin(a) * r;
        const color = palette[Math.floor(rand() * palette.length)];
        const tall = rand() > 0.55;
        return (
          <group key={i} position={[fx, 0, fz]}>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.012, 0.014, 0.08, 4]} />
              <meshStandardMaterial color="#3d7a36" roughness={0.95} />
            </mesh>
            {tall ? (
              <mesh position={[0, 0.13, 0]}>
                <sphereGeometry args={[0.05, 6, 6]} />
                <meshStandardMaterial color={color} roughness={0.75} emissive={color} emissiveIntensity={0.12} />
              </mesh>
            ) : (
              <mesh position={[0, 0.1, 0]} rotation={[0, rand() * Math.PI, 0]}>
                <coneGeometry args={[0.055, 0.07, 5]} />
                <meshStandardMaterial color={color} roughness={0.78} emissive={color} emissiveIntensity={0.1} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

function Rock({
  x,
  z,
  scale,
  rot,
  tint,
  flatRadius,
}: {
  x: number;
  z: number;
  scale: number;
  rot: number;
  tint: string;
  flatRadius: number;
}) {
  const y = terrainHeight(x, z, flatRadius, 0.55) + 0.04 * scale;
  return (
    <mesh castShadow={USE_SHADOWS} position={[x, y, z]} rotation={[0.2, rot, 0.15]} scale={scale}>
      <dodecahedronGeometry args={[0.22, 0]} />
      <meshStandardMaterial color={tint} roughness={0.98} flatShading />
    </mesh>
  );
}

function DistantHill({ x, z, radius, height, color }: { x: number; z: number; radius: number; height: number; color: string }) {
  return (
    <mesh position={[x, height * 0.35 - 0.2, z]} receiveShadow={USE_SHADOWS}>
      <sphereGeometry args={[radius, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
      <meshStandardMaterial color={color} roughness={0.97} />
    </mesh>
  );
}

function Pond({ x, z, radius, flatRadius }: { x: number; z: number; radius: number; flatRadius: number }) {
  const y = terrainHeight(x, z, flatRadius, 0.55) + 0.02;
  return (
    <group position={[x, y, z]}>
      <mesh receiveShadow={USE_SHADOWS} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 40]} />
        <meshStandardMaterial
          color="#5ec4e8"
          roughness={0.08}
          metalness={0.15}
          transparent
          opacity={0.82}
          emissive="#3a9ec4"
          emissiveIntensity={0.08}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <circleGeometry args={[radius * 0.92, 32]} />
        <meshStandardMaterial color="#3a8fb5" roughness={0.2} transparent opacity={0.55} />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * radius * 0.95, 0.03, Math.sin(a) * radius * 0.95]}>
            <boxGeometry args={[0.18, 0.06, 0.12]} />
            <meshStandardMaterial color="#8a7355" roughness={0.95} />
          </mesh>
        );
      })}
    </group>
  );
}

export function WorldEnvironment({ gridWidth, gridHeight }: Props) {
  const plotW = gridWidth * TILE;
  const plotH = gridHeight * TILE;
  const size = Math.max(plotW, plotH) + 14;
  const flatRadius = Math.max(plotW, plotH) * 0.52;

  const scenery = useMemo(() => {
    const rand = seeded(gridWidth * 997 + gridHeight * 131);
    const trees: { x: number; z: number; scale: number; variant: number }[] = [];
    const treeRing = size * 0.38;
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2 + rand() * 0.25;
      const r = treeRing + rand() * size * 0.12;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < plotW * 0.42 && Math.abs(z) < plotH * 0.42) continue;
      trees.push({ x, z, scale: 0.75 + rand() * 0.65, variant: i });
    }

    const flowers: { cx: number; cz: number; count: number; palette: string[]; seed: number }[] = [];
    const flowerColors = ['#ff7eb9', '#ffd166', '#f4a4ff', '#ff9f68', '#ffe066', '#c4b5fd'];
    for (let i = 0; i < 10; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = flatRadius * 0.55 + rand() * flatRadius * 0.35;
      flowers.push({
        cx: Math.cos(a) * r,
        cz: Math.sin(a) * r,
        count: 5 + Math.floor(rand() * 5),
        palette: flowerColors,
        seed: 1000 + i,
      });
    }

    const rocks: { x: number; z: number; scale: number; rot: number; tint: string }[] = [];
    const rockTints = ['#8a8578', '#7a7568', '#9a9080', '#6e6a62'];
    for (let i = 0; i < 14; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = flatRadius * 0.65 + rand() * size * 0.22;
      rocks.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        scale: 0.6 + rand() * 1.1,
        rot: rand() * Math.PI,
        tint: rockTints[i % rockTints.length],
      });
    }

    const hills = [
      { x: -size * 0.75, z: -size * 0.55, radius: size * 0.35, height: 3.2, color: '#7ec87a' },
      { x: size * 0.8, z: -size * 0.45, radius: size * 0.42, height: 3.8, color: '#72ba6e' },
      { x: -size * 0.55, z: size * 0.72, radius: size * 0.38, height: 3.4, color: '#68b064' },
      { x: size * 0.65, z: size * 0.68, radius: size * 0.36, height: 3.0, color: '#7ed080' },
      { x: 0, z: -size * 0.95, radius: size * 0.55, height: 4.2, color: '#5fa858' },
    ];

    const pondX = plotW * 0.28;
    const pondZ = -plotH * 0.22;

    return { trees, flowers, rocks, hills, pondX, pondZ };
  }, [gridWidth, gridHeight, size, flatRadius, plotW, plotH]);

  return (
    <>
      {IS_WEB ? (
        <Sky
          distance={450000}
          sunPosition={[80, 28, 40]}
          inclination={0.52}
          azimuth={0.22}
          turbidity={6}
          rayleigh={1.2}
          mieCoefficient={0.004}
          mieDirectionalG={0.75}
        />
      ) : null}
      <color attach="background" args={['#8fd4ff']} />
      {IS_WEB ? <fog attach="fog" args={['#b8dff5', size * 0.55, size * 2.1]} /> : null}

      <hemisphereLight args={['#e8f6ff', '#6a9e58', 0.55]} />
      <ambientLight intensity={0.28} color="#fff8ee" />
      <directionalLight
        castShadow={USE_SHADOWS}
        intensity={1.25}
        color="#fff4dc"
        position={[18, 26, 12]}
        shadow-mapSize={USE_SHADOWS ? [1024, 1024] : undefined}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-far={90}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <directionalLight intensity={0.22} color="#c8e8ff" position={[-12, 8, -10]} />

      <TerrainMesh size={size * 1.35} flatRadius={flatRadius} />

      {scenery.hills.map((h, i) => (
        <DistantHill key={`hill-${i}`} {...h} />
      ))}

      <Pond x={scenery.pondX} z={scenery.pondZ} radius={2.4} flatRadius={flatRadius} />

      {scenery.trees.map((t, i) => (
        <StylizedTree key={`tree-${i}`} {...t} flatRadius={flatRadius} />
      ))}

      {scenery.flowers.map((f, i) => (
        <FlowerPatch key={`flower-${i}`} {...f} flatRadius={flatRadius} />
      ))}

      {scenery.rocks.map((r, i) => (
        <Rock key={`rock-${i}`} {...r} flatRadius={flatRadius} />
      ))}

      {/* Warm plot edge ring — subtle premium framing */}
      <mesh receiveShadow={USE_SHADOWS} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <ringGeometry args={[flatRadius * 0.92, flatRadius * 1.02, 64]} />
        <meshStandardMaterial color="#8ed46a" roughness={0.96} transparent opacity={0.35} />
      </mesh>
    </>
  );
}

export function GroundPlane({
  gridWidth,
  gridHeight,
  onPointerMove,
  onPointerDown,
}: {
  gridWidth: number;
  gridHeight: number;
  onPointerMove?: (point: THREE.Vector3) => void;
  onPointerDown?: (point: THREE.Vector3) => void;
}) {
  const w = gridWidth * TILE + 2;
  const h = gridHeight * TILE + 2;

  return (
    <mesh
      receiveShadow={USE_SHADOWS}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.012, 0]}
      onPointerMove={(e: { stopPropagation: () => void; point: THREE.Vector3 }) => {
        e.stopPropagation();
        onPointerMove?.(e.point);
      }}
      onPointerDown={(e: { stopPropagation: () => void; point: THREE.Vector3 }) => {
        e.stopPropagation();
        onPointerDown?.(e.point);
      }}
    >
      <planeGeometry args={[w, h, 1, 1]} />
      <meshStandardMaterial
        color="#7ecf62"
        roughness={0.93}
        metalness={0.01}
        emissive="#5a9e48"
        emissiveIntensity={0.04}
      />
    </mesh>
  );
}
