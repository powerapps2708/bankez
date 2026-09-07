/** Grid tile size in world units — must match Unity `WorldSceneController.tileSize`. */
export const UNITY_TILE_SIZE = 2.2;

export const UNITY_BRIDGE_VERSION = 1 as const;

export interface UnityCharacterLoadout {
  faceId?: string;
  hairId?: string;
  outfitId?: string;
  armorId?: string;
  accessoryIds?: string[];
  effectId?: string;
  frameId?: string;
}

export interface UnityPlacement {
  id: string;
  slug: string;
  assetKey: string;
  modelGlb?: string;
  gridX: number;
  gridY: number;
  rotation: number;
  width: number;
  height: number;
  hasInterior: boolean;
}

/** Payload React Native sends to Unity to render MY WORLD. */
export interface UnityWorldSnapshot {
  version: typeof UNITY_BRIDGE_VERSION;
  apiBaseUrl: string;
  authToken: string;
  isOwner: boolean;
  owner: {
    id: string;
    displayName: string;
    level: number;
    streak: number;
  };
  land: {
    tier: number;
    label: string;
    gridWidth: number;
    gridHeight: number;
    tileSize: number;
  };
  coins: number;
  character: UnityCharacterLoadout | null;
  placements: UnityPlacement[];
  buildMode: boolean;
  selectedBuilding: {
    id: string;
    slug: string;
    assetKey: string;
    width: number;
    height: number;
    coinPrice: number;
  } | null;
}

export type RnToUnityMessage =
  | { type: 'LOAD_WORLD'; payload: UnityWorldSnapshot }
  | { type: 'PATCH_WORLD'; payload: Partial<UnityWorldSnapshot> }
  | { type: 'SET_BUILD_MODE';
      buildModeEnabled: boolean;
      selectedBuilding: UnityWorldSnapshot['selectedBuilding'];
    }
  | {
      type: 'SET_TOUCH_INPUT';
      moveForward: number;
      moveStrafe: number;
      lookDx: number;
      lookDy: number;
      runHeld: boolean;
    }
  | {
      type: 'SET_ACTION_INPUT';
      /** One-shot button press from mobile HUD (jump, interact, emote, sit). */
      action: 'jump' | 'interact' | 'emote' | 'sit';
    }
  | { type: 'PAUSE' }
  | { type: 'RESUME' };

export type UnityToRnMessage =
  | { type: 'READY' }
  | { type: 'EXIT' }
  | { type: 'REQUEST_PLACE'; payload: { gridX: number; gridY: number } }
  | { type: 'ENTER_BUILDING'; payload: { layoutId: string } }
  | { type: 'OPEN_PRACTICE' }
  | { type: 'ERROR'; payload: { message: string } };

export function encodeBridgeMessage(message: RnToUnityMessage | UnityToRnMessage): string {
  return JSON.stringify(message);
}

export function decodeBridgeMessage(raw: string): UnityToRnMessage | RnToUnityMessage | null {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed.type !== 'string') return null;

    switch (parsed.type) {
      case 'REQUEST_PLACE':
        return {
          type: 'REQUEST_PLACE',
          payload: {
            gridX: Number(parsed.gridX ?? (parsed.payload as { gridX?: number })?.gridX ?? 0),
            gridY: Number(parsed.gridY ?? (parsed.payload as { gridY?: number })?.gridY ?? 0),
          },
        };
      case 'ENTER_BUILDING':
        return {
          type: 'ENTER_BUILDING',
          payload: {
            layoutId: String(
              parsed.layoutId ?? (parsed.payload as { layoutId?: string })?.layoutId ?? '',
            ),
          },
        };
      case 'ERROR':
        return {
          type: 'ERROR',
          payload: {
            message: String(
              parsed.message ?? (parsed.payload as { message?: string })?.message ?? 'Unity error',
            ),
          },
        };
      default:
        return parsed as UnityToRnMessage | RnToUnityMessage;
    }
  } catch {
    return null;
  }
}
