import { useLockedOrientation } from '@/hooks/useLockedOrientation';
import { AdventurePlayer } from '@/components/adventure/AdventurePlayer';

export default function BellwaterIslandScreen() {
  useLockedOrientation('landscape');
  return <AdventurePlayer islandId="bellwater" />;
}
