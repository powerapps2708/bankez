import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { colors, radius } from '@/constants/colors';
import {
  createChallenge,
  fetchChallengeLobby,
  fetchOpenLobbies,
  joinByPlayerId,
  joinChallenge,
  startChallenge,
} from '@/services/competeService';
import { getMe } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import type { ChallengeLobby, OpenChallengeLobby, Subject } from '@/types';

const SUBJECTS: Subject[] = ['maths', 'english', 'reasoning'];
const ROOM_SIZES = [2, 4, 8, 12, 20] as const;

export default function CompeteScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [lobby, setLobby] = useState<ChallengeLobby | null>(null);
  const [openLobbies, setOpenLobbies] = useState<OpenChallengeLobby[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [friendId, setFriendId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subject, setSubject] = useState<Subject>('maths');
  const [maxPlayers, setMaxPlayers] = useState<(typeof ROOM_SIZES)[number]>(8);
  const [isPublic, setIsPublic] = useState(true);

  const myShortId = user?.shortId;

  useEffect(() => {
    if (!token || myShortId) return;
    void (async () => {
      try {
        const me = await getMe(token);
        setUser(me);
      } catch {
        /* ignore */
      }
    })();
  }, [token, myShortId, setUser]);

  const refreshLobby = useCallback(
    async (code: string) => {
      if (!token) return;
      const data = await fetchChallengeLobby(token, code);
      setLobby(data);
    },
    [token],
  );

  const refreshOpen = useCallback(async () => {
    if (!token) return;
    try {
      const list = await fetchOpenLobbies(token);
      setOpenLobbies(list);
    } catch {
      /* ignore list errors on background poll */
    }
  }, [token]);

  useEffect(() => {
    void refreshOpen();
    const id = setInterval(() => void refreshOpen(), 8000);
    return () => clearInterval(id);
  }, [refreshOpen]);

  useEffect(() => {
    if (!lobby || lobby.status === 'completed') return;
    const id = setInterval(() => void refreshLobby(lobby.code), 2500);
    return () => clearInterval(id);
  }, [lobby?.code, lobby?.status, refreshLobby]);

  async function handleCreate() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const created = await createChallenge(token, {
        subject,
        questionCount: 8,
        durationMinutes: 5,
        maxPlayers,
        isPublic,
      });
      setLobby(created);
      void refreshOpen();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create challenge');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinCode() {
    if (!token || joinCode.trim().length < 4) return;
    setLoading(true);
    setError(null);
    try {
      const joined = await joinChallenge(token, joinCode.trim());
      await refreshLobby(joined.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinFriend() {
    if (!token || friendId.trim().length < 4) return;
    setLoading(true);
    setError(null);
    try {
      const joined = await joinByPlayerId(token, friendId.trim());
      await refreshLobby(joined.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join friend');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinOpen(code: string) {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const joined = await joinChallenge(token, code);
      await refreshLobby(joined.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join lobby');
    } finally {
      setLoading(false);
    }
  }

  async function handleStart() {
    if (!token || !lobby) return;
    setLoading(true);
    setError(null);
    try {
      await startChallenge(token, lobby.id);
      await refreshLobby(lobby.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start');
    } finally {
      setLoading(false);
    }
  }

  function handlePlay() {
    if (!lobby) return;
    router.push({
      pathname: '/session',
      params: { type: 'challenge', challengeId: lobby.id },
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Compete</Text>
      <Text style={styles.sub}>
        Same questions for everyone. First to finish wins. Rooms 2–20 players.
      </Text>

      {myShortId ? (
        <View style={styles.idCard}>
          <Text style={styles.idLabel}>Your player ID</Text>
          <Text style={styles.idValue} selectable>
            {myShortId}
          </Text>
          <Text style={styles.idHint}>Friends enter this ID to join your open lobby</Text>
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!lobby ? (
        <>
          <View style={styles.card}>
            <Text style={styles.section}>Create a room</Text>
            <View style={styles.chips}>
              {SUBJECTS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setSubject(s)}
                  style={[styles.chip, subject === s && styles.chipActive]}
                >
                  <Text style={[styles.chipText, subject === s && styles.chipTextActive]}>{s}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.section}>Max players</Text>
            <View style={styles.chips}>
              {ROOM_SIZES.map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setMaxPlayers(n)}
                  style={[styles.chip, maxPlayers === n && styles.chipActive]}
                >
                  <Text style={[styles.chipText, maxPlayers === n && styles.chipTextActive]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setIsPublic((v) => !v)}
              style={[styles.chip, isPublic && styles.chipActive, { alignSelf: 'flex-start' }]}
            >
              <Text style={[styles.chipText, isPublic && styles.chipTextActive]}>
                {isPublic ? 'Public lobby' : 'Invite only'}
              </Text>
            </Pressable>
            <Button title="Create lobby" onPress={() => void handleCreate()} disabled={loading} />
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Join with room code</Text>
            <TextInput
              style={styles.input}
              placeholder="AB12CD"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={joinCode}
              onChangeText={setJoinCode}
            />
            <Button
              title="Join lobby"
              variant="secondary"
              onPress={() => void handleJoinCode()}
              disabled={loading}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Invite — friend&apos;s player ID</Text>
            <TextInput
              style={styles.input}
              placeholder="K7M2P"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={friendId}
              onChangeText={setFriendId}
            />
            <Button
              title="Join friend's lobby"
              variant="secondary"
              onPress={() => void handleJoinFriend()}
              disabled={loading}
            />
          </View>

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.section}>Open lobbies</Text>
              <Pressable onPress={() => void refreshOpen()}>
                <Text style={styles.refresh}>Refresh</Text>
              </Pressable>
            </View>
            {openLobbies.length === 0 ? (
              <Text style={styles.empty}>No public lobbies right now — create one!</Text>
            ) : (
              openLobbies.map((o) => (
                <Pressable key={o.id} style={styles.openRow} onPress={() => void handleJoinOpen(o.code)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.openTitle}>
                      {o.hostName} · {o.code}
                    </Text>
                    <Text style={styles.openMeta}>
                      {o.subject} · {o.playerCount}/{o.maxPlayers} · {o.questionCount} Q
                      {o.hostShortId ? ` · host ${o.hostShortId}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.joinLink}>Join</Text>
                </Pressable>
              ))
            )}
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.lobbyCode}>{lobby.code}</Text>
          <Text style={styles.lobbyMeta}>
            {lobby.subject} · {lobby.questionCount} Q · {lobby.participants.length}/
            {lobby.maxPlayers ?? 20} players
          </Text>
          <Text style={styles.lobbyStatus}>
            {lobby.status.toUpperCase()}
            {lobby.isPublic === false ? ' · INVITE ONLY' : ' · PUBLIC'}
          </Text>
          {myShortId && lobby.isCreator ? (
            <Text style={styles.idHint}>Share room code {lobby.code} or your ID {myShortId}</Text>
          ) : null}

          <View style={styles.players}>
            {lobby.participants.map((p) => (
              <View key={p.userId} style={styles.playerRow}>
                <Text style={styles.playerName}>
                  {p.displayName}
                  {p.isYou ? ' (you)' : ''}
                </Text>
                <Text style={styles.playerScore}>
                  {p.finished ? `${p.score} pts · done` : 'in lobby…'}
                </Text>
              </View>
            ))}
          </View>

          {lobby.isCreator && lobby.status === 'waiting' ? (
            <Button
              title={`Start race (${lobby.participants.length} players)`}
              onPress={() => void handleStart()}
              disabled={loading || lobby.participants.length < 2}
            />
          ) : null}

          {lobby.status === 'waiting' && !lobby.isCreator ? (
            <Text style={styles.idHint}>Waiting for host to start…</Text>
          ) : null}

          {lobby.status === 'active' || lobby.status === 'completed' ? (
            <Button title="Play now" onPress={handlePlay} />
          ) : null}

          <Button title="Leave lobby" variant="ghost" onPress={() => setLobby(null)} />
        </View>
      )}

      {loading ? <ActivityIndicator color={colors.textMuted} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingBottom: 24, gap: 10 },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '600' },
  sub: { color: colors.textMuted, fontSize: 13, marginBottom: 6 },
  error: { color: colors.errorSoft, fontSize: 13 },
  idCard: {
    backgroundColor: colors.brandTint,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.brandBlue,
    padding: 14,
    gap: 4,
    alignItems: 'center',
  },
  idLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  idValue: {
    color: colors.brandBlue,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 4,
  },
  idHint: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    gap: 10,
  },
  section: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  chipActive: { borderColor: colors.brandBlue, backgroundColor: colors.brandTint },
  chipText: {
    color: colors.textSecondary,
    fontWeight: '500',
    fontSize: 13,
    textTransform: 'capitalize',
  },
  chipTextActive: { color: colors.brandBlue, fontWeight: '600' },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    color: colors.textPrimary,
    fontWeight: '600',
    letterSpacing: 2,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  lobbyCode: {
    color: colors.textPrimary,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: 4,
    textAlign: 'center',
  },
  lobbyMeta: { color: colors.textMuted, textAlign: 'center', fontSize: 13 },
  lobbyStatus: {
    color: colors.brandBlue,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 11,
    letterSpacing: 1,
  },
  players: { gap: 8, marginVertical: 4 },
  playerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  playerName: { color: colors.textPrimary, fontWeight: '500', fontSize: 14 },
  playerScore: { color: colors.textMuted, fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refresh: { color: colors.brandBlue, fontWeight: '600', fontSize: 12 },
  empty: { color: colors.textMuted, fontSize: 13 },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  openTitle: { color: colors.textPrimary, fontWeight: '600', fontSize: 14 },
  openMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  joinLink: { color: colors.brandBlue, fontWeight: '700', fontSize: 13 },
});
