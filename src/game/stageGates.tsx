import { useMemo } from 'react'
import { isStageCleared, type Stage } from '../data/stages'
import { useDemo } from '../state/demo'
import { useProgress } from '../state/progress'
import { goToScene, showToast, type SceneId } from '../state/ui'
import { useInteractable } from './interaction'
import Portal, { LOBBY_GATE_STAGE, exitPortalStage } from './Portal'
import { runtime } from './runtime'
import { GateWall, UnlockBurst } from './stageKit'

export interface ExitPortalProps {
  x: number
  z: number
  y?: number
  rotY: number
  talk: { x: number; z: number }
  clearStage: number
  next: Stage
  badge: string
  burst: { color: string; spark: string }
  target: SceneId
  lockedToast: string
}

/** Exit portal of a stage scene: teleports to `target` once `clearStage` is cleared, otherwise shakes and toasts. */
export function StageExitPortal(p: ExitPortalProps) {
  const stagesCompleted = useProgress((s) => s.stagesCompleted)
  const demo = useDemo((s) => s.demoUnlock)
  const unlocked = isStageCleared(p.clearStage, stagesCompleted, demo || undefined)
  const stage = useMemo(() => exitPortalStage(p.next, unlocked), [p.next, unlocked])

  useInteractable({
    id: 'exit-portal',
    x: p.talk.x,
    z: p.talk.z,
    radius: 3.2,
    label: 'Портал към следващия етап',
    onInteract: () => {
      if (isStageCleared(p.clearStage, useProgress.getState().stagesCompleted)) {
        goToScene(p.target)
      } else {
        runtime.shake[p.next.id] = performance.now()
        showToast(p.lockedToast)
      }
    },
  })

  return (
    <group position={[p.x, p.y ?? 0, p.z]} rotation={[0, p.rotY, 0]}>
      <GateWall />
      <Portal stage={stage} badge={p.badge} />
      {/* UnlockBurst places itself at portal-local (0, 1.7, 0.5) */}
      <UnlockBurst unlocked={unlocked} color={p.burst.color} spark={p.burst.spark} />
    </group>
  )
}

/** Back-to-lobby gate. */
export function LobbyGatePortal({ x, z, y = 0, rotY, talk }: { x: number; z: number; y?: number; rotY: number; talk: { x: number; z: number } }) {
  useInteractable({
    id: 'lobby-gate',
    x: talk.x,
    z: talk.z,
    radius: 3.0,
    label: 'Обратно към лобито',
    onInteract: () => goToScene('lobby'),
  })

  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      <GateWall />
      <Portal stage={LOBBY_GATE_STAGE} badge="" />
    </group>
  )
}
