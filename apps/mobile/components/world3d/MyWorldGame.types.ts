import type { BuildingCatalogItem, MyWorldData, WorldPlacement } from '@/types';

export type MyWorldGameProps = {
  world: MyWorldData;
  buildMode: boolean;
  selectedBuilding: BuildingCatalogItem | null;
  onPlaceAt: (x: number, y: number, rotation?: number) => void;
  onPlacementPress?: (p: WorldPlacement) => void;
  onPlacementLongPress?: (p: WorldPlacement) => void;
  onOpenBuild: () => void;
  onOpenPractice?: () => void;
  onOpenShowcase?: () => void;
  onExit: () => void;
  movingPlacementId?: string | null;
  coinAnimateFrom?: number | null;
};
