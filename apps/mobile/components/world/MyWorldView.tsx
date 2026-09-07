import { LinearGradient } from 'expo-linear-gradient';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CharacterRenderer } from '@/components/character/CharacterRenderer';
import { Button } from '@/components/ui/Button';
import { BuildingImage, WorldTileImage } from '@/components/world/WorldTileImage';
import { tileForBuilding } from '@/constants/worldAssets';
import { isArenaCell } from '@/utils/worldZones';
import { colors, gradients } from '@/constants/colors';
import type { BuildingCatalogItem, InteriorPlacement, MyWorldData, WorldPlacement } from '@/types';

const CELL = 56;
const INTERIOR_CELL = 68;
export const WORLD_CELL = CELL;

type GridProps = {
  gridWidth: number;
  gridHeight: number;
  placements: WorldPlacement[];
  character: MyWorldData['character'];
  isOwner: boolean;
  buildMode: boolean;
  selectedBuilding: BuildingCatalogItem | null;
  playerPos?: { x: number; y: number };
  highlightArena?: boolean;
  onCellPress: (x: number, y: number) => void;
  onPlacementPress?: (placement: WorldPlacement) => void;
  onPlacementLongPress?: (placement: WorldPlacement) => void;
};

function surfaceAt(x: number, y: number, placements: WorldPlacement[]) {
  const floor = placements.find(
    (p) =>
      p.building.category === 'path' &&
      x >= p.gridX &&
      x < p.gridX + p.building.width &&
      y >= p.gridY &&
      y < p.gridY + p.building.height,
  );
  if (floor) return tileForBuilding(floor.building.slug, floor.building.category);
  return 'grass' as const;
}

