import { PlayerControllerKinematic } from '@/components/world3d/game/PlayerController.kinematic';
import type { GameRefs } from '@/components/world3d/game/gameState';
import type { MyWorldData, WorldPlacement } from '@/types';

type Props = {
  world: MyWorldData;
  refs: React.MutableRefObject<GameRefs>;
  onNearEnterChange: (p: WorldPlacement | null) => void;
  onNearQuizChange: (near: boolean) => void;
};

/** Stable third-person controller + blocky 3D character on all platforms. */
export function PlayerController(props: Props) {
  return <PlayerControllerKinematic {...props} />;
}

export { QUIZ_X, QUIZ_Z } from '@/components/world3d/game/PlayerController.kinematic';
