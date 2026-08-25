import { LinearGradient } from 'expo-linear-gradient';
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
import { colors, gradients } from '@/constants/colors';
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
      Alert.alert('Sent!', 'Friend request sent.');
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
      <View style={styles.center}>
        <Text style={styles.state}>Friends coming soon.</Text>
      </View>
    );
  }

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.neonCyan}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
      >
        <Text style={styles.title}>FRIENDS</Text>
        <Text style={styles.sub}>Add by visit code, visit worlds, accept requests.</Text>

        <View style={styles.addBox}>
          <Text style={styles.label}>VISIT CODE</Text>
          <TextInput
            value={friendCode}
            onChangeText={setFriendCode}
            placeholder="Paste friend's user ID"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button title="ADD FRIEND" onPress={() => void handleAddFriend()} disabled={busy} />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.neonCyan} style={styles.loader} />
        ) : friends.length === 0 ? (
          <Text style={styles.state}>No friends yet — share your visit code from My World.</Text>
        ) : (
          friends.map((item) => (
            <View key={item.friendshipId} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.name}>{item.displayName}</Text>
                <Text style={styles.level}>Lv.{item.level}</Text>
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
                {item.status === 'accepted' ? (
                  <Pressable style={styles.actionBtn} onPress={() => void handleVisit(item)}>
                    <Text style={styles.actionText}>Visit World</Text>
                  </Pressable>
                ) : null}
                <Pressable style={styles.actionBtnGhost} onPress={() => void handleRemove(item)}>
                  <Text style={styles.actionTextGhost}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary, letterSpacing: 1 },
  sub: { color: colors.textMuted, marginTop: 6, marginBottom: 20 },
  addBox: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 16,
    marginBottom: 20,
  },
  label: { color: colors.neonCyan, fontSize: 11, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: colors.bgDeep,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  loader: { marginTop: 24 },
  state: { color: colors.textMuted, textAlign: 'center', marginTop: 24 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: colors.textPrimary, fontSize: 17, fontWeight: '700' },
  level: { color: colors.neonCyan, fontWeight: '600' },
  status: { color: colors.textMuted, marginTop: 4, marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    backgroundColor: colors.neonCyan,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  actionText: { color: colors.bgDeep, fontWeight: '700', fontSize: 13 },
  actionBtnGhost: {
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  actionTextGhost: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
});
