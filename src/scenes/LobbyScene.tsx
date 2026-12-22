import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { BENCHES, PORTAL_ANGLES, PORTAL_RADIUS, TERRACE_Y, arcPoint, lobbyWorld } from '../data/layout'
import { LOBBY_DECOR, LOBBY_MODELS, LOBBY_PLANTERS } from '../data/phDecor'
import { STAGES, stageScene, type Stage } from '../data/stages'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import Fireworks from '../game/Fireworks'
import { InteractionSystem, useInteractable } from '../game/interaction'
import { Plaza, Wall, WallBanners } from '../game/lobbyStructures'
import { PhBench, PhDecor, PhLamp, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import Portal, { liveStage } from '../game/Portal'
import { Bushes, Flowers, GrassField, Lamp, Trees } from '../game/props'
import Robot from '../game/Robot'
import { runtime } from '../game/runtime'
import { Castle, Ground, Houses } from '../game/structures'
import { useDemo } from '../state/demo'
import { useG } from '../state/profile'
import { useProgress } from '../state/progress'
import { ROBOT_LINES, goToScene, showToast } from '../state/ui'

const LAMP_ANGLES = [-32, -16, 0, 16, 32, -48, 48]

function PortalInteractable({ stage, angle }: { stage: Stage; angle: number }) {
  const p = arcPoint(angle, PORTAL_RADIUS - 0.8)
  useInteractable({
    id: `portal-${stage.id}`,
    x: p.x,
    z: p.z,
    radius: 3,
    label: stage.name,
    onInteract: () => {
      const done = useProgress.getState().stagesCompleted
      const live = liveStage(stage, done)
      if (live.locked) {
        runtime.shake[stage.id] = performance.now()
        showToast('Този етап е заключен 🔒')
      } else if (!stage.built) {
        showToast('Очаквай следващото приключение!')
      } else {
        goToScene(stageScene(stage.id))
      }
    },
  })
  return null
}

export default function LobbyScene() {
  usePhPreload(LOBBY_MODELS)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)
  const stagesCompleted = useProgress((s) => s.stagesCompleted)
  const gameComplete = useProgress((s) => s.stagesCompleted.includes(6))
  const demo = useDemo((s) => s.demoUnlock)
  const gx = useG()
  const live = useMemo(() => STAGES.map((s) => liveStage(s, stagesCompleted, demo || undefined)), [stagesCompleted, demo])
  const lines = useMemo(
    () =>
      gameComplete
        ? [
            gx('Браво! Завърши всички светове! Ти си Кибер герой!', 'Браво! Завърши всички светове! Ти си Кибер героиня!'),
            'Можеш да посетиш всеки свят отново, когато поискаш!',
            ROBOT_LINES[2],
          ]
        : ROBOT_LINES,
    [gameComplete, gx],
  )

  return (
    <>
      <Ground />
      <GrassField />
      <Plaza />
      <Wall />
      <Castle position={[0, 0, -78]} />
      <WallBanners />
      <Houses />
      <Trees />
      <Bushes />
      <Flowers />
      <PhPlanters items={LOBBY_PLANTERS} y={0.1} />
      <PhDecor items={LOBBY_DECOR} />

      {PORTAL_ANGLES.map((a, i) => {
        const p = arcPoint(a, PORTAL_RADIUS)
        return (
          <group key={STAGES[i].id} position={[p.x, TERRACE_Y, p.z]} rotation={[0, p.rotY, 0]}>
            <Portal stage={live[i]} />
          </group>
        )
      })}
      {LAMP_ANGLES.map((a) => {
        const p = arcPoint(a, PORTAL_RADIUS + 0.2)
        return <Lamp key={a} position={[p.x, TERRACE_Y, p.z]} />
      })}
      <PhLamp position={[-13.2, 0, 4]} />
      <PhLamp position={[13.2, 0, 4]} />
      {BENCHES.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} />
      ))}

      <Robot lines={lines} />
      {gameComplete && <Fireworks />}

      {STAGES.map((s, i) => (
        <PortalInteractable key={s.id} stage={s} angle={PORTAL_ANGLES[i]} />
      ))}
      <InteractionSystem />
      <Player ref={player} rig={rig} world={lobbyWorld} />
      <CameraController target={player} rig={rig} world={lobbyWorld} />
    </>
  )
}
