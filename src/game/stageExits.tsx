import { isStageCleared, type Stage } from '../data/stages'
import { useDemo } from '../state/demo'
import { useProgress } from '../state/progress'
import { goToScene, showToast, type SceneId } from '../state/ui'
import { useInteractable } from './interaction'
import Portal, { LOBBY_GATE_STAGE, exitPortalStage } from './Portal'
import { runtime } from './runtime'
import { GateWall, UnlockBurst } from './stageKit'

interface ExitPortalProps {
  x: number
  z: number
  rotY: number
  talkX: number
  next: Stage
  badge: string
  stageId: number
  to: SceneId
  burst: { color: string; spark: string }
}

/** Exit portal of a stage scene (02b §0.6): teleports to `to` once `stageId` is cleared, otherwise shakes and toasts. */
export function ExitPortal({ x, z, rotY, talkX, next, badge, stageId, to, burst }: ExitPortalProps) {
  const demo = useDemo((s) => s.demoUnlock)
  const unlocked = useProgress((s) => isStageCleared(stageId, s.stagesCompleted, demo || undefined))

  useInteractable({
    id: 'exit-portal',
    x: talkX,
    z,
    radius: 3.2,
    label: 'Портал към следващия етап',
    onInteract: () => {
      if (unlocked) goToScene(to)
      else {
        runtime.shake[next.id] = performance.now()
        showToast('Завърши трите мисии, за да отключиш портала!')
      }
    },
  })

  return (
    <group position={[x, 0, z]} rotation-y={rotY}>
      <GateWall />
      <Portal stage={exitPortalStage(next, unlocked)} badge={badge} />
      <UnlockBurst unlocked={unlocked} color={burst.color} spark={burst.spark} />
    </group>
  )
}

/** Back-to-lobby gate. */
export function LobbyGate({ x, z, rotY, talkZ }: { x: number; z: number; rotY: number; talkZ: number }) {
  useInteractable({
    id: 'lobby-gate',
    x,
    z: talkZ,
    radius: 3.0,
    label: 'Обратно към лобито',
    onInteract: () => goToScene('lobby'),
  })

  return (
    <group position={[x, 0, z]} rotation-y={rotY}>
      <GateWall />
      <Portal stage={LOBBY_GATE_STAGE} badge="" />
    </group>
  )
}
