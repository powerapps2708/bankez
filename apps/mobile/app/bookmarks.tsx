import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, radius } from '@/constants/colors';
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
    <View style={styles.container}>
      <ScreenHeader title="Saved questions" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator color={colors.textMuted} style={styles.loader} />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.emptyText}>
              Tap the bookmark icon on any practice question to keep it here.
            </Text>
          </View>
        ) : (
          items.map((item) => (
            <View key={item.questionId} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.chip}>{item.question.subject}</Text>
                <Text style={styles.chip}>{item.question.topic}</Text>
                <Pressable
                  onPress={() => void handleRemove(item.questionId)}
                  hitSlop={8}
                  style={styles.removeBtn}
                >
                  <Text style={styles.remove}>Remove</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 32, gap: 8 },
  loader: { marginTop: 24 },
  error: { color: colors.errorSoft, marginTop: 16, textAlign: 'center' },
  empty: {
    marginTop: 32,
    alignItems: 'center',
    gap: 6,
    padding: 20,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emptyTitle: { color: colors.textPrimary, fontWeight: '600', fontSize: 16 },
  emptyText: { color: colors.textMuted, textAlign: 'center', lineHeight: 20, fontSize: 13 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  chip: {
    color: colors.textSecondary,
    fontSize: 11,
    textTransform: 'capitalize',
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  removeBtn: { marginLeft: 'auto' },
  remove: { color: colors.errorSoft, fontWeight: '500', fontSize: 12 },
  question: { color: colors.textPrimary, fontSize: 14, lineHeight: 21 },
  explanation: { color: colors.textMuted, lineHeight: 19, fontSize: 13 },
});
