import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, radius } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import {
  acceptFriend,
  fetchFriends,
  removeFriend,
  requestFriend,
  type FriendListItem,
} from '@/services/friendsService';
import { useAuthStore } from '@/stores/authStore';

export default function FriendsScreen() {
  const token = useAuthStore((s) => s.token);
  const [friends, setFriends] = useState<FriendListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [friendCode, setFriendCode] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const list = await fetchFriends(token);
      setFriends(list);
    } catch {
      Alert.alert('Error', 'Could not load friends.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAddFriend() {
    if (!token || !friendCode.trim()) return;
    setBusy(true);
    try {
      await requestFriend(token, friendCode.trim());
      setFriendCode('');
      await load();
      Alert.alert('Sent', 'Friend request sent.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not add friend';
      Alert.alert('Could not add', msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleAccept(item: FriendListItem) {
    if (!token) return;
    setBusy(true);
    try {
      await acceptFriend(token, item.friendshipId);
      await load();
    } catch {
      Alert.alert('Error', 'Could not accept request.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVisit(item: FriendListItem) {
    router.push({ pathname: '/my-world', params: { visitUserId: item.userId } });
  }

  async function handleRemove(item: FriendListItem) {
    if (!token) return;
    Alert.alert('Remove friend', `Remove ${item.displayName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void removeFriend(token, item.friendshipId)
            .then(() => load())
            .catch(() => Alert.alert('Error', 'Could not remove friend.'));
        },
      },
    ]);
  }

  if (!FEATURES.social) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Friends" />
        <Text style={styles.state}>Friends coming soon.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Friends" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.textMuted}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
      >
        <View style={styles.addBox}>
          <Text style={styles.label}>Add by code</Text>
          <TextInput
            value={friendCode}
            onChangeText={setFriendCode}
            placeholder="Paste friend's user ID"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button title="Add friend" onPress={() => void handleAddFriend()} disabled={busy} />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.textMuted} style={styles.loader} />
        ) : friends.length === 0 ? (
          <Text style={styles.state}>No friends yet — add someone with their code.</Text>
        ) : (
          friends.map((item) => (
            <View key={item.friendshipId} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.name}>{item.displayName}</Text>
                <Text style={styles.level}>Level {item.level}</Text>
              </View>
              <Text style={styles.status}>
                {item.status === 'accepted'
                  ? 'Friends'
                  : item.status === 'pending_incoming'
                    ? 'Wants to be friends'
                    : 'Request sent'}
              </Text>
              <View style={styles.actions}>
                {item.status === 'pending_incoming' ? (
                  <Pressable style={styles.actionBtn} onPress={() => void handleAccept(item)}>
                    <Text style={styles.actionText}>Accept</Text>
                  </Pressable>
                ) : null}
                {FEATURES.myWorld && item.status === 'accepted' ? (
                  <Pressable style={styles.actionBtnGhost} onPress={() => void handleVisit(item)}>
                    <Text style={styles.actionTextGhost}>Visit world</Text>
                  </Pressable>
                ) : null}
                <Pressable style={styles.actionBtnGhost} onPress={() => void handleRemove(item)}>
                  <Text style={styles.actionTextDanger}>Remove</Text>
                </Pressable>
              </View>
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
  addBox: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    gap: 10,
    marginBottom: 4,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  loader: { marginTop: 24 },
  state: { color: colors.textMuted, textAlign: 'center', marginTop: 24, fontSize: 14 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  level: { color: colors.textMuted, fontSize: 12 },
  status: { color: colors.textMuted, fontSize: 13, marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    backgroundColor: colors.brandBlue,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  actionText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  actionBtnGhost: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  actionTextGhost: { color: colors.textSecondary, fontWeight: '500', fontSize: 13 },
  actionTextDanger: { color: colors.errorSoft, fontWeight: '500', fontSize: 13 },
});
