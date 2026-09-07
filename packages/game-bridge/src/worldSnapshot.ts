import type { BuildingCatalogItem, MyWorldData } from '@bankez/shared-types';
import {
  UNITY_BRIDGE_VERSION,
  UNITY_TILE_SIZE,
  type UnityCharacterLoadout,
  type UnityPlacement,
  type UnityWorldSnapshot,
} from './messages';

export type UnitySnapshotOptions = {
  apiBaseUrl: string;
  authToken: string;
  buildMode?: boolean;
  selectedBuilding?: BuildingCatalogItem | null;
};

function toCharacterLoadout(
  layers: MyWorldData['character'],
): UnityCharacterLoadout | null {
  if (!layers) return null;
  return {
    faceId: layers.faceId,
    hairId: layers.hairId,
    outfitId: layers.outfitId,
    armorId: layers.armorId,
    accessoryIds: layers.accessoryIds,
    effectId: layers.effectId,
    frameId: layers.frameId,
  };
}

function toUnityPlacement(
  placement: MyWorldData['landPlacements'][number],
): UnityPlacement {
  return {
    id: placement.id,
    slug: placement.building.slug,
    assetKey: placement.building.assetKey,
    modelGlb: placement.building.modelGlb,
    gridX: placement.gridX,
    gridY: placement.gridY,
    rotation: placement.rotation,
    width: placement.building.width,
    height: placement.building.height,
    hasInterior: Boolean(placement.building.hasInterior),
  };
}

export function toUnityWorldSnapshot(
  world: MyWorldData,
  options: UnitySnapshotOptions,
): UnityWorldSnapshot {
  const selected = options.selectedBuilding ?? null;
  const allPlacements = [
    ...world.landPlacements.map(toUnityPlacement),
    ...(world.arenaPlacements ?? []).map(toUnityPlacement),
  ];

  return {
    version: UNITY_BRIDGE_VERSION,
    apiBaseUrl: options.apiBaseUrl,
    authToken: options.authToken,
    isOwner: world.isOwner,
    owner: {
      id: world.owner.id,
      displayName: world.owner.displayName,
      level: world.owner.level,
      streak: world.owner.streak,
    },
    land: {
      tier: world.land.tier,
      label: world.land.label,
      gridWidth: world.land.gridWidth,
      gridHeight: world.land.gridHeight,
      tileSize: UNITY_TILE_SIZE,
    },
    coins: world.coins ?? 0,
    character: toCharacterLoadout(world.character),
    placements: allPlacements,
    buildMode: options.buildMode ?? false,
    selectedBuilding: selected
      ? {
          id: selected.id,
          slug: selected.slug,
          assetKey: selected.assetKey,
          width: selected.width,
          height: selected.height,
          coinPrice: selected.coinPrice,
        }
      : null,
  };
}
