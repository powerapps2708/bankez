import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CharacterRenderer } from '@/components/character/CharacterRenderer';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
import { equipCosmetic, fetchLocker, purchaseCosmetic } from '@/services/characterService';
import { useAuthStore } from '@/stores/authStore';
import type { LockerItem } from '@/types';

function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const RARITY_COLOR: Record<string, string> = {
  common: colors.textSecondary,
  uncommon: colors.neonCyan,
  rare: '#A78BFA',
  epic: colors.rewardGold,
};

export default function LockerScreen() {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchLocker>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('hair');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const locker = await fetchLocker(token);
      setData(locker);
      const cats = Object.keys(locker.categories);
      if (cats.length && !cats.includes(category)) setCategory(cats[0]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleEquip(item: LockerItem) {
    if (!token || !item.owned) return;
    setBusyId(item.id);
    try {
      const result = await equipCosmetic(token, item.id);
      setData((prev) =>
        prev
          ? {
              ...prev,
              equippedLayers: result.equippedLayers,
              items: prev.items.map((i) => ({
                ...i,
                equipped:
                  i.category === item.category
                    ? i.id === item.id
                    : i.equipped,
              })),
              categories: Object.fromEntries(
                Object.entries(prev.categories).map(([k, items]) => [
                  k,
                  items.map((i) => ({
                    ...i,
                    equipped:
                      i.category === item.category ? i.id === item.id : i.equipped,
                  })),
                ]),
              ),
            }
          : prev,
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handlePurchase(item: LockerItem) {
    if (!token || !item.purchasable || !item.coinPrice) return;
    setBusyId(item.id);
    try {
      const result = await purchaseCosmetic(token, item.id, randomUuid());
      await load();
      setData((prev) => (prev ? { ...prev, coins: result.coinsRemaining } : prev));
    } finally {
      setBusyId(null);
    }
  }

  const items = data?.categories[category] ?? [];

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← BACK</Text>
        </Pressable>

        <Text style={styles.title}>MY LOCKER</Text>
        <Text style={styles.sub}>Customize your character with earned coins</Text>

        {loading || !data ? (
          <ActivityIndicator color={colors.neonCyan} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.previewCard}>
              <CharacterRenderer layers={data.equippedLayers} size="lg" />
              <Text style={styles.coins}>🪙 {data.coins} coins</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
              {Object.keys(data.categories).map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.tab, category === cat && styles.tabActive]}
                >
                  <Text style={[styles.tabText, category === cat && styles.tabTextActive]}>
                    {cat.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.grid}>
              {items.map((item) => (
                <View key={item.id} style={[styles.itemCard, item.equipped && styles.itemEquipped]}>
                  <Text style={[styles.rarity, { color: RARITY_COLOR[item.rarity] ?? colors.textMuted }]}>
                    {item.rarity.toUpperCase()}
                  </Text>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {item.equipped ? <Text style={styles.equippedTag}>EQUIPPED</Text> : null}
                  {item.purchasable ? (
                    <Button
                      title={`BUY ${item.coinPrice} 🪙`}
                      variant="secondary"
                      disabled={busyId === item.id || (data.coins < (item.coinPrice ?? 0))}
                      onPress={() => void handlePurchase(item)}
                    />
                  ) : item.owned ? (
                    <Button
                      title={item.equipped ? 'EQUIPPED' : 'EQUIP'}
                      variant={item.equipped ? 'ghost' : 'primary'}
                      disabled={item.equipped || busyId === item.id}
                      onPress={() => void handleEquip(item)}
                    />
                  ) : (
                    <Text style={styles.locked}>Locked</Text>
                  )}
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, gap: 16, paddingBottom: 40 },
  back: { color: colors.neonCyan, fontWeight: '700' },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: 1 },
  sub: { color: colors.textSecondary, fontWeight: '600' },
  previewCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  coins: { color: colors.rewardGold, fontWeight: '900', fontSize: 18 },
  tabs: { flexGrow: 0 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  tabActive: { borderColor: colors.neonCyan, backgroundColor: 'rgba(6,182,212,0.15)' },
  tabText: { color: colors.textMuted, fontWeight: '800', fontSize: 11 },
  tabTextActive: { color: colors.neonCyan },
  grid: { gap: 12 },
  itemCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  itemEquipped: { borderColor: colors.rewardGold },
  rarity: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  itemName: { color: colors.textPrimary, fontWeight: '800', fontSize: 16 },
  equippedTag: { color: colors.rewardGold, fontWeight: '800', fontSize: 12 },
  locked: { color: colors.textMuted, fontWeight: '600' },
});
