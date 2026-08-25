/** Semantic placement tags for smart build constraints (Phase 3+). */
export type PlacementTag =
  | 'LargeStructure'
  | 'SmallDecoration'
  | 'BuildingCompatible'
  | 'GardenCompatible'
  | 'WaterCompatible'
  | 'PathCompatible'
  | 'Roadside';

export function placementTagsForItem(item: {
  category: string;
  slug: string;
  width: number;
  height: number;
}): PlacementTag[] {
  const tags = new Set<PlacementTag>();
  const area = item.width * item.height;

  if (area >= 4 || ['house', 'shop', 'landmark', 'trophy', 'arena'].includes(item.category)) {
    tags.add('LargeStructure');
  } else {
    tags.add('SmallDecoration');
  }

  switch (item.category) {
    case 'house':
    case 'landmark':
    case 'trophy':
      tags.add('BuildingCompatible');
      break;
    case 'shop':
      tags.add('BuildingCompatible');
      tags.add('Roadside');
      break;
    case 'path':
      tags.add('PathCompatible');
      tags.add('Roadside');
      break;
    case 'garden':
    case 'decoration':
      tags.add('GardenCompatible');
      break;
    case 'pet':
    case 'npc':
      tags.add('GardenCompatible');
      tags.add('SmallDecoration');
      break;
    case 'arena':
      tags.add('LargeStructure');
      tags.add('Roadside');
      break;
    default:
      break;
  }

  if (item.slug.includes('pool') || item.slug.includes('fountain') || item.category === 'water') {
    tags.add('WaterCompatible');
  }

  return [...tags];
}

export const CATEGORY_LABELS: Record<string, string> = {
  house: 'Buildings',
  shop: 'Shops',
  tent: 'Tents',
  decoration: 'Decoration',
  path: 'Paths',
  garden: 'Nature',
  pet: 'Pets',
  landmark: 'Landmarks',
  trophy: 'Special',
  arena: 'Arena',
  floor: 'Floors',
  furniture: 'Furniture',
  light: 'Lighting',
  art: 'Art',
  npc: 'NPCs',
};
