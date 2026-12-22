import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import type { DecorItem } from '../data/phDecor'
import { PRIVACY } from '../data/phStages'
import {
  BANNERS_P,
  BENCHES_P,
  BUSHES_P,
  EXIT_PORTAL_P,
  GREEN,
  LAMPS_P,
  LOBBY_GATE_P,
  NEXT_STAGE_PRIVACY,
  PRIV_STATIONS,
  ROBOT_LOOK_P,
  ROBOT_POS_P,
  TREES_P,
  privacyRobotLines,
} from '../data/privacyLayout'
import { FLOWERS_P, FOREST_P, GRASS_P, HOUSES_FAR_P, PATH_FLOWERS, privacyWorld } from '../data/privacyScatter'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import { InteractionSystem } from '../game/interaction'
import { PhBench, PhDecor, PhLamp, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import { BedBases, Fountain, Hedges, PathsAndPads, PhotoBooth, ProfileKiosk, TreasureChest, Vault } from '../game/PrivacyProps'
import { PrivacyStation } from '../game/PrivacyStation'
import { Bushes, Flowers, GrassField, TreeSet, type TreeItem } from '../game/props'
import Robot from '../game/Robot'
import { LobbyGatePortal, StageExitPortal } from '../game/stageGates'
import { BannerPole, Ground, Houses } from '../game/structures'
import { useProgress } from '../state/progress'
import { openMission } from '../state/ui'

const DECOR_P: DecorItem[] = [...PRIVACY.decor, ...PATH_FLOWERS]
const NEAR_TREES_P: TreeItem[] = TREES_P.map(([x, z, s, kind]) => ({ x, z, s, kind }))
const EXIT_TALK = { x: EXIT_PORTAL_P.talkX, z: EXIT_PORTAL_P.z }
const GATE_TALK = { x: LOBBY_GATE_P.x, z: LOBBY_GATE_P.talkZ }
const EXIT_BURST = { color: '#ffb066', spark: '#ffd9b0' }

export default function PrivacyScene() {
  usePhPreload(PRIVACY.models)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)
  const missions = useProgress((s) => s.missions)
  const lines = useMemo(() => privacyRobotLines(missions), [missions])

  return (
    <>
      <Ground />
      <GrassField tufts={GRASS_P} />
      <PathsAndPads />
      <BedBases />
      <Hedges />
      <Houses specs={HOUSES_FAR_P} />

      <Vault />
      <Fountain />
      <TreasureChest />
      <ProfileKiosk />
      <PhotoBooth />

      <TreeSet trees={NEAR_TREES_P} shadow />
      <TreeSet trees={FOREST_P} shadow={false} />
      <Bushes items={BUSHES_P} />

      <PhPlanters items={PRIVACY.planters} />
      <PhDecor items={DECOR_P} />
      <Flowers spots={FLOWERS_P} />

      {BANNERS_P.map(([x, z, h]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <BannerPole height={h} w={1.4} h={h * 0.5} color={GREEN} />
        </group>
      ))}
      {LAMPS_P.map(([x, z]) => (
        <PhLamp key={`${x},${z}`} position={[x, 0, z]} />
      ))}
      {BENCHES_P.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}

      {PRIV_STATIONS.map((d) => (
        <PrivacyStation key={d.id} def={d} onInteract={() => openMission(d.id)} />
      ))}

      <Robot pos={ROBOT_POS_P} idleLook={ROBOT_LOOK_P} lines={lines} />

      <StageExitPortal
        x={EXIT_PORTAL_P.x}
        z={EXIT_PORTAL_P.z}
        rotY={EXIT_PORTAL_P.rotY}
        talk={EXIT_TALK}
        clearStage={3}
        next={NEXT_STAGE_PRIVACY}
        badge="4"
        burst={EXIT_BURST}
        target="scams"
        lockedToast="Завърши трите мисии, за да отключиш портала!"
      />
      <LobbyGatePortal x={LOBBY_GATE_P.x} z={LOBBY_GATE_P.z} rotY={LOBBY_GATE_P.rotY} talk={GATE_TALK} />

      <InteractionSystem />
      <Player ref={player} rig={rig} world={privacyWorld} />
      <CameraController target={player} rig={rig} world={privacyWorld} />
    </>
  )
}
