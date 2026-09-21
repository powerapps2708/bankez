import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, elevation, radius, space } from '@/constants/colors';
import { FEATURES } from '@/constants/featureFlags';

export function BellwaterIslandCard() {
  if (!FEATURES.bellwaterAdventure) return null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/bellwater-island')}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <Image
        source={require('../../assets/wonderland_banner.jpg')}
        style={styles.image}
        resizeMode="cover"
      />
      <LinearGradient
        colors={['transparent', 'rgba(10,40,35,0.55)', 'rgba(8,30,28,0.82)']}
        locations={[0.2, 0.65, 1]}
        style={styles.scrim}
      />
      <View style={styles.copy}>
        <Text style={styles.kicker}>Your world</Text>
        <Text style={styles.title}>Wonderland</Text>
        <View style={styles.enterPill}>
          <Text style={styles.enter}>Enter →</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    minHeight: 148,
    ...elevation.soft,
  },
  pressed: { opacity: 0.94 },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
  },
  copy: {
    padding: space.lg,
    justifyContent: 'flex-end',
    minHeight: 148,
    gap: 4,
  },
  kicker: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: '#FFFDF8',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  enterPill: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  enter: { color: '#FFFDF8', fontWeight: '700', fontSize: 13 },
});
