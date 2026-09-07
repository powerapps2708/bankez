import { router } from 'expo-router';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { colors, radius } from '@/constants/colors';
import {
  createChallenge,
  fetchChallengeLobby,
  joinChallenge,
  startChallenge,
} from '@/services/competeService';
import { useAuthStore } from '@/stores/authStore';
import type { ChallengeLobby, Subject } from '@/types';

const SUBJECTS: Subject[] = ['maths', 'english', 'reasoning'];

export default function CompeteScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const [lobby, setLobby] = useState<ChallengeLobby | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subject, setSubject] = useState<Subject>('maths');

  const refreshLobby = useCallback(
    async (code: string) => {
      if (!token) return;
      const data = await fetchChallengeLobby(token, code);
      setLobby(data);
    },
    [token],
  );

  async function handleCreate() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const created = await createChallenge(token, {
        subject,
        questionCount: 8,
        durationMinutes: 5,
      });
      setLobby(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create challenge');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!token || joinCode.trim().length < 4) return;
    setLoading(true);
    setError(null);
    try {
      await joinChallenge(token, joinCode.trim());
      await refreshLobby(joinCode.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join');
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
      <Text style={styles.sub}>Same questions for everyone. Highest score wins coins.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!lobby ? (
        <>
          <View style={styles.card}>
            <Text style={styles.section}>Create a challenge</Text>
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
            <Button title="Create challenge" onPress={() => void handleCreate()} disabled={loading} />
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>Join with a code</Text>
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
              onPress={() => void handleJoin()}
              disabled={loading}
            />
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.lobbyCode}>{lobby.code}</Text>
          <Text style={styles.lobbyMeta}>
            {lobby.subject} · {lobby.questionCount} questions · {lobby.durationMinutes} min
          </Text>
          <Text style={styles.lobbyStatus}>{lobby.status.toUpperCase()}</Text>

          <View style={styles.players}>
            {lobby.participants.map((p) => (
              <View key={p.userId} style={styles.playerRow}>
                <Text style={styles.playerName}>{p.displayName}</Text>
                <Text style={styles.playerScore}>{p.finished ? `${p.score} pts` : 'waiting…'}</Text>
              </View>
            ))}
          </View>

          {lobby.isCreator && lobby.status === 'waiting' ? (
            <Button
              title={`Start (${lobby.participants.length} players)`}
              onPress={() => void handleStart()}
              disabled={loading || lobby.participants.length < 2}
            />
          ) : null}

          {lobby.status === 'active' ? (
            <Button title="Play challenge" onPress={handlePlay} />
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
  chips: { flexDirection: 'row', gap: 8 },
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
});
