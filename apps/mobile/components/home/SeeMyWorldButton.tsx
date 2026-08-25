import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { FEATURES } from '@/constants/featureFlags';

/** Always-visible entry to My World — shown on Home regardless of API load state. */
export function SeeMyWorldButton() {
  if (!FEATURES.myWorld) return null;

  return (
    <View style={styles.wrap}>
      <Button title="SEE MY WORLD" variant="primary" onPress={() => router.push('/my-world')} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
});
