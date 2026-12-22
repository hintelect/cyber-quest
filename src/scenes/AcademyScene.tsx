import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import {
  ACADEMY_PLANTERS,
  BANNER_POLES_A,
  BENCHES_A,
  BUSHES_A,
  COURT_Y,
  DECOR_A,
  LAMPS_A,
  NEAR_TREES_A,
  NEXT_STAGE_ACADEMY,
  NPC_LOOK,
  NPC_POS,
  ROBOT_LOOK_ACADEMY,
  ROBOT_POS_ACADEMY,
  SIGNBOARD,
  STATIONS,
  academyRobotLines,
} from '../data/academyLayout'
import { FLOWERS_A, FOREST_A, GRASS_A, HOUSES_A, academyWorld } from '../data/academyScatter'
import { ACADEMY_MODELS } from '../data/phDecor'
import { AcademyBuilding, Courtyard, Fences } from '../game/Academy'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import { InfoSignboard } from '../game/InfoSignboard'
import { InteractionSystem, useInteractable } from '../game/interaction'
import { preloadModels } from '../game/models'
import { PhBench, PhDecor, PhLamp, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import { Bushes, Flowers, GrassField, TreeSet, type TreeItem } from '../game/props'
import Robot from '../game/Robot'
import ScammerNpc from '../game/ScammerNpc'
import { LobbyGatePortal, StageExitPortal } from '../game/stageGates'
import MissionStation from '../game/Station'
import { BannerPole, Castle, Ground, Houses } from '../game/structures'
import { useG } from '../state/profile'
import { useProgress } from '../state/progress'
import { openMission } from '../state/ui'

// The scammer GLB is not in ACADEMY_MODELS; fetch it when the idle preload imports this chunk.
preloadModels(['rogueHooded'])

const NEAR_TREE_ITEMS: TreeItem[] = NEAR_TREES_A.map(([x, z, s, kind]) => ({ x, z, s, kind }))

function ScammerInteractable() {
  useInteractable({
    id: 'scammer',
    x: 8.8,
    z: -1.2,
    radius: 2.6,
    label: 'Непознат в качулка',
    onInteract: () => openMission(3),
  })
  return null
}

export default function AcademyScene() {
  usePhPreload(ACADEMY_MODELS)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)
  const missions = useProgress((s) => s.missions)
  const gl = useG()
  const lines = useMemo(() => academyRobotLines(missions, gl), [missions, gl])

  return (
    <>
      <Ground />
      <GrassField tufts={GRASS_A} />
      <Courtyard />
      <Fences />
      <AcademyBuilding />
      <Castle position={[0, 0, -62]} scale={0.95} />
      <Houses specs={HOUSES_A} />
      <TreeSet trees={NEAR_TREE_ITEMS} shadow />
      <TreeSet trees={FOREST_A} shadow={false} />
      <Bushes items={BUSHES_A} />
      <Flowers spots={FLOWERS_A} />
      <PhPlanters items={ACADEMY_PLANTERS} y={COURT_Y} />
      <PhDecor items={DECOR_A} />

      <InfoSignboard x={SIGNBOARD.x} z={SIGNBOARD.z} rotY={SIGNBOARD.rotY} />
      {BANNER_POLES_A.map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0.1, z]}>
          <BannerPole height={7.4} w={1.6} h={3.6} />
        </group>
      ))}
      {LAMPS_A.map(([x, z]) => (
        <PhLamp key={`${x},${z}`} position={[x, 0.1, z]} />
      ))}
      {BENCHES_A.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}
      {STATIONS.map((def) => (
        <MissionStation key={def.id} def={def} />
      ))}

      <ScammerNpc pos={NPC_POS} lookAt={NPC_LOOK} />
      <ScammerInteractable />
      <Robot pos={ROBOT_POS_ACADEMY} idleLook={ROBOT_LOOK_ACADEMY} lines={lines} />

      <StageExitPortal
        x={13.3}
        z={3.2}
        y={COURT_Y}
        rotY={-Math.PI / 2}
        talk={{ x: 11.7, z: 3.2 }}
        clearStage={1}
        next={NEXT_STAGE_ACADEMY}
        badge="2"
        burst={{ color: '#c58bff', spark: '#e6ccff' }}
        target="messages"
        lockedToast="Завърши мисиите в Академията, за да отключиш портала!"
      />
      <LobbyGatePortal x={0} z={11.4} y={COURT_Y} rotY={Math.PI} talk={{ x: 0, z: 9.2 }} />

      <InteractionSystem />
      <Player ref={player} rig={rig} world={academyWorld} />
      <CameraController target={player} rig={rig} world={academyWorld} />
    </>
  )
}
