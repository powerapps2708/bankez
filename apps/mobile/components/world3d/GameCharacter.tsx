import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { CharacterLook } from '@/components/world3d/characterStyles';
import { resolveCharacterLook } from '@/components/world3d/characterStyles';
import type { CharacterLayers } from '@/types';

type Props = {
  layers: CharacterLayers | null;
  walkingRef: React.MutableRefObject<boolean>;
  airborneRef: React.MutableRefObject<boolean>;
  sittingRef?: React.MutableRefObject<boolean>;
};

const STAND = {
  legLUpper: { x: 0, y: 0, z: 0 },
  legLLower: { x: 0, y: 0, z: 0 },
  legRUpper: { x: 0, y: 0, z: 0 },
  legRLower: { x: 0, y: 0, z: 0 },
  armL: { x: 0, y: 0, z: 0 },
  armR: { x: 0, y: 0, z: 0 },
  torsoRotX: 0,
  torsoY: 0,
  rootY: 0,
};

const SIT = {
  legLUpper: { x: -0.95, y: 0, z: 0.06 },
  legLLower: { x: 0.82, y: 0, z: 0 },
  legRUpper: { x: -0.95, y: 0, z: -0.06 },
  legRLower: { x: 0.82, y: 0, z: 0 },
  armL: { x: -0.42, y: 0, z: 0.06 },
  armR: { x: -0.42, y: 0, z: -0.06 },
  torsoRotX: 0.12,
  torsoY: -0.04,
  rootY: -0.24,
};

function applyPose(
  refs: {
    legLUpper: React.RefObject<Group | null>;
    legLLower: React.RefObject<Group | null>;
    legRUpper: React.RefObject<Group | null>;
    legRLower: React.RefObject<Group | null>;
    armL: React.RefObject<Group | null>;
    armR: React.RefObject<Group | null>;
    torso: React.RefObject<Group | null>;
    root: React.RefObject<Group | null>;
  },
  pose: typeof STAND,
) {
  refs.legLUpper.current?.rotation.set(pose.legLUpper.x, pose.legLUpper.y, pose.legLUpper.z);
  refs.legLLower.current?.rotation.set(pose.legLLower.x, pose.legLLower.y, pose.legLLower.z);
  refs.legRUpper.current?.rotation.set(pose.legRUpper.x, pose.legRUpper.y, pose.legRUpper.z);
  refs.legRLower.current?.rotation.set(pose.legRLower.x, pose.legRLower.y, pose.legRLower.z);
  refs.armL.current?.rotation.set(pose.armL.x, pose.armL.y, pose.armL.z);
  refs.armR.current?.rotation.set(pose.armR.x, pose.armR.y, pose.armR.z);
  if (refs.torso.current) {
    refs.torso.current.rotation.x = pose.torsoRotX;
    refs.torso.current.position.y = pose.torsoY;
  }
  if (refs.root.current) refs.root.current.position.y = pose.rootY;
}