export function WorldGrid({
  gridWidth,
  gridHeight,
  placements,
  character,
  isOwner,
  buildMode,
  playerPos,
  highlightArena,
  onCellPress,
  onPlacementPress,
  onPlacementLongPress,
}: GridProps) {
  const isEmpty = placements.length === 0;

  return (
    <View style={styles.gridOuter}>
      <View style={[styles.gridWrap, { width: gridWidth * CELL, height: gridHeight * CELL }]}>
        {Array.from({ length: gridHeight }).map((_, y) =>
          Array.from({ length: gridWidth }).map((__, x) => {
            const placement = placements.find(
              (p) =>
                x >= p.gridX &&
                x < p.gridX + p.building.width &&
                y >= p.gridY &&
                y < p.gridY + p.building.height,
            );
            const isPathTile = placement?.building.category === 'path';

            return (
              <Pressable
                key={`${x}-${y}`}
                onPress={() => {
                  if (buildMode) onCellPress(x, y);
                  else if (placement && placement.gridX === x && placement.gridY === y && !isPathTile) {
                    onPlacementPress?.(placement);
                  }
                }}
                onLongPress={() => buildMode && placement && placement.gridX === x && placement.gridY === y && onPlacementLongPress?.(placement)}
                style={[
                  styles.cell,
                  { left: x * CELL, top: y * CELL, width: CELL, height: CELL },
                  buildMode && !placement && styles.previewCell,
                  highlightArena && isArenaCell(x, y, gridWidth, gridHeight) && styles.arenaCell,
                ]}
              >
                <WorldTileImage surface={surfaceAt(x, y, placements)} size={CELL} />
              </Pressable>
            );
          }),
        )}

        {placements
          .filter((p) => p.building.category !== 'path')
          .map((placement) => (
            <Pressable
              key={placement.id}
              onPress={() => !buildMode && onPlacementPress?.(placement)}
              onLongPress={() => buildMode && onPlacementLongPress?.(placement)}
              style={[
                styles.buildingLayer,
                {
                  left: placement.gridX * CELL,
                  top: placement.gridY * CELL,
                  width: placement.building.width * CELL,
                  height: placement.building.height * CELL,
                },
              ]}
            >
              <BuildingImage
                assetKey={placement.building.assetKey}
                width={placement.building.width * CELL}
                height={placement.building.height * CELL}
                showEnterHint={Boolean(placement.building.hasInterior && !buildMode)}
              />
            </Pressable>
          ))}

        {character && playerPos ? (
          <View
            style={[
              styles.playerLayer,
              {
                left: playerPos.x * CELL + CELL / 2 - 28,
                top: playerPos.y * CELL + CELL / 2 - 48,
              },
            ]}
          >
            <CharacterRenderer
              layers={{
                faceId: character.faceId,
                hairId: character.hairId,
                outfitId: character.outfitId,
                armorId: character.armorId,
                accessoryIds: character.accessoryIds,
                effectId: character.effectId,
                frameId: character.frameId,
              }}
              size="sm"
            />
          </View>
        ) : null}

        {isEmpty && !buildMode ? (
          <View style={styles.emptyOverlay}>
            <Text style={styles.emptyTitle}>Your world is ready</Text>
            <Text style={styles.emptySub}>
              Tap BUILD + to buy houses, shops, gardens & decor with coins you earn from playing.
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

type InteriorGridProps = {
  gridWidth: number;
  gridHeight: number;
  placements: InteriorPlacement[];
  buildMode: boolean;
  selectedItem: BuildingCatalogItem | null;
  onCellPress: (x: number, y: number) => void;
  onPlacementLongPress?: (placement: InteriorPlacement) => void;
};

export function InteriorGrid({
  gridWidth,
  gridHeight,
  placements,
  buildMode,
  onCellPress,
  onPlacementLongPress,
}: InteriorGridProps) {
  const cell = INTERIOR_CELL;
  return (
    <View style={styles.interiorStage}>
      <View style={styles.interiorWallBack} />
      <View style={styles.interiorWallLeft} />
      <View style={styles.interiorWallRight} />
      <View
        style={[
          styles.gridWrap,
          styles.gridWrapInterior,
          styles.interiorFloor,
          {
            width: gridWidth * cell,
            height: gridHeight * cell,
            transform: [{ perspective: 900 }, { rotateX: '8deg' }],
          },
        ]}
      >
        {Array.from({ length: gridHeight }).map((_, y) =>
          Array.from({ length: gridWidth }).map((__, x) => {
            const placement = placements.find(
              (p) =>
                x >= p.gridX &&
                x < p.gridX + p.item.width &&
                y >= p.gridY &&
                y < p.gridY + p.item.height,
            );
            const isOrigin = placement && placement.gridX === x && placement.gridY === y;
            const isFloor = placement?.item.category === 'floor';
            const isTileOnlyFloor =
              isFloor &&
              (placement.item.slug.includes('marble') || placement.item.slug.includes('wood'));

            return (
              <Pressable
                key={`${x}-${y}`}
                onPress={() => buildMode && onCellPress(x, y)}
                onLongPress={() => placement && isOrigin && onPlacementLongPress?.(placement)}
                style={[
                  styles.cell,
                  styles.interiorCell,
                  { left: x * cell, top: y * cell, width: cell, height: cell },
                  buildMode && !placement && styles.previewCell,
                ]}
              >
                <WorldTileImage
                  surface={
                    isFloor && placement
                      ? tileForBuilding(placement.item.slug, placement.item.category)
                      : 'wood'
                  }
                  size={cell}
                />
                {isOrigin && placement && !isTileOnlyFloor ? (
                  <View style={styles.interiorItemShadow}>
                    <BuildingImage
                      assetKey={placement.item.assetKey}
                      width={placement.item.width * cell}
                      height={placement.item.height * cell}
                    />
                  </View>
                ) : null}
              </Pressable>
            );
          }),
        )}
      </View>
    </View>
  );
}

type CatalogProps = {
  visible: boolean;
  catalog: BuildingCatalogItem[];
  coins: number;
  selectedId: string | null;
  onSelect: (item: BuildingCatalogItem) => void;
  onClose: () => void;
  mode?: 'outdoor' | 'interior';
  shopZone?: 'land' | 'arena';
  onShopZoneChange?: (zone: 'land' | 'arena') => void;
};

const RARITY_COLOR: Record<string, string> = {
  common: colors.textSecondary,
  uncommon: colors.neonCyan,
  rare: '#A78BFA',
  epic: colors.rewardGold,
  legendary: '#F472B6',
};

export function BuildCatalogSheet({
  visible,
  catalog,
  coins,
  selectedId,
  onSelect,
  onClose,
  mode = 'outdoor',
  shopZone = 'land',
  onShopZoneChange,
}: CatalogProps) {
  const filtered = catalog.filter((c) => {
    if (mode === 'interior') return c.zone === 'interior';
    return shopZone === 'arena' ? c.zone === 'arena' : c.zone === 'land';
  });
  const categories = [...new Set(filtered.map((c) => c.categoryLabel ?? c.category))];
  const title = mode === 'interior' ? 'INTERIOR SHOP' : shopZone === 'arena' ? 'ARENA SHOP' : 'WORLD SHOP';
  const placeHint =
    mode === 'interior'
      ? 'Buy → tap floor inside building'
      : shopZone === 'arena'
        ? 'Buy → tap orange arena corner (bottom-right)'
        : 'Buy → tap anywhere on your land';

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.sheetTitle}>✨ {title}</Text>
          <Text style={styles.sheetCoins}>🪙 {coins} coins · {placeHint}</Text>
          {mode === 'outdoor' && onShopZoneChange ? (
            <View style={styles.zoneTabs}>
              <Pressable
                style={[styles.zoneTab, shopZone === 'land' && styles.zoneTabActive]}
                onPress={() => onShopZoneChange('land')}
              >
                <Text style={styles.zoneTabText}>🌍 LAND</Text>
              </Pressable>
              <Pressable
                style={[styles.zoneTab, shopZone === 'arena' && styles.zoneTabActive]}
                onPress={() => onShopZoneChange('arena')}
              >
                <Text style={styles.zoneTabText}>🏟 ARENA</Text>
              </Pressable>
            </View>
          ) : null}
          <ScrollView style={{ maxHeight: 360 }}>
            {categories.map((cat) => (
              <View key={cat} style={styles.catBlock}>
                <Text style={styles.catLabel}>{cat.toUpperCase()}</Text>
                {filtered
                  .filter((c) => (c.categoryLabel ?? c.category) === cat)
                  .map((item) => {
                    const canAfford = item.coinPrice === 0 || coins >= item.coinPrice;
                    const active = selectedId === item.id;
                    const disabled = !item.unlocked || item.isProtected || (item.coinPrice > 0 && !canAfford);
                    return (
                      <Pressable
                        key={item.id}
                        disabled={disabled}
                        onPress={() => onSelect(item)}
                        style={[
                          styles.catalogRow,
                          active && styles.catalogRowActive,
                          !item.unlocked && styles.catalogLocked,
                          disabled && !item.unlocked ? null : disabled ? styles.catalogDisabled : null,
                        ]}
                      >
                        <Text style={styles.catalogEmoji}>{item.emoji}</Text>
                        <View style={styles.catalogMeta}>
                          <View style={styles.nameRow}>
                            <Text style={styles.catalogName}>{item.name}</Text>
                            {item.rarity ? (
                              <Text style={[styles.rarityTag, { color: RARITY_COLOR[item.rarity] ?? colors.textMuted }]}>
                                {item.rarity.toUpperCase()}
                              </Text>
                            ) : null}
                          </View>
                          {item.description ? (
                            <Text style={styles.catalogDesc} numberOfLines={2}>
                              {item.description}
                            </Text>
                          ) : null}
                          <Text style={styles.catalogSub}>
                            {item.isProtected
                              ? 'Protected · already in your world'
                              : !item.unlocked
                                ? `Lv.${item.unlockLevel} required`
                                : item.coinPrice === 0
                                  ? 'FREE'
                                  : `${item.coinPrice} 🪙`}
                          </Text>
                        </View>
                        {item.isProtected ? (
                          <Text style={styles.protectedTag}>🔒</Text>
                        ) : item.unlocked && item.coinPrice > 0 && !canAfford ? (
                          <Text style={styles.needCoins}>+{item.coinPrice - coins}</Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
              </View>
            ))}
          </ScrollView>
          <Button title="DONE" variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ShowcaseSheet({
  visible,
  world,
  onClose,
  onCopyLink,
}: {
  visible: boolean;
  world: MyWorldData;
  onClose: () => void;
  onCopyLink: () => void;
}) {
  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.sheetTitle}>SHARE WITH FRIENDS</Text>
          <Text style={styles.sheetSub}>
            Give friends your visit code so they can explore your world. Just visiting — no questions here.
          </Text>
          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>VISIT CODE</Text>
            <Text style={styles.codeValue} selectable>
              {world.owner.id}
            </Text>
            <Text style={styles.codeHint}>
              {world.owner.displayName} · Lv.{world.owner.level} · 🏠 {world.stats.buildingCount} items
            </Text>
          </View>
          <Button title="COPY VISIT CODE" onPress={onCopyLink} />
          <Button title="CLOSE" variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function MyWorldHeader({ world }: { world: MyWorldData }) {
  return (
    <LinearGradient colors={[...gradients.home]} style={headerStyles.wrap}>
      <Text style={headerStyles.title}>
        {world.isOwner ? 'MY WORLD' : `${world.owner.displayName.toUpperCase()}'S WORLD`}
      </Text>
      <Text style={headerStyles.land}>
        {world.land.label} · Tier {world.land.tier}
      </Text>
      <Text style={headerStyles.meta}>
        Lv.{world.owner.level} · 🔥 {world.owner.streak} · 🏠 {world.stats.buildingCount} items
      </Text>
      <Text style={headerStyles.reward}>Buy & decorate with coins — your reward space, no questions</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gridOuter: { alignItems: 'center', paddingVertical: 8 },
  gridWrap: {
    position: 'relative',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(34,197,94,0.35)',
    overflow: 'visible',
    backgroundColor: '#2d5a3d',
  },
  gridWrapInterior: { borderColor: colors.cardBorder, overflow: 'hidden' },
  interiorStage: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
    position: 'relative',
  },
  interiorWallBack: {
    position: 'absolute',
    top: 0,
    left: '8%',
    right: '8%',
    height: '55%',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: '#3d2b1f',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  interiorWallLeft: {
    position: 'absolute',
    top: '12%',
    left: '4%',
    width: 18,
    height: '62%',
    backgroundColor: '#2a1f18',
    borderRadius: 8,
  },
  interiorWallRight: {
    position: 'absolute',
    top: '12%',
    right: '4%',
    width: 18,
    height: '62%',
    backgroundColor: '#2a1f18',
    borderRadius: 8,
  },
  interiorFloor: {
    marginTop: 28,
    borderColor: 'rgba(251,191,36,0.35)',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  interiorCell: { borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  interiorItemShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  cell: { position: 'absolute', overflow: 'hidden' },
  buildingLayer: { position: 'absolute', zIndex: 2, alignItems: 'center', justifyContent: 'flex-end' },
  playerLayer: { position: 'absolute', zIndex: 8, width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  previewCell: { borderWidth: 2, borderColor: 'rgba(6,182,212,0.55)', borderStyle: 'dashed' },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
    zIndex: 4,
  },
  emptyTitle: { color: colors.textPrimary, fontWeight: '900', fontSize: 16, textAlign: 'center' },
  emptySub: { color: colors.textSecondary, fontWeight: '600', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    maxHeight: '75%',
  },
  sheetTitle: { color: colors.textPrimary, fontWeight: '900', fontSize: 18, letterSpacing: 1 },
  sheetCoins: { color: colors.rewardGold, fontWeight: '800' },
  sheetSub: { color: colors.textSecondary, fontWeight: '600', fontSize: 13, lineHeight: 18 },
  catBlock: { gap: 8, marginBottom: 12 },
  catLabel: { color: colors.textMuted, fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  catalogRowActive: { borderColor: colors.neonCyan, backgroundColor: 'rgba(6,182,212,0.1)' },
  catalogLocked: { opacity: 0.45 },
  catalogDisabled: { opacity: 0.55 },
  catalogEmoji: { fontSize: 28 },
  catalogMeta: { flex: 1 },
  catalogName: { color: colors.textPrimary, fontWeight: '800' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  rarityTag: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  catalogDesc: { color: colors.textMuted, fontSize: 11, marginTop: 2, lineHeight: 15 },
  zoneTabs: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  zoneTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  zoneTabActive: { borderColor: colors.neonCyan, backgroundColor: 'rgba(6,182,212,0.12)' },
  zoneTabText: { color: colors.textPrimary, fontWeight: '800', fontSize: 12 },
  arenaCell: { backgroundColor: 'rgba(251,146,60,0.22)', borderColor: 'rgba(251,146,60,0.5)' },
  catalogSub: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  needCoins: { color: colors.errorSoft, fontSize: 11, fontWeight: '700' },
  protectedTag: { fontSize: 16 },
  codeBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  codeLabel: { color: colors.textMuted, fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  codeValue: { color: colors.neonCyan, fontWeight: '700', fontSize: 12 },
  codeHint: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
});

const headerStyles = StyleSheet.create({
  wrap: { padding: 16, borderRadius: 16, gap: 4, borderWidth: 1, borderColor: colors.cardBorder },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  land: { color: colors.worldPurple, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontWeight: '600', fontSize: 13 },
  reward: { color: colors.neonCyan, fontWeight: '600', fontSize: 12, marginTop: 4 },
});
