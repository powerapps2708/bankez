import { LinearGradient } from 'expo-linear-gradient';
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
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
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
      const created = await createChallenge(token, { subject, questionCount: 8, durationMinutes: 5 });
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
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>COMPETE</Text>
        <Text style={styles.badge}>LOOK DIFFERENT · PLAY EQUAL</Text>
        <Text style={styles.sub}>Same questions for everyone. Highest score wins coins.</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!lobby ? (
          <>
            <Text style={styles.section}>CREATE CHALLENGE</Text>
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
            <Button title="CREATE CHALLENGE" onPress={() => void handleCreate()} disabled={loading} />

            <Text style={styles.section}>JOIN WITH CODE</Text>
            <TextInput
              style={styles.input}
              placeholder="AB12CD"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={joinCode}
              onChangeText={setJoinCode}
            />
            <Button title="JOIN LOBBY" variant="secondary" onPress={() => void handleJoin()} disabled={loading} />
          </>
        ) : (
          <View style={styles.lobbyCard}>
            <Text style={styles.lobbyCode}>{lobby.code}</Text>
            <Text style={styles.lobbyMeta}>
              {lobby.subject} · {lobby.questionCount} Q · {lobby.durationMinutes} min
            </Text>
            <Text style={styles.lobbyStatus}>Status: {lobby.status.toUpperCase()}</Text>

            <View style={styles.players}>
              {lobby.participants.map((p) => (
                <View key={p.userId} style={styles.playerRow}>
                  <Text style={styles.playerName}>
                    {p.displayName} {p.userId === lobby.participants.find((x) => x.isYou)?.userId ? '' : ''}
                  </Text>
                  <Text style={styles.playerScore}>
                    {p.finished ? `${p.score} pts` : 'waiting…'}
                  </Text>
                </View>
              ))}
            </View>

            {lobby.isCreator && lobby.status === 'waiting' ? (
              <Button
                title={`START (${lobby.participants.length} players)`}
                onPress={() => void handleStart()}
                disabled={loading || lobby.participants.length < 2}
              />
            ) : null}

            {lobby.status === 'active' ? (
              <Button title="PLAY CHALLENGE" onPress={handlePlay} />
            ) : null}

            <Button title="LEAVE LOBBY" variant="ghost" onPress={() => setLobby(null)} />
          </View>
        )}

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
  section: { color: colors.textMuted, fontWeight: '800', fontSize: 12, letterSpacing: 1, marginTop: 8 },
  chips: { flexDirection: 'row', gap: 8 },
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
    fontWeight: '800',
    letterSpacing: 2,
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
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
  },
  lobbyMeta: { color: colors.textSecondary, textAlign: 'center', fontWeight: '600' },
  lobbyStatus: { color: colors.neonCyan, textAlign: 'center', fontWeight: '800' },
  players: { gap: 8, marginVertical: 8 },
  playerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  playerName: { color: colors.textPrimary, fontWeight: '700' },
  playerScore: { color: colors.textMuted, fontWeight: '600' },
});
