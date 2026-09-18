import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { RainyIslandPlayer } from '@/components/islands/RainyIslandPlayer';

export default function BurningCanyonScreen() {
  useLockedOrientation('landscape');
  return <RainyIslandPlayer islandId="burning_canyon" />;
}
