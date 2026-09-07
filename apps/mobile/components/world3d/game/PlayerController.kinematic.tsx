import { useFrame, useThree } from '@/lib/r3f';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GameCharacter } from '@/components/world3d/GameCharacter';
import { characterLookKey } from '@/components/world3d/characterStyles';
import {
  TILE,
  buildingBoxes,
  collidesCircleRect,
  findSafeSpawnWorld,
  PLAYER_RADIUS,
} from '@/components/world3d/worldCoords';
import type { GameRefs } from '@/components/world3d/game/gameState';
import type { MyWorldData, WorldPlacement } from '@/types';

const GRAVITY = -24;
const JUMP_V = 8;
const WALK_SPEED = 6;
const SPRINT_SPEED = 10.5;
const ACCEL = 32;
const AIR_CONTROL = 0.35;
const CHARACTER_SCALE = 1.15;
const PLAYER_COLLISION_R = PLAYER_RADIUS * CHARACTER_SCALE;
const QUIZ_X = -4;
const QUIZ_Z = -3;

type Props = {
  world: MyWorldData;
  refs: React.MutableRefObject<GameRefs>;
  onNearEnterChange: (p: WorldPlacement | null) => void;
  onNearQuizChange: (near: boolean) => void;
};

export function PlayerControllerKinematic({ world, refs, onNearEnterChange, onNearQuizChange }: Props) {
  const group = useRef<THREE.Group>(null);
  const walkingRef = useRef(false);
  const airborneRef = useRef(false);
  const sittingRef = useRef(false);
  const lastEnterId = useRef<string | null>(null);
  const lastQuizNear = useRef(false);
  const { camera } = useThree();
  const lookKey = characterLookKey(world.character);

  const gridWidth = world.land.gridWidth;
  const gridHeight = world.land.gridHeight;
  const boxes = useRef(buildingBoxes([...world.landPlacements, ...(world.arenaPlacements ?? [])], gridWidth, gridHeight));

  useEffect(() => {
    boxes.current = buildingBoxes([...world.landPlacements, ...(world.arenaPlacements ?? [])], gridWidth, gridHeight);
  }, [world.landPlacements, world.arenaPlacements, gridWidth, gridHeight]);

  useEffect(() => {
    const [x, z] = findSafeSpawnWorld([...world.landPlacements, ...(world.arenaPlacements ?? [])], gridWidth, gridHeight);
    refs.current.playerPos.set(x, 0, z);
    refs.current.playerVel.set(0, 0, 0);
  }, [gridWidth, gridHeight, refs, world.landPlacements, world.arenaPlacements]);

  useFrame((_, delta) => {
    const g = refs.current;
    const input = g.input;
    const dt = Math.min(delta, 0.05);
    const exploring = g.mode === 'explore';

    const halfW = (gridWidth * TILE) / 2 - 0.6;
    const halfH = (gridHeight * TILE) / 2 - 0.6;

    if (g.sitting && exploring && (Math.abs(input.forward) > 0.2 || Math.abs(input.strafe) > 0.2)) {
      g.sitting = false;
    }

    if (g.grounded && input.jumpQueued && g.sitting) {
      g.sitting = false;
    }

    if (exploring && !g.sitting) {
      const speed = input.sprint && !g.sitting ? SPRINT_SPEED : WALK_SPEED;
      g.sprinting = input.sprint && !g.sitting && (input.forward !== 0 || input.strafe !== 0);

      const yaw = g.cameraYaw;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      const wishX = (input.strafe * cos + input.forward * sin) * speed;
      const wishZ = (input.forward * cos - input.strafe * sin) * speed;

      const accel = g.grounded ? ACCEL : ACCEL * AIR_CONTROL;
      g.playerVel.x = THREE.MathUtils.lerp(g.playerVel.x, wishX, 1 - Math.exp(-accel * dt));
      g.playerVel.z = THREE.MathUtils.lerp(g.playerVel.z, wishZ, 1 - Math.exp(-accel * dt));

      if (input.forward === 0 && input.strafe === 0) {
        g.playerVel.x = THREE.MathUtils.lerp(g.playerVel.x, 0, 1 - Math.exp(-10 * dt));
        g.playerVel.z = THREE.MathUtils.lerp(g.playerVel.z, 0, 1 - Math.exp(-10 * dt));
      }

      if (g.grounded && input.jumpQueued) {
        g.playerVel.y = JUMP_V;
        g.grounded = false;
        input.jumpQueued = false;
      }

      g.playerVel.y += GRAVITY * dt;
    } else if (g.sitting) {
      g.input.sprint = false;
      g.sprinting = false;
      g.playerVel.x = 0;
      g.playerVel.z = 0;
      g.playerVel.y = 0;
      g.grounded = true;
    } else {
      g.playerVel.x = THREE.MathUtils.lerp(g.playerVel.x, 0, 0.2);
      g.playerVel.z = THREE.MathUtils.lerp(g.playerVel.z, 0, 0.2);
      g.playerVel.y = 0;
      g.grounded = true;
    }

    let nx = g.playerPos.x + g.playerVel.x * dt;
    let nz = g.playerPos.z + g.playerVel.z * dt;
    let ny = g.playerPos.y + g.playerVel.y * dt;

    nx = THREE.MathUtils.clamp(nx, -halfW, halfW);
    nz = THREE.MathUtils.clamp(nz, -halfH, halfH);

    for (const box of boxes.current) {
      if (collidesCircleRect(nx, g.playerPos.z, PLAYER_COLLISION_R, box.minX, box.maxX, box.minZ, box.maxZ)) {
        nx = g.playerPos.x;
        g.playerVel.x = 0;
      }
    }
    for (const box of boxes.current) {
      if (collidesCircleRect(nx, nz, PLAYER_COLLISION_R, box.minX, box.maxX, box.minZ, box.maxZ)) {
        nz = g.playerPos.z;
        g.playerVel.z = 0;
      }
    }

    if (ny <= 0) {
      ny = 0;
      g.playerVel.y = 0;
      g.grounded = true;
    }

    airborneRef.current = !g.grounded || g.playerVel.y > 0.05;
    sittingRef.current = g.sitting;
    g.playerPos.set(nx, ny, nz);

    const horizSpeed = Math.hypot(g.playerVel.x, g.playerVel.z);
    walkingRef.current = horizSpeed > 0.25 && g.grounded && !g.sitting;

    if (horizSpeed > 0.3 && !g.sitting) {
      const targetYaw = Math.atan2(g.playerVel.x, g.playerVel.z);
      if (group.current) {
        group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, targetYaw, 1 - Math.exp(-10 * dt));
      }
    }

    if (group.current) {
      group.current.position.copy(g.playerPos);
    }

    g.cameraYaw += input.cameraDx;
    g.cameraPitch = THREE.MathUtils.clamp(g.cameraPitch + input.cameraDy, 0.12, 1.15);
    input.cameraDx = 0;
    input.cameraDy = 0;

    const dist = g.cameraDistance;
    const camY = 2.2 + g.cameraPitch * 3.5;
    const cx = g.playerPos.x - Math.sin(g.cameraYaw) * Math.cos(g.cameraPitch) * dist;
    const cz = g.playerPos.z - Math.cos(g.cameraYaw) * Math.cos(g.cameraPitch) * dist;
    const cy = g.playerPos.y + camY + Math.sin(g.cameraPitch) * dist * 0.35;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), 1 - Math.exp(-8 * dt));
    camera.lookAt(g.playerPos.x, g.playerPos.y + (g.sitting ? 1.1 : 1.25), g.playerPos.z);

    let nearEnter: WorldPlacement | null = null;
    for (const box of boxes.current) {
      if (!box.placement.building.hasInterior) continue;
      const dx = g.playerPos.x - box.centerX;
      const dz = g.playerPos.z - box.centerZ;
      if (Math.hypot(dx, dz) < 4.8) nearEnter = box.placement;
    }
    g.nearEnter = nearEnter;
    const enterId = nearEnter?.id ?? null;
    if (enterId !== lastEnterId.current) {
      lastEnterId.current = enterId;
      onNearEnterChange(nearEnter);
    }

    const qd = Math.hypot(g.playerPos.x - QUIZ_X, g.playerPos.z - QUIZ_Z);
    const nearQuiz = qd < 2.8;
    g.nearQuiz = nearQuiz;
    if (nearQuiz !== lastQuizNear.current) {
      lastQuizNear.current = nearQuiz;
      onNearQuizChange(nearQuiz);
    }
  });

  return (
    <group ref={group}>
      <group scale={CHARACTER_SCALE}>
        <GameCharacter
          key={lookKey}
          layers={world.character}
          walkingRef={walkingRef}
          airborneRef={airborneRef}
          sittingRef={sittingRef}
        />
      </group>
    </group>
  );
}

export { QUIZ_X, QUIZ_Z };
