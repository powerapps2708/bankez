import { router } from 'expo-router';
import { useEffect } from 'react';
import { SessionResultsScreen } from '@/components/session/SessionResultsScreen';
import { FEATURES } from '@/constants/featureFlags';
import { useRewardStore } from '@/stores/rewardStore';

export default function ResultsRoute() {
  const results = useRewardStore((s) => s.lastResults);
  const clearResults = useRewardStore((s) => s.clearResults);

  useEffect(() => {
    if (!results) {
      router.replace('/(tabs)');
    }
  }, [results]);

  if (!results) {
    return null;
  }

  function goHome() {
    clearResults();
    if (FEATURES.arena && results.sessionType === 'arena') {
      router.replace('/arena');
      return;
    }
    router.replace('/(tabs)');
  }

  function goMyWorld() {
    clearResults();
    router.replace('/my-world');
  }

  return (
    <SessionResultsScreen
      results={results}
      onContinue={goHome}
      onMyWorld={
        FEATURES.myWorld && results.sessionType !== 'exam' && results.sessionType !== 'arena'
          ? goMyWorld
          : undefined
      }
    />
  );
}
