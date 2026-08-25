import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CharacterRenderer } from '@/components/character/CharacterRenderer';
import { Button } from '@/components/ui/Button';
import { SeeMyWorldButton } from '@/components/home/SeeMyWorldButton';
import { colors, gradients } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';
import { useHome } from '@/hooks/useHome';
import { useAuthStore } from '@/stores/authStore';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const { data: home } = useHome();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← BACK</Text>
      </Pressable>

      <LinearGradient colors={[...gradients.home]} style={styles.card}>
        {home?.character ? (
          <CharacterRenderer layers={home.character.equippedLayers} size="lg" />
        ) : null}
        <Text style={styles.name}>{user?.displayName ?? 'Player'}</Text>
        <Text style={styles.exam}>{user?.targetExam ?? 'Exam not set'}</Text>
        {home ? (
          <View style={styles.stats}>
            <Text style={styles.stat}>Lv.{home.player.level}</Text>
            <Text style={styles.stat}>🪙 {home.player.coins}</Text>
            <Text style={styles.stat}>🔥 {home.player.streak}</Text>
          </View>
        ) : null}
      </LinearGradient>

      <Text style={styles.section}>FOCUS SUBJECTS</Text>
      <View style={styles.chips}>
        {(user?.focusSubjects ?? []).map((s) => (
          <View key={s} style={styles.chip}>
            <Text style={styles.chipText}>{s}</Text>
          </View>
        ))}
      </View>

      <SeeMyWorldButton />
      {FEATURES.locker ? (
        <Button title="MY LOCKER" variant="primary" onPress={() => router.push('/locker')} />
      ) : null}
      <Button title="VIEW BOOKMARKS" variant="secondary" onPress={() => router.push('/bookmarks')} />
      <Button title="VIEW SKILL TREES" variant="secondary" onPress={() => router.push('/skills')} />
      <Button
        title="SIGN OUT"
        variant="ghost"
        onPress={() => {
          void signOut();
          router.replace('/(auth)/login');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, gap: 16 },
  back: { color: colors.neonCyan, fontWeight: '700' },
  card: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  name: { color: colors.textPrimary, fontSize: 22, fontWeight: '900' },
  exam: { color: colors.textSecondary, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 16, marginTop: 8 },
  stat: { color: colors.rewardGold, fontWeight: '800' },
  section: { color: colors.textMuted, fontWeight: '800', letterSpacing: 1, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  chipText: { color: colors.neonCyan, fontWeight: '700', textTransform: 'capitalize' },
});
