import { QUIZ_X, QUIZ_Z } from '@/components/world3d/game/PlayerController';

export function QuizStation() {
  return (
    <group position={[QUIZ_X, 0, QUIZ_Z]}>
      <mesh castShadow position={[0, 0.75, 0]}>
        <boxGeometry args={[1.6, 1.5, 0.35]} />
        <meshStandardMaterial color="#6366f1" roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.35} />
      </mesh>
      <mesh castShadow position={[0, 0.55, 0.2]}>
        <boxGeometry args={[1.1, 0.35, 0.05]} />
        <meshStandardMaterial color="#eef2ff" emissive="#818cf8" emissiveIntensity={0.2} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[1.8, 24]} />
        <meshStandardMaterial color="#a5b4fc" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}
