import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import {
  BANNERS_B,
  BENCHES_B,
  BROWSING_STATIONS,
  EXIT_PORTAL_B,
  LAMPS_B,
  LIFEGUARD_LOOK,
  LIFEGUARD_POS,
  LOBBY_GATE_B,
  ROBOT_POS_B,
  SEA_BLUE,
  SILVER,
  browsingWorld,
  robotLinesB,
} from '../data/browsingLayout'
import { BROWSING } from '../data/phStages'
import type { Stage } from '../data/stages'
import { Boardwalk, BeachFence, FarHills, Gulls, Lighthouse, SandIsland, SandRocks, Sea } from '../game/BrowsingWorld'
import { Boats, BeachSets, Huts, Palms, Pier, SandBuoys, SeaBuoys } from '../game/BrowsingProps'
import { CompassTable, LifeguardTower, Newsstand } from '../game/BrowsingStations'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import { InteractionSystem, useInteractable } from '../game/interaction'
import LifeguardNpc from '../game/LifeguardNpc'
import { PhBench, PhDecor, PhLamp, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import { PrivacyStation } from '../game/PrivacyStation'
import Robot from '../game/Robot'
import { ExitPortal, LobbyGate } from '../game/stageExits'
import { BannerPole } from '../game/structures'
import { useG } from '../state/profile'
import { useProgress } from '../state/progress'
import { openMission } from '../state/ui'

const NEXT_B: Stage = { id: 6, name: 'Към: Финално предизвикателство', color: '#ffc83d', symbol: 'padlock', locked: true, built: false }
const EXIT_BURST = { color: '#ffd36b', spark: '#fff2b0' }

function Lifeguard() {
  useInteractable({
    id: 'lifeguard',
    x: LIFEGUARD_POS.x,
    z: LIFEGUARD_POS.z,
    radius: 2.6,
    label: 'Мисия 2: Спасителят',
    onInteract: () => openMission(15),
  })
  return <LifeguardNpc pos={LIFEGUARD_POS} lookAt={LIFEGUARD_LOOK} />
}

function RobotB() {
  const d14 = useProgress((s) => !!s.missions[14])
  const d15 = useProgress((s) => !!s.missions[15])
  const d16 = useProgress((s) => !!s.missions[16])
  const gl = useG()
  const lines = useMemo(() => robotLinesB({ 14: d14, 15: d15, 16: d16 }, gl), [d14, d15, d16, gl])
  return <Robot pos={ROBOT_POS_B} idleLook={{ x: 0, z: -6 }} lines={lines} />
}

export default function BrowsingScene() {
  usePhPreload(BROWSING.models)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)
  return (
    <>
      <Sea />
      <SandIsland />
      <FarHills />
      <Lighthouse />
      <Gulls />
      <SandRocks />
      <Boardwalk />
      <Pier />
      <Boats />
      <SeaBuoys />
      <SandBuoys />
      <BeachFence />
      <Palms />
      <Huts />
      <BeachSets />

      <PhDecor items={BROWSING.decor} />
      <PhPlanters items={BROWSING.planters} />

      <CompassTable />
      <LifeguardTower />
      <Newsstand />

      {BANNERS_B.map(([x, z, h, k]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <BannerPole height={h} w={1.4} h={h * 0.5} color={k === 's' ? SILVER : SEA_BLUE} />
        </group>
      ))}
      {LAMPS_B.map(([x, z]) => (
        <PhLamp key={`${x},${z}`} position={[x, 0, z]} />
      ))}
      {BENCHES_B.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}

      {BROWSING_STATIONS.map((d) => (
        <PrivacyStation key={d.id} def={d} onInteract={() => openMission(d.id)} />
      ))}
      <Lifeguard />

      <RobotB />

      <ExitPortal
        x={EXIT_PORTAL_B.x}
        z={EXIT_PORTAL_B.z}
        rotY={EXIT_PORTAL_B.rotY}
        talkX={EXIT_PORTAL_B.talkX}
        stageId={5}
        to="final"
        badge="6"
        next={NEXT_B}
        burst={EXIT_BURST}
      />
      <LobbyGate x={LOBBY_GATE_B.x} z={LOBBY_GATE_B.z} rotY={LOBBY_GATE_B.rotY} talkZ={LOBBY_GATE_B.talkZ} />

      <InteractionSystem />
      <Player ref={player} rig={rig} world={browsingWorld} />
      <CameraController target={player} rig={rig} world={browsingWorld} />
    </>
  )
}
