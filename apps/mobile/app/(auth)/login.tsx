import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';
import { config } from '@/constants/config';
import { devLogin } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';

export default function LoginScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDevLogin() {
    const name = displayName.trim();
    if (name.length < 2) {
      setError('Enter at least 2 characters');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await devLogin(name);
      await signIn(result.accessToken, result.user);
      if (result.user.onboardingComplete) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={[...gradients.home]} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inner}
      >
        <View style={styles.hero}>
          <Text style={styles.logo}>BANKEZ</Text>
          <Text style={styles.tagline}>Your prep. Your world.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>DEV LOGIN</Text>
          <Text style={styles.hint}>Phase 1 testing — Firebase auth comes later</Text>
          <Text style={styles.apiHint}>API: {config.apiUrl}</Text>
          <TextInput
            autoCapitalize="words"
            placeholder="Display name"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            onSubmitEditing={() => void handleDevLogin()}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {loading ? (
            <ActivityIndicator color={colors.neonCyan} />
          ) : (
            <Button title="ENTER YOUR WORLD" onPress={() => void handleDevLogin()} />
          )}
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 32,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    color: colors.textPrimary,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: 4,
  },
  tagline: {
    color: colors.textSecondary,
    fontSize: 16,
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 12,
  },
  label: {
    color: colors.neonCyan,
    fontWeight: '800',
    letterSpacing: 1,
    fontSize: 12,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
  },
  apiHint: {
    color: colors.textMuted,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: {
    color: colors.errorSoft,
    fontSize: 13,
    fontWeight: '600',
  },
});
