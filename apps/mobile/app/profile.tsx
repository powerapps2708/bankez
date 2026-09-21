import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CharacterRenderer } from '@/components/character/CharacterRenderer';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, radius } from '@/constants/colors';
import { useHome } from '@/hooks/useHome';
import { useAuthStore } from '@/stores/authStore';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const { data: home } = useHome();

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          {home?.character ? (
            <CharacterRenderer layers={home.character.equippedLayers} size="lg" />
          ) : null}
          <Text style={styles.name}>{user?.displayName ?? 'Player'}</Text>
          {home ? (
            <Text style={styles.meta}>
              Lv {home.player.level} · {home.player.coins} coins
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => {
            void signOut();
            router.replace('/(auth)/login');
          }}
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.errorSoft} />
          <Text style={styles.signOutLabel}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  content: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 32, gap: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 18,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  name: { color: colors.textPrimary, fontSize: 19, fontWeight: '600', marginTop: 4 },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  pressed: { backgroundColor: colors.surface },
  signOutLabel: { flex: 1, color: colors.errorSoft, fontSize: 15, fontWeight: '600' },
});