function HairMesh({ look }: { look: CharacterLook }) {
  const color = look.hair;

  if (look.hairStyle === 'spike') {
    return (
      <group position={[0, 1.68, -0.02]}>
        {[-0.12, 0, 0.12].map((x, i) => (
          <mesh key={i} castShadow position={[x, 0.12 + i * 0.04, 0]}>
            <coneGeometry args={[0.08, 0.28, 5]} />
            <meshStandardMaterial
              color={color}
              roughness={0.85}
              emissive={color}
              emissiveIntensity={0.25}
            />
          </mesh>
        ))}
        <mesh castShadow position={[0, 0.02, 0]}>
          <boxGeometry args={[0.42, 0.1, 0.38]} />
          <meshStandardMaterial color={color} roughness={0.92} />
        </mesh>
      </group>
    );
  }

  if (look.hairStyle === 'fade') {
    return (
      <group position={[0, 1.68, -0.02]}>
        <mesh castShadow position={[0, 0.04, 0]}>
          <boxGeometry args={[0.46, 0.12, 0.4]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[-0.14, -0.02, 0]} rotation={[0, 0, 0.25]}>
          <boxGeometry args={[0.14, 0.08, 0.32]} />
          <meshStandardMaterial color="#4338ca" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0.14, -0.02, 0]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[0.14, 0.08, 0.32]} />
          <meshStandardMaterial color="#4338ca" roughness={0.88} />
        </mesh>
      </group>
    );
  }

  return (
    <mesh castShadow position={[0, 1.71, -0.02]}>
      <boxGeometry args={[0.48, 0.16, 0.42]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

function OutfitExtras({ look }: { look: CharacterLook }) {
  if (look.outfitStyle === 'quant') {
    return (
      <>
        <mesh castShadow position={[0, 1.02, 0.18]}>
          <boxGeometry args={[0.28, 0.5, 0.05]} />
          <meshStandardMaterial color="#c4b5fd" roughness={0.6} metalness={0.1} />
        </mesh>
        <mesh castShadow position={[0, 1.22, 0]}>
          <boxGeometry args={[0.54, 0.08, 0.34]} />
          <meshStandardMaterial color="#ddd6fe" roughness={0.75} />
        </mesh>
      </>
    );
  }

  if (look.outfitStyle === 'warrior') {
    return (
      <>
        <mesh castShadow position={[-0.34, 1.18, 0]}>
          <boxGeometry args={[0.18, 0.22, 0.28]} />
          <meshStandardMaterial color="#991b1b" roughness={0.7} />
        </mesh>
        <mesh castShadow position={[0.34, 1.18, 0]}>
          <boxGeometry args={[0.18, 0.22, 0.28]} />
          <meshStandardMaterial color="#991b1b" roughness={0.7} />
        </mesh>
        <mesh castShadow position={[0, 0.88, 0.17]}>
          <boxGeometry args={[0.2, 0.28, 0.05]} />
          <meshStandardMaterial color="#fca5a5" roughness={0.65} />
        </mesh>
      </>
    );
  }

  return null;
}

function ArmorMesh({ look }: { look: CharacterLook }) {
  if (!look.showBronzeArmor && !look.showVaultArmor) return null;
  const color = look.showVaultArmor ? look.accent : '#B45309';
  const metal = look.showVaultArmor ? 0.55 : 0.35;
  return (
    <>
      <mesh castShadow position={[0, 0.98, 0.19]}>
        <boxGeometry args={[0.42, 0.55, 0.08]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={metal} />
      </mesh>
      {look.showVaultArmor ? (
        <mesh castShadow position={[0, 1.08, 0.24]}>
          <boxGeometry args={[0.12, 0.12, 0.04]} />
          <meshStandardMaterial color="#fff7ed" roughness={0.2} metalness={0.8} emissive="#FFB020" emissiveIntensity={0.3} />
        </mesh>
      ) : null}
    </>
  );
}

function SparkleEffect() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 1.2;
  });
  return (
    <group ref={ref} position={[0, 1.35, 0]}>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.55, 0.15 + (i % 2) * 0.2, Math.sin(a) * 0.55]}>
            <octahedronGeometry args={[0.05, 0]} />
            <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={0.6} roughness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
}

