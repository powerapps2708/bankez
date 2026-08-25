import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';

export function QuickStartRow() {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>QUICK START</Text>
      <View style={styles.row}>
        {FEATURES.worldMap ? (
          <View style={styles.item}>
            <Button title="World Map" variant="secondary" onPress={() => router.push('/(tabs)/games')} />
          </View>
        ) : null}
        <View style={styles.item}>
          <Button title="Practice" variant="secondary" onPress={() => router.push('/(tabs)/practice')} />
        </View>
        <View style={styles.item}>
          <Button title="Mock Test" variant="secondary" onPress={() => router.push('/(tabs)/tests')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  row: { flexDirection: 'row', gap: 8 },
  item: { flex: 1 },
});
