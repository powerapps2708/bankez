import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { colors, elevation, radius, space } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import {
  createChallenge,
  fetchChallengeLobby,
  fetchOpenLobbies,
  joinChallenge,
  startChallenge,
} from '@/services/competeService';
import { getMe } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import type { ChallengeLobby, OpenChallengeLobby, Subject } from '@/types';

const SUBJECTS: Subject[] = ['maths', 'english', 'reasoning'];
/** Quick picks — users can also type any size 2–20. */
const ROOM_PRESETS = [2, 4, 6, 8, 10, 12, 16, 20] as const;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 20;

export default function CompeteScreen() {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [lobby, setLobby] = useState<ChallengeLobby | null>(null);
  const [openLobbies, setOpenLobbies] = useState<OpenChallengeLobby[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subject, setSubject] = useState<Subject>('maths');
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [customPlayers, setCustomPlayers] = useState('8');
  const [pickerOpen, setPickerOpen] = useState(false);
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

  function applyPlayerCount(n: number) {
    const clamped = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(n)));
    setMaxPlayers(clamped);
    setCustomPlayers(String(clamped));
    setPickerOpen(false);
  }

  async function handleCreate() {
    if (!token) return;
    const parsed = Number.parseInt(customPlayers, 10);
    const size = Number.isFinite(parsed)
      ? Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, parsed))
      : maxPlayers;
    setMaxPlayers(size);
    setLoading(true);
    setError(null);
    try {
      const created = await createChallenge(token, {
        subject,
        questionCount: 8,
        durationMinutes: 5,
        maxPlayers: size,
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
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Compete</Text>
            <Text style={styles.sub}>Same questions. First to finish wins.</Text>
          </View>
          {FEATURES.social ? (
            <Pressable
              accessibilityLabel="Friends"
              onPress={() => router.push('/friends')}
              style={({ pressed }) => [styles.friendsBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="people-outline" size={22} color={colors.brandBlue} />
            </Pressable>
          ) : null}
        </View>

        {myShortId ? (
          <View style={styles.idCard}>
            <Text style={styles.idLabel}>Your player ID</Text>
            <Text style={styles.idValue} selectable>
              {myShortId}
            </Text>
            <Text style={styles.idHint}>Share your room code so friends can join</Text>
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
              <Pressable
                onPress={() => setPickerOpen(true)}
                style={({ pressed }) => [styles.dropdown, pressed && { opacity: 0.9 }]}
              >
                <Text style={styles.dropdownValue}>{maxPlayers} players</Text>
                <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
              </Pressable>
              <Text style={styles.fieldHint}>Pick a preset or type any number from 2–20</Text>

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
              <View style={styles.rowBetween}>
                <Text style={styles.section}>Public lobbies</Text>
                <Pressable onPress={() => void refreshOpen()}>
                  <Text style={styles.refresh}>Refresh</Text>
                </Pressable>
              </View>
              {openLobbies.length === 0 ? (
                <Text style={styles.empty}>No public lobbies right now — create one!</Text>
              ) : (
                openLobbies.map((o) => (
                  <Pressable
                    key={o.id}
                    style={styles.openRow}
                    onPress={() => void handleJoinOpen(o.code)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.openTitle}>
                        {o.hostName} · {o.code}
                      </Text>
                      <Text style={styles.openMeta}>
                        {o.subject} · {o.playerCount}/{o.maxPlayers} · {o.questionCount} Q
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
            {lobby.isCreator ? (
              <Text style={styles.idHint}>Share room code {lobby.code} with friends</Text>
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

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.pickerOverlay} onPress={() => setPickerOpen(false)}>
          <Pressable style={styles.pickerSheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.pickerTitle}>Max players</Text>
            <View style={styles.chips}>
              {ROOM_PRESETS.map((n) => (
                <Pressable
                  key={n}
                  onPress={() => applyPlayerCount(n)}
                  style={[styles.chip, maxPlayers === n && styles.chipActive]}
                >
                  <Text style={[styles.chipText, maxPlayers === n && styles.chipTextActive]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.section}>Or type your own</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={customPlayers}
              onChangeText={setCustomPlayers}
              placeholder="e.g. 7"
              placeholderTextColor={colors.textMuted}
              maxLength={2}
            />
            <Button
              title="Use this size"
              onPress={() => {
                const n = Number.parseInt(customPlayers, 10);
                if (!Number.isFinite(n)) {
                  setError(`Enter a number between ${MIN_PLAYERS} and ${MAX_PLAYERS}`);
                  return;
                }
                applyPlayerCount(n);
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  container: { flex: 1 },
  content: { paddingHorizontal: 14, paddingBottom: 24, gap: 10 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.md,
  },
  headerCopy: { flex: 1, gap: 2 },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 13, marginBottom: 4 },
  friendsBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.soft,
  },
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
  fieldHint: { color: colors.textMuted, fontSize: 12, marginTop: -4 },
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
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dropdownValue: { color: colors.textPrimary, fontWeight: '700', fontSize: 15 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    color: colors.textPrimary,
    fontWeight: '600',
    letterSpacing: 1,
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
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,19,23,0.4)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: space.lg,
    gap: space.md,
    paddingBottom: 36,
  },
  pickerTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
});