export function GameCharacter({ layers, walkingRef, airborneRef, sittingRef: sittingRefProp }: Props) {
  const look = resolveCharacterLook(layers);
  const root = useRef<Group>(null);
  const legLUpper = useRef<Group>(null);
  const legLLower = useRef<Group>(null);
  const legRUpper = useRef<Group>(null);
  const legRLower = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const torso = useRef<Group>(null);
  const localSittingRef = useRef(false);
  const sittingRef = sittingRefProp ?? localSittingRef;

  const partRefs = { legLUpper, legLLower, legRUpper, legRLower, armL, armR, torso, root };

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const sitting = sittingRef.current;
    const walking = walkingRef.current && !airborneRef.current && !sitting;
    const airborne = airborneRef.current && !sitting;
    const swing = walking ? Math.sin(t * 10) * 0.42 : 0;
    const bob = walking ? Math.abs(Math.sin(t * 10)) * 0.04 : 0;

    if (sitting) {
      applyPose(partRefs, SIT);
      return;
    }

    applyPose(partRefs, STAND);
    if (root.current) root.current.position.y = bob + (airborne ? 0.08 : 0);
    if (torso.current) torso.current.rotation.x = airborne ? -0.15 : 0;

    if (legLUpper.current) legLUpper.current.rotation.x = airborne ? 0.28 : swing;
    if (legLLower.current) legLLower.current.rotation.x = airborne ? 0.55 : -swing * 0.35;
    if (legRUpper.current) legRUpper.current.rotation.x = airborne ? -0.2 : -swing;
    if (legRLower.current) legRLower.current.rotation.x = airborne ? 0.4 : swing * 0.35;
    if (armL.current) armL.current.rotation.x = airborne ? -0.9 : -swing * 0.6;
    if (armR.current) armR.current.rotation.x = airborne ? -0.9 : swing * 0.6;
  });

  return (
    <group ref={root}>
      <group ref={legLUpper} position={[-0.16, 0.52, 0]}>
        <mesh castShadow position={[0, -0.22, 0]}>
          <boxGeometry args={[0.22, 0.44, 0.24]} />
          <meshStandardMaterial color={look.pants} roughness={0.85} />
        </mesh>
        <group ref={legLLower} position={[0, -0.44, 0]}>
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.2, 0.44, 0.22]} />
            <meshStandardMaterial color={look.pants} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, -0.48, 0.05]}>
            <boxGeometry args={[0.24, 0.12, 0.32]} />
            <meshStandardMaterial color="#111827" roughness={0.6} />
          </mesh>
        </group>
      </group>

      <group ref={legRUpper} position={[0.16, 0.52, 0]}>
        <mesh castShadow position={[0, -0.22, 0]}>
          <boxGeometry args={[0.22, 0.44, 0.24]} />
          <meshStandardMaterial color={look.pants} roughness={0.85} />
        </mesh>
        <group ref={legRLower} position={[0, -0.44, 0]}>
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.2, 0.44, 0.22]} />
            <meshStandardMaterial color={look.pants} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, -0.48, 0.05]}>
            <boxGeometry args={[0.24, 0.12, 0.32]} />
            <meshStandardMaterial color="#111827" roughness={0.6} />
          </mesh>
        </group>
      </group>

      <group ref={torso} position={[0, 0.08, 0]}>
        <mesh castShadow position={[0, 0.98, 0]}>
          <boxGeometry args={[0.52, 0.75, 0.32]} />
          <meshStandardMaterial color={look.outfit} roughness={0.7} metalness={0.05} />
        </mesh>

        <OutfitExtras look={look} />
        <ArmorMesh look={look} />

        <group ref={armL} position={[-0.36, 1.03, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.65, 0.16]} />
            <meshStandardMaterial color={look.outfit} roughness={0.75} />
          </mesh>
        </group>
        <group ref={armR} position={[0.36, 1.03, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.65, 0.16]} />
            <meshStandardMaterial color={look.outfit} roughness={0.75} />
          </mesh>
        </group>

        <mesh castShadow position={[0, 1.55, 0]}>
          <sphereGeometry args={[0.24, 16, 16]} />
          <meshStandardMaterial color={look.skin} roughness={0.9} />
        </mesh>

        <HairMesh look={look} />

        <mesh castShadow position={[0, 1.55, 0.2]}>
          <boxGeometry args={[0.08, 0.06, 0.04]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>

        {look.showGlasses ? (
          <group position={[0, 1.56, 0.21]}>
            <mesh position={[-0.07, 0, 0]}>
              <boxGeometry args={[0.09, 0.05, 0.02]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0.07, 0, 0]}>
              <boxGeometry args={[0.09, 0.05, 0.02]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.04, 0.02, 0.02]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          </group>
        ) : null}
      </group>

      {look.showSparkle ? <SparkleEffect /> : null}
    </group>
  );
}
