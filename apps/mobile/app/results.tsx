import { router } from 'expo-router';
import { SessionResultsScreen } from '@/components/session/SessionResultsScreen';
import { useRewardStore } from '@/stores/rewardStore';

export default function ResultsRoute() {
  const results = useRewardStore((s) => s.lastResults);
  const clearResults = useRewardStore((s) => s.clearResults);

  if (!results) {
    router.replace('/(tabs)');
    return null;
  }

  function goHome() {
    clearResults();
    if (results.sessionType === 'arena') {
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
      onMyWorld={results.sessionType !== 'exam' && results.sessionType !== 'arena' ? goMyWorld : undefined}
    />
  );
}
