import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '@/constants/colors';
import { config } from '@/constants/config';
import { devLogin } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { getItem, setItem } from '@/utils/storage';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const signIn = useAuthStore((s) => s.signIn);
  const [displayName, setDisplayName] = useState('');
  const [lastName, setLastName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getItem(config.lastNameKey).then(setLastName);
  }, []);

  async function enter(name: string) {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Your name needs at least 2 characters');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await devLogin(trimmed);
      await setItem(config.lastNameKey, trimmed);
      await signIn(result.accessToken, result.user);
      router.replace(result.user.onboardingComplete ? '/(tabs)' : '/(auth)/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not connect. Check your internet.');
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = displayName.trim().length >= 2 && !loading;

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandRow}>
            <Image source={require('../../assets/icon.png')} style={styles.mark} />
            <Text style={styles.brand}>Bankez</Text>
          </View>

          <View style={styles.flex} />

          <Text style={styles.headline}>Let&apos;s get you started.</Text>
          <Text style={styles.subhead}>
            Daily practice for IBPS, SBI and RBI. No email, no password — just pick a name.
          </Text>

          {lastName ? (
            <Pressable
              disabled={loading}
              onPress={() => void enter(lastName)}
              style={({ pressed }) => [styles.resumeRow, pressed && styles.pressed]}
            >
              <View style={styles.resumeAvatar}>
                <Text style={styles.resumeInitial}>{lastName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.resumeText}>
                <Text style={styles.resumeName}>{lastName}</Text>
                <Text style={styles.resumeHint}>Continue where you left off</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={colors.brandBlue} />
            </Pressable>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{lastName ? 'Or use another name' : 'Your name'}</Text>
            <TextInput
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="go"
              placeholder="e.g. Saumya"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={displayName}
              onChangeText={(t) => {
                setDisplayName(t);
                if (error) setError(null);
              }}
              onSubmitEditing={() => void enter(displayName)}
            />
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={15} color={colors.errorSoft} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            disabled={!canSubmit}
            onPress={() => void enter(displayName)}
            style={({ pressed }) => [
              styles.cta,
              !canSubmit && styles.ctaDisabled,
              pressed && canSubmit && styles.pressed,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.ctaLabel}>Start practising</Text>
            )}
          </Pressable>

          <Text style={styles.footnote}>Free, forever. No ads, no subscriptions.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20, gap: 10 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 26, height: 26, borderRadius: 7 },
  brand: { color: colors.textPrimary, fontSize: 16, fontWeight: '600', letterSpacing: 0.2 },
  headline: { color: colors.textPrimary, fontSize: 30, fontWeight: '600', lineHeight: 38 },
  subhead: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, marginBottom: 10 },
  resumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.brandTint,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  resumeAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeInitial: { color: colors.brandBlue, fontWeight: '600', fontSize: 16 },
  resumeText: { flex: 1 },
  resumeName: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  resumeHint: { color: colors.textSecondary, fontSize: 12, marginTop: 1 },
  field: { gap: 6, marginTop: 2 },
  fieldLabel: { color: colors.textMuted, fontSize: 12 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: { color: colors.errorSoft, fontSize: 13, flex: 1 },
  cta: {
    marginTop: 6,
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  ctaDisabled: { backgroundColor: colors.locked },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  footnote: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 6 },
});
