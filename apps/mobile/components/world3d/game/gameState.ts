import * as THREE from 'three';
import type { BuildingCatalogItem, WorldPlacement } from '@/types';

export type GameMode = 'explore' | 'place';

export type GameInputState = {
  forward: number;
  strafe: number;
  sprint: boolean;
  jumpQueued: boolean;
  interact: boolean;
  rotatePlace: boolean;
  cancel: boolean;
  cameraDx: number;
  cameraDy: number;
  zoomDelta: number;
};

export type GameRefs = {
  input: GameInputState;
  mode: GameMode;
  cameraYaw: number;
  cameraPitch: number;
  cameraDistance: number;
  placementRotation: number;
  playerPos: THREE.Vector3;
  playerVel: THREE.Vector3;
  grounded: boolean;
  walking: boolean;
  sprinting: boolean;
  sitting: boolean;
  nearEnter: WorldPlacement | null;
  nearQuiz: boolean;
  pointerDown: boolean;
  placePreview: THREE.Vector3 | null;
};

export function createGameRefs(): GameRefs {
  return {
    input: {
      forward: 0,
      strafe: 0,
      sprint: false,
      jumpQueued: false,
      interact: false,
      rotatePlace: false,
      cancel: false,
      cameraDx: 0,
      cameraDy: 0,
      zoomDelta: 0,
    },
    mode: 'explore',
    cameraYaw: 0,
    cameraPitch: 0.35,
    cameraDistance: 7,
    placementRotation: 0,
    playerPos: new THREE.Vector3(0, 0, 0),
    playerVel: new THREE.Vector3(0, 0, 0),
    grounded: true,
    walking: false,
    sprinting: false,
    sitting: false,
    nearEnter: null,
    nearQuiz: false,
    pointerDown: false,
    placePreview: null,
  };
}

export type PlacementSelection = BuildingCatalogItem | null;
