import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { RainyIslandPlayer } from '@/components/islands/RainyIslandPlayer';

export default function RainyIslandScreen() {
  useLockedOrientation('landscape');
  return <RainyIslandPlayer />;
}
