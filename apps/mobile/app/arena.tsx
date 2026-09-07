import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import {
  createArenaLobby,
  fetchArenaByOwner,
  fetchArenaSession,
  fetchMyArena,
  joinArenaSession,
  setArenaReady,
  startArenaSession,
  updateArenaConfig,
  type ArenaConfig,
  type ArenaLobby,
  type ArenaPageData,
} from '@/services/arenaService';
import { useAuthStore } from '@/stores/authStore';
import type { Subject } from '@/types';

const SUBJECTS: Subject[] = ['maths', 'english', 'reasoning'];
const VISIBILITY = ['open', 'friends', 'invite', 'locked'] as const;

export default function ArenaScreen() {
  useLockedOrientation('landscape');
  const { ownerId } = useLocalSearchParams<{ ownerId?: string }>();
  const token = useAuthStore((s) => s.token);
  const userId = useAuthStore((s) => s.user?.id);

  const [page, setPage] = useState<ArenaPageData | null>(null);
  const [session, setSession] = useState<ArenaLobby | null>(null);
  const [visitOwnerId, setVisitOwnerId] = useState(ownerId ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = page?.arena.isOwner ?? !ownerId;
  const arena = page?.arena;

  const loadPage = useCallback(async () => {
    if (!token) return;
    const data =
      ownerId && ownerId !== userId
        ? await fetchArenaByOwner(token, ownerId)
        : await fetchMyArena(token);
    setPage(data);
    setSession(data.activeSession);
  }, [token, ownerId, userId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      setError(null);
      void loadPage()
        .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load arena'))
        .finally(() => setLoading(false));
    }, [loadPage]),
  );

  async function refreshSession(sessionId: string) {
    if (!token) return;
    const data = await fetchArenaSession(token, sessionId);
    setSession(data);
  }

  async function handleSaveConfig(patch: Partial<ArenaConfig>) {
    if (!token || !isOwner) return;
    setLoading(true);
    setError(null);
    try {
      await updateArenaConfig(token, patch);
      await loadPage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings');
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenLobby() {
    if (!token || !isOwner) return;
    setLoading(true);
    setError(null);
    try {
      const lobby = await createArenaLobby(token);
      setSession(lobby);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open lobby');
    } finally {
      setLoading(false);
    }
  }

  async function handleVisitArena() {
    if (!token || visitOwnerId.trim().length < 8) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchArenaByOwner(token, visitOwnerId.trim());
      setPage(data);
      setSession(data.activeSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find arena');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinLobby() {
    if (!token || !session) return;
    setLoading(true);
    setError(null);
    try {
      const joined = await joinArenaSession(token, session.id);
      setSession(joined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join lobby');
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleReady() {
    if (!token || !session) return;
    const you = session.participants.find((p) => p.isYou);
    if (!you) return;
    setLoading(true);
    try {
      const updated = await setArenaReady(token, session.id, !you.ready);
      setSession(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update ready');
    } finally {
      setLoading(false);
    }
  }

  async function handleStart() {
    if (!token || !session) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await startArenaSession(token, session.id);
      setSession(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start match');
    } finally {
      setLoading(false);
    }
  }

  function handlePlay() {
    if (!session) return;
    router.push({
      pathname: '/session',
      params: { type: 'arena', arenaSessionId: session.id },
    });
  }

  const inLobby = session?.status === 'lobby';
  const isActive = session?.status === 'active';
  const youInLobby = session?.participants.some((p) => p.isYou) ?? false;
  const allReady = session?.participants.every((p) => p.ready) ?? false;

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>MY ARENA</Text>
        <Text style={styles.badge}>HOST · PLAY · BUILD</Text>
        <Text style={styles.sub}>
          Open a lobby for friends, play timed quizzes, then decorate your arena corner in My World.
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {arena ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{arena.ownerName}&apos;s Arena</Text>
            <Text style={styles.cardMeta}>
              {arena.subject} · {arena.questionCount} Q · {arena.durationMinutes} min · max{' '}
              {arena.maxPlayers}
            </Text>

            {isOwner ? (
              <>
                <Text style={styles.section}>SUBJECT</Text>
                <View style={styles.chips}>
                  {SUBJECTS.map((s) => (
                    <Pressable
                      key={s}
                      onPress={() => void handleSaveConfig({ subject: s })}
                      style={[styles.chip, arena.subject === s && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, arena.subject === s && styles.chipTextActive]}>
                        {s}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.section}>VISIBILITY</Text>
                <View style={styles.chips}>
                  {VISIBILITY.map((v) => (
                    <Pressable
                      key={v}
                      onPress={() => void handleSaveConfig({ visibility: v })}
                      style={[styles.chip, arena.visibility === v && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, arena.visibility === v && styles.chipTextActive]}>
                        {v}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {!session ? (
                  <Button title="OPEN LOBBY" onPress={() => void handleOpenLobby()} disabled={loading} />
                ) : null}
              </>
            ) : null}
          </View>
        ) : null}

        {!isOwner && !session ? (
          <>
            <Text style={styles.section}>VISIT FRIEND&apos;S ARENA</Text>
            <TextInput
              style={styles.input}
              placeholder="Owner user ID (UUID)"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              value={visitOwnerId}
              onChangeText={setVisitOwnerId}
            />
            <Button title="FIND ARENA" variant="secondary" onPress={() => void handleVisitArena()} disabled={loading} />
          </>
        ) : null}

        {session ? (
          <View style={styles.lobbyCard}>
            <Text style={styles.lobbyCode}>LOBBY</Text>
            <Text style={styles.lobbyMeta} selectable>
              Session: {session.id}
            </Text>
            <Text style={styles.lobbyStatus}>Status: {session.status.toUpperCase()}</Text>

            <View style={styles.players}>
              {session.participants.map((p) => (
                <View key={p.userId} style={styles.playerRow}>
                  <Text style={styles.playerName}>
                    {p.displayName}
                    {p.isYou ? ' (you)' : ''}
                  </Text>
                  <Text style={styles.playerScore}>
                    {p.finished ? `${p.score} pts` : p.ready ? 'ready' : 'waiting…'}
                  </Text>
                </View>
              ))}
            </View>

            {inLobby && !youInLobby ? (
              <Button title="JOIN LOBBY" onPress={() => void handleJoinLobby()} disabled={loading} />
            ) : null}

            {inLobby && youInLobby ? (
              <Button
                title={session.participants.find((p) => p.isYou)?.ready ? 'NOT READY' : 'READY UP'}
                variant="secondary"
                onPress={() => void handleToggleReady()}
                disabled={loading}
              />
            ) : null}

            {inLobby && session.isHost ? (
              <Button
                title={`START MATCH (${session.participants.length} players)`}
                onPress={() => void handleStart()}
                disabled={loading || session.participants.length < 2 || !allReady}
              />
            ) : null}

            {isActive && youInLobby ? <Button title="PLAY ARENA MATCH" onPress={handlePlay} /> : null}

            <Button
              title="REFRESH LOBBY"
              variant="ghost"
              onPress={() => void refreshSession(session.id)}
              disabled={loading}
            />
          </View>
        ) : null}

        <View style={styles.buildCard}>
          <Text style={styles.section}>BUILD YOUR ARENA</Text>
          <Text style={styles.buildHint}>
            Earn coins from practice → open My World → ARENA SHOP tab → place items in the orange corner
            (bottom-right).
          </Text>
          <Button title="GO TO MY WORLD" variant="secondary" onPress={() => router.push('/my-world')} />
        </View>

        {loading ? <ActivityIndicator color={colors.neonCyan} /> : null}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 56, gap: 16, paddingBottom: 40 },
  title: { color: colors.textPrimary, fontSize: 28, fontWeight: '900', letterSpacing: 2 },
  badge: { color: colors.neonCyan, fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  sub: { color: colors.textSecondary, fontWeight: '600' },
  error: { color: colors.errorSoft, fontWeight: '600' },
  section: { color: colors.textMuted, fontWeight: '800', fontSize: 12, letterSpacing: 1, marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '800' },
  cardMeta: { color: colors.textSecondary, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  chipActive: { borderColor: colors.neonCyan },
  chipText: { color: colors.textSecondary, fontWeight: '700', textTransform: 'capitalize' },
  chipTextActive: { color: colors.neonCyan },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    color: colors.textPrimary,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  lobbyCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  lobbyCode: {
    color: colors.rewardGold,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
  },
  lobbyMeta: { color: colors.textMuted, textAlign: 'center', fontWeight: '600', fontSize: 11 },
  lobbyStatus: { color: colors.neonCyan, textAlign: 'center', fontWeight: '800' },
  players: { gap: 8, marginVertical: 8 },
  playerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  playerName: { color: colors.textPrimary, fontWeight: '700' },
  playerScore: { color: colors.textMuted, fontWeight: '600' },
  buildCard: { gap: 12 },
  buildHint: { color: colors.textSecondary, fontWeight: '600', lineHeight: 20 },
});
