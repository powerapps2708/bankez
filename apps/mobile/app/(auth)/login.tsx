import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
import { colors, elevation, radius, space } from '@/constants/colors';
import { APP_VERSION, config } from '@/constants/config';
import { ensureApiEndpoint, getActiveApiLabel } from '@/lib/apiEndpoint';
import { emailLogin, guestLogin } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { getItem, setItem } from '@/utils/storage';

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

async function getOrCreateDeviceId() {
  const existing = await getItem(config.guestDeviceKey);
  if (existing && existing.length >= 8) return existing;
  const id = `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  await setItem(config.guestDeviceKey, id);
  return id;
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const signIn = useAuthStore((s) => s.signIn);
  const [mode, setMode] = useState<'email' | 'guest'>('email');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [lastEmail, setLastEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiLabel, setApiLabel] = useState('…');
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    void getItem(config.lastEmailKey).then(setLastEmail);
    setWaking(true);
    void ensureApiEndpoint()
      .then(() => setApiLabel(getActiveApiLabel()))
      .catch(() => setApiLabel('offline'))
      .finally(() => setWaking(false));
  }, []);

  async function enterEmail(addr: string, name?: string) {
    const trimmed = addr.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      setError('Enter a valid email address');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await emailLogin(trimmed, name?.trim() || undefined);
      await setItem(config.lastEmailKey, trimmed);
      await signIn(result.accessToken, { ...result.user, isGuest: false, email: trimmed });
      router.replace(result.user.onboardingComplete ? '/(tabs)' : '/(auth)/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not connect. Check your internet.');
    } finally {
      setLoading(false);
    }
  }

  async function enterGuest() {
    setLoading(true);
    setError(null);
    try {
      const deviceId = await getOrCreateDeviceId();
      const result = await guestLogin(deviceId, displayName.trim() || 'Guest');
      await signIn(result.accessToken, { ...result.user, isGuest: true });
      router.replace(result.user.onboardingComplete ? '/(tabs)' : '/(auth)/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start guest play.');
    } finally {
      setLoading(false);
    }
  }

  const canEmail = isValidEmail(email) && !loading;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#FFFEFB', '#F3FAF7', '#FAF8F4']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) + 28 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <Image
              source={require('../../assets/wonderland_banner.jpg')}
              style={styles.heroImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(255,254,251,0.05)', 'rgba(250,248,244,0.55)', '#FAF8F4']}
              locations={[0.2, 0.72, 1]}
              style={styles.heroFade}
            />
            <View style={styles.mathDecor}>
              <Text style={[styles.mathGlyph, { top: 18, left: 16 }]}>π</Text>
              <Text style={[styles.mathGlyph, { top: 28, right: 22 }]}>√</Text>
              <Text style={[styles.mathGlyph, { bottom: 36, left: 28 }]}>Σ</Text>
              <Text style={[styles.mathGlyph, { bottom: 28, right: 18 }]}>∞</Text>
            </View>
            <View style={styles.brandBlock}>
              <View style={styles.markWrap}>
                <Image source={require('../../assets/icon.png')} style={styles.mark} />
              </View>
              <Text style={styles.brand}>WonderRank</Text>
              <Text style={styles.tagline}>Aptitude practice that ranks you</Text>
            </View>
          </View>

          <Text style={styles.headline}>Practice. Play. Climb.</Text>
          <Text style={styles.subhead}>
            Maths, English & Reasoning — practice topics and climb ranks.
          </Text>

          <View style={styles.modeRow}>
            <Pressable
              onPress={() => setMode('email')}
              style={[styles.modeChip, mode === 'email' && styles.modeChipOn]}
            >
              <Text style={[styles.modeLabel, mode === 'email' && styles.modeLabelOn]}>Email</Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('guest')}
              style={[styles.modeChip, mode === 'guest' && styles.modeChipOn]}
            >
              <Text style={[styles.modeLabel, mode === 'guest' && styles.modeLabelOn]}>Guest</Text>
            </Pressable>
          </View>

          {mode === 'email' ? (
            <>
              {lastEmail ? (
                <Pressable
                  disabled={loading}
                  onPress={() => void enterEmail(lastEmail)}
                  style={({ pressed }) => [styles.resumeRow, pressed && styles.pressed]}
                >
                  <View style={styles.resumeAvatar}>
                    <Ionicons name="mail" size={16} color={colors.brandBlue} />
                  </View>
                  <View style={styles.resumeText}>
                    <Text style={styles.resumeName}>{lastEmail}</Text>
                    <Text style={styles.resumeHint}>Continue — progress synced to your email</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={18} color={colors.brandBlue} />
                </Pressable>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Email</Text>
                <TextInput
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="go"
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    if (error) setError(null);
                  }}
                  onSubmitEditing={() => void enterEmail(email, displayName)}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Display name (optional)</Text>
                <TextInput
                  autoCapitalize="words"
                  autoCorrect={false}
                  placeholder="name"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={displayName}
                  onChangeText={setDisplayName}
                />
              </View>

              <Pressable
                disabled={!canEmail}
                onPress={() => void enterEmail(email, displayName)}
                style={({ pressed }) => [
                  styles.cta,
                  !canEmail && styles.ctaDisabled,
                  pressed && canEmail && styles.pressed,
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.ctaLabel}>Continue with email</Text>
                )}
              </Pressable>
              <Text style={styles.footnote}>
                Same email on another phone → your progress comes with you.
              </Text>
            </>
          ) : (
            <>
              <View style={styles.guestCard}>
                <Ionicons name="phone-portrait-outline" size={22} color={colors.brandBlue} />
                <Text style={styles.guestTitle}>Play as guest</Text>
                <Text style={styles.guestBody}>
                  Your progress stays on this device only. Uninstall or switch phones and it
                  won&apos;t follow you.
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>What should we call you? (optional)</Text>
                <TextInput
                  autoCapitalize="words"
                  placeholder="Guest"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  value={displayName}
                  onChangeText={setDisplayName}
                />
              </View>

              <Pressable
                disabled={loading}
                onPress={() => void enterGuest()}
                style={({ pressed }) => [styles.cta, pressed && !loading && styles.pressed]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.ctaLabel}>Continue as guest</Text>
                )}
              </Pressable>
              <Text style={styles.footnote}>Want cloud save later? Sign in with email instead.</Text>
            </>
          )}

          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={15} color={colors.errorSoft} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {waking ? (
            <Text style={styles.footnote}>Waking servers… first open after idle can take up to a minute.</Text>
          ) : null}

          <Text style={styles.buildTag}>
            v{APP_VERSION} · {apiLabel}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F4' },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: space.lg, gap: space.md },
  hero: {
    height: 188,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: 4,
    ...elevation.soft,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroFade: {
    ...StyleSheet.absoluteFillObject,
  },
  mathDecor: {
    ...StyleSheet.absoluteFillObject,
  },
  mathGlyph: {
    position: 'absolute',
    color: 'rgba(15,107,92,0.28)',
    fontSize: 22,
    fontWeight: '800',
  },
  brandBlock: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 16,
    gap: 4,
  },
  markWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    ...elevation.soft,
  },
  mark: { width: 48, height: 48, borderRadius: 12 },
  brand: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  tagline: {
    color: colors.brandBlue,
    fontSize: 13,
    fontWeight: '600',
  },
  headline: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  subhead: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginBottom: 4 },
  modeRow: { flexDirection: 'row', gap: 10, marginBottom: 2 },
  modeChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    alignItems: 'center',
  },
  modeChipOn: { borderColor: colors.brandBlue, backgroundColor: colors.brandTint },
  modeLabel: { color: colors.textSecondary, fontWeight: '600', fontSize: 14 },
  modeLabelOn: { color: colors.brandBlue, fontWeight: '700' },
  resumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.brandTint,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  resumeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeText: { flex: 1 },
  resumeName: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  resumeHint: { color: colors.textSecondary, fontSize: 12, marginTop: 1 },
  field: { gap: 6, marginTop: 2 },
  fieldLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 16,
  },
  guestCard: {
    backgroundColor: colors.brandTint,
    borderRadius: radius.lg,
    padding: 16,
    gap: 6,
  },
  guestTitle: { color: colors.textPrimary, fontWeight: '700', fontSize: 16 },
  guestBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: { color: colors.errorSoft, fontSize: 13, flex: 1 },
  cta: {
    marginTop: 8,
    backgroundColor: colors.brandBlue,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },
  ctaDisabled: { backgroundColor: colors.locked },
  pressed: { opacity: 0.85 },
  ctaLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  footnote: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: 6 },
  buildTag: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    opacity: 0.7,
  },
});
