import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/colors';
import { fetchBookmarks, removeBookmark } from '@/services/bookmarkService';
import { useAuthStore } from '@/stores/authStore';
import type { BookmarkItem } from '@/types';

export default function BookmarksScreen() {
  const token = useAuthStore((s) => s.token);
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const { items: data } = await fetchBookmarks(token, 1, 50);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookmarks');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRemove(questionId: string) {
    if (!token) return;
    await removeBookmark(token, questionId);
    setItems((prev) => prev.filter((b) => b.questionId !== questionId));
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← BACK</Text>
      </Pressable>

      <Text style={styles.title}>BOOKMARKS</Text>
      <Text style={styles.subtitle}>Questions you saved during practice</Text>

      {loading ? (
        <ActivityIndicator color={colors.neonCyan} style={{ marginTop: 24 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>☆</Text>
          <Text style={styles.emptyTitle}>No bookmarks yet</Text>
          <Text style={styles.emptyText}>Tap the star on any practice question to save it here.</Text>
        </View>
      ) : (
        items.map((item) => (
          <View key={item.questionId} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.chip}>{item.question.subject}</Text>
              <Text style={styles.chip}>{item.question.topic}</Text>
              <Pressable onPress={() => void handleRemove(item.questionId)} hitSlop={8}>
                <Text style={styles.remove}>★ Remove</Text>
              </Pressable>
            </View>
            <Text style={styles.question}>{item.question.questionText}</Text>
            {item.question.explanation ? (
              <Text style={styles.explanation}>{item.question.explanation}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, gap: 12, paddingBottom: 32 },
  back: { color: colors.neonCyan, fontWeight: '700' },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: 1 },
  subtitle: { color: colors.textSecondary, fontWeight: '600' },
  error: { color: colors.errorSoft, marginTop: 16 },
  empty: {
    marginTop: 32,
    alignItems: 'center',
    gap: 8,
    padding: 24,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emptyIcon: { fontSize: 36, color: colors.rewardGold },
  emptyTitle: { color: colors.textPrimary, fontWeight: '800', fontSize: 18 },
  emptyText: { color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: {
    color: colors.neonCyan,
    fontWeight: '700',
    fontSize: 11,
    textTransform: 'uppercase',
    backgroundColor: 'rgba(0,229,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  remove: { color: colors.rewardGold, fontWeight: '700', marginLeft: 'auto' },
  question: { color: colors.textPrimary, fontWeight: '700', lineHeight: 22 },
  explanation: { color: colors.textSecondary, lineHeight: 20, fontSize: 14 },
});
