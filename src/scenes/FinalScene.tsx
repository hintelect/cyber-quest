import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import {
  BENCHES_F,
  BUSHES_F,
  FINAL_STATIONS,
  FLOWER_SPOTS_F,
  GATE17,
  FIREWORKS_F,
  GLITCH_POS,
  LOBBY_GATE_F,
  ROBOT_POS_F,
  TREES_F,
  VICTORY_PORTAL,
  finalMissionLock,
  finalWorld,
  robotLinesF,
} from '../data/finalLayout'
import { FINAL } from '../data/phStages'
import { SHOWCASE } from '../showcase/boot'
import type { Stage } from '../data/stages'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import { CastleGate, HedgeMaze } from '../game/FinalStations'
import { CourtFloor, CourtWalls, Fires, FlowerPots, FloorEmblem, GoldBanners, WallEmblem } from '../game/FinalWorld'
import Fireworks from '../game/Fireworks'
import GlitchNpc from '../game/GlitchNpc'
import { InteractionSystem, useInteractable } from '../game/interaction'
import { PhBench, PhDecor, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import Portal from '../game/Portal'
import { PrivacyStation } from '../game/PrivacyStation'
import { Bushes, Flowers, TreeSet, type TreeItem } from '../game/props'
import Robot from '../game/Robot'
import { GateWall, UnlockBurst } from '../game/stageKit'
import { LobbyGate } from '../game/stageExits'
import { Ground } from '../game/structures'
import { useDemo } from '../state/demo'
import { useFinale } from '../state/finale'
import { useProfile } from '../state/profile'
import { useProgress } from '../state/progress'
import { goToScene, openMission, showToast, type MissionId } from '../state/ui'

const TREES: TreeItem[] = TREES_F.map(([x, z, s, kind]) => ({ x, z, s, kind }))
const VICTORY_STAGE: Stage = { id: 6, name: 'Победа! Към лобито', color: '#ffc83d', symbol: 'star', locked: false, built: true }
const ROBOT_LOOK = { x: 0, z: -6 }

function openFinal(id: MissionId) {
  const lock = finalMissionLock(id, useProgress.getState().missions)
  if (lock) showToast(lock)
  else openMission(id)
}

function ExtraInteractables() {
  useInteractable({
    id: 'glitch',
    x: GLITCH_POS.x,
    z: GLITCH_POS.z,
    radius: 4.6,
    label: 'Мисия 3: Битката с Глич',
    onInteract: () => openFinal(19),
  })
  useInteractable({
    id: 'castle-gate',
    x: GATE17.x + 2.4,
    z: GATE17.z,
    radius: 3.0,
    label: 'Мисия 1: Портата с паролата',
    onInteract: () => openFinal(17),
  })
  return null
}

function VictoryInteractable() {
  useInteractable({
    id: 'victory-portal',
    x: VICTORY_PORTAL.talkX,
    z: VICTORY_PORTAL.z,
    radius: 3.2,
    label: 'Златният портал към лобито',
    onInteract: () => goToScene('lobby'),
  })
  return null
}

function VictoryPortal() {
  const demo = useDemo((s) => s.demoUnlock)
  const realDone = useProgress((s) => s.stagesCompleted.includes(6))
  const defeatPlaying = useFinale((s) => s.defeatPlaying)
  const celebrating = useFinale((s) => s.celebrating)
  const ended = realDone && !defeatPlaying && !celebrating
  const open = demo || SHOWCASE || ended

  return (
    <group position={[VICTORY_PORTAL.x, 0, VICTORY_PORTAL.z]} rotation-y={VICTORY_PORTAL.rotY}>
      {open && (
        <>
          <GateWall />
          <Portal stage={VICTORY_STAGE} badge="" />
        </>
      )}
      <UnlockBurst unlocked={ended} color="#ffd36b" spark="#fff2b0" />
      {open && <VictoryInteractable />}
    </group>
  )
}

function RobotF() {
  const d17 = useProgress((s) => s.missions[17] === true)
  const d18 = useProgress((s) => s.missions[18] === true)
  const d19 = useProgress((s) => s.missions[19] === true)
  const stageDone = useProgress((s) => s.stagesCompleted.includes(6))
  const defeatPlaying = useFinale((s) => s.defeatPlaying)
  const celebrating = useFinale((s) => s.celebrating)
  const girl = useProfile((s) => s.gender === 'girl')
  const phase = stageDone ? (defeatPlaying || celebrating ? 'ending' : 'won') : 'play'
  const lines = useMemo(() => robotLinesF({ 17: d17, 18: d18, 19: d19 }, girl, phase), [d17, d18, d19, girl, phase])
  return <Robot pos={ROBOT_POS_F} idleLook={ROBOT_LOOK} lines={lines} />
}

function FinalFireworks() {
  const realDone = useProgress((s) => s.stagesCompleted.includes(6))
  const defeatPlaying = useFinale((s) => s.defeatPlaying)
  return realDone && !defeatPlaying ? <Fireworks center={FIREWORKS_F} spread={16} /> : null
}

export default function FinalScene() {
  usePhPreload(FINAL.models)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)
  return (
    <>
      <Ground />
      <CourtFloor />
      <CourtWalls />
      <WallEmblem />
      <FloorEmblem />
      <GoldBanners />
      <Fires />
      <CastleGate />
      <HedgeMaze />
      <FlowerPots />
      <TreeSet trees={TREES} shadow />
      <Bushes items={BUSHES_F} />
      <Flowers spots={FLOWER_SPOTS_F} />
      <PhPlanters items={FINAL.planters} />
      <PhDecor items={FINAL.decor} />
      {BENCHES_F.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}

      <GlitchNpc />
      {FINAL_STATIONS.map((d) => (
        <PrivacyStation key={d.id} def={d} onInteract={() => openFinal(d.id)} />
      ))}
      <ExtraInteractables />

      <RobotF />
      <VictoryPortal />
      <FinalFireworks />
      <LobbyGate x={LOBBY_GATE_F.x} z={LOBBY_GATE_F.z} rotY={LOBBY_GATE_F.rotY} talkZ={LOBBY_GATE_F.talkZ} />

      <InteractionSystem />
      <Player ref={player} rig={rig} world={finalWorld} />
      <CameraController target={player} rig={rig} world={finalWorld} />
    </>
  )
}
