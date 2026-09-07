import { BuildingBillboard } from '@/components/world3d/BuildingBillboard';
import {
  floorTint,
  interiorFootprintCenter,
  isTileFloorItem,
  TILE,
} from '@/components/interior3d/interiorCoords';
import type { InteriorPlacement } from '@/types';

type Props = {
  placement: InteriorPlacement;
  gridWidth: number;
  gridHeight: number;
  ghost?: boolean;
  ghostValid?: boolean;
  onPress?: () => void;
};

function FloorPatch({
  w,
  d,
  slug,
  ghost,
}: {
  w: number;
  d: number;
  slug: string;
  ghost?: boolean;
}) {
  const color = floorTint(slug);
  return (
    <mesh receiveShadow position={[0, 0.025, 0]}>
      <boxGeometry args={[w * 0.96, 0.05, d * 0.96]} />
      <meshStandardMaterial
        color={color}
        roughness={slug.includes('marble') ? 0.28 : 0.88}
        metalness={slug.includes('marble') ? 0.12 : 0}
        transparent={Boolean(ghost)}
        opacity={ghost ? 0.5 : 1}
      />
    </mesh>
  );
}

export function InteriorFurnitureMesh({
  placement,
  gridWidth,
  gridHeight,
  ghost,
  ghostValid,
  onPress,
}: Props) {
  const { item } = placement;
  const w = item.width * TILE;
  const d = item.height * TILE;
  const [cx, cz] = interiorFootprintCenter(
    placement.gridX,
    placement.gridY,
    item.width,
    item.height,
    gridWidth,
    gridHeight,
  );

  const isFloor = isTileFloorItem(item.slug, item.category);
  const isFlatRug = item.category === 'floor' && !isFloor;
  const lift = item.category === 'light' && item.slug.includes('chandelier') ? 2.2 : 0;

  return (
    <group
      position={[cx, lift, cz]}
      onPointerDown={(e: { stopPropagation: () => void }) => {
        if (ghost) return;
        e.stopPropagation();
        onPress?.();
      }}
    >
      {ghost ? (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w * 0.96, d * 0.96]} />
          <meshStandardMaterial
            color={ghostValid === false ? '#ef4444' : '#22c55e'}
            transparent
            opacity={0.55}
            emissive={ghostValid === false ? '#ef4444' : '#22c55e'}
            emissiveIntensity={0.45}
          />
        </mesh>
      ) : null}

      {isFloor ? (
        <FloorPatch w={w} d={d} slug={item.slug} ghost={ghost} />
      ) : isFlatRug ? (
        <>
          <FloorPatch w={w} d={d} slug={item.slug} ghost={ghost} />
          {!ghost ? (
            <BuildingBillboard assetKey={item.assetKey} width={w} depth={d} ghost={ghost} />
          ) : null}
        </>
      ) : (
        <BuildingBillboard assetKey={item.assetKey} width={w} depth={d} ghost={ghost} />
      )}
    </group>
  );
}

export function interiorGhostPlacement(
  item: InteriorPlacement['item'],
  gridX: number,
  gridY: number,
): InteriorPlacement {
  return {
    id: 'ghost',
    itemId: 'ghost',
    gridX,
    gridY,
    rotation: 0,
    item,
  };
}
