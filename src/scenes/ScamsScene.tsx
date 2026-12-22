import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import {
  BANNERS_S,
  BENCHES_S,
  BUSHES_S,
  EXIT_PORTAL_S,
  FOREST_S,
  GRASS_S,
  HOUSES_FAR_S,
  LAMPS_S,
  LOBBY_GATE_S,
  MERCHANT_LOOK,
  MERCHANT_POS,
  ORANGE,
  ROBOT_POS_S,
  SCAM_STATIONS,
  TREES_S,
  robotLinesS,
  scamsWorld,
} from '../data/scamsLayout'
import { SCAMS } from '../data/phStages'
import { STAGES } from '../data/stages'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import { InteractionSystem, useInteractable } from '../game/interaction'
import MerchantNpc from '../game/MerchantNpc'
import { PhBench, PhDecor, PhLamp, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import { PrivacyStation } from '../game/PrivacyStation'
import { Bushes, GrassField, TreeSet, type TreeItem } from '../game/props'
import Robot from '../game/Robot'
import { Balloons, Booths, FairGround, FerrisWheel, FortuneWheel, LightStrings, RoundTents } from '../game/ScamsProps'
import { ArcadeBooth, MerchantTent, ShopBooth } from '../game/ScamsStations'
import { ExitPortal, LobbyGate } from '../game/stageExits'
import { BannerPole, Ground, Houses } from '../game/structures'
import { useProfile } from '../state/profile'
import { useProgress } from '../state/progress'
import { openMission } from '../state/ui'

const NEAR_TREES_S: TreeItem[] = TREES_S.map(([x, z, s, kind]) => ({ x, z, s, kind }))
const NEXT_S = { ...STAGES[4], name: `Към: ${STAGES[4].name}` }
const ROBOT_LOOK_S = { x: 0, z: -6 }
const EXIT_BURST = { color: '#bcd8ff', spark: '#eaf3ff' }

function RobotS() {
  const d11 = useProgress((s) => s.missions[11] === true)
  const d12 = useProgress((s) => s.missions[12] === true)
  const d13 = useProgress((s) => s.missions[13] === true)
  const girl = useProfile((s) => s.gender === 'girl')
  const lines = useMemo(
    () => robotLinesS((id) => (id === 11 ? d11 : id === 12 ? d12 : d13), (m, f) => (girl ? f : m)),
    [d11, d12, d13, girl],
  )
  return <Robot pos={ROBOT_POS_S} idleLook={ROBOT_LOOK_S} lines={lines} />
}

function Merchant() {
  useInteractable({
    id: 'merchant',
    x: MERCHANT_POS.x,
    z: MERCHANT_POS.z,
    radius: 2.5,
    label: 'Мисия 2: Търговецът',
    onInteract: () => openMission(12),
  })
  return <MerchantNpc pos={MERCHANT_POS} lookAt={MERCHANT_LOOK} />
}

export default function ScamsScene() {
  usePhPreload(SCAMS.models)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)

  return (
    <>
      <Ground />
      <GrassField tufts={GRASS_S} />
      <FairGround />
      <Houses specs={HOUSES_FAR_S} />
      <FerrisWheel />
      <TreeSet trees={NEAR_TREES_S} shadow />
      <TreeSet trees={FOREST_S} shadow={false} />
      <Bushes items={BUSHES_S} />
      <PhPlanters items={SCAMS.planters} />
      <PhDecor items={SCAMS.decor} />
      <RoundTents />
      <Booths />
      <ArcadeBooth />
      <ShopBooth />
      <MerchantTent />
      <FortuneWheel />
      <LightStrings />
      <Balloons />
      {BANNERS_S.map(([x, z, h]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <BannerPole height={h} w={1.4} h={h * 0.5} color={ORANGE} />
        </group>
      ))}
      {LAMPS_S.map(([x, z]) => (
        <PhLamp key={`${x},${z}`} position={[x, 0, z]} />
      ))}
      {BENCHES_S.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}

      {SCAM_STATIONS.map((def) => (
        <PrivacyStation key={def.id} def={def} onInteract={() => openMission(def.id)} />
      ))}
      <Merchant />
      <RobotS />

      <ExitPortal
        x={EXIT_PORTAL_S.x}
        z={EXIT_PORTAL_S.z}
        rotY={EXIT_PORTAL_S.rotY}
        talkX={EXIT_PORTAL_S.talkX}
        stageId={4}
        to="browsing"
        next={NEXT_S}
        badge="5"
        burst={EXIT_BURST}
      />
      <LobbyGate x={LOBBY_GATE_S.x} z={LOBBY_GATE_S.z} rotY={LOBBY_GATE_S.rotY} talkZ={LOBBY_GATE_S.talkZ} />

      <InteractionSystem />
      <Player ref={player} rig={rig} world={scamsWorld} />
      <CameraController target={player} rig={rig} world={scamsWorld} />
    </>
  )
}
