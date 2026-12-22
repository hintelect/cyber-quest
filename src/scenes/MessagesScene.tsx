import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import {
  BANNERS_M, BENCHES_M, BUSHES_M, CASTLE_GATE, CASTLE_POS, EXIT_PORTAL_M, GAMER_LOOK, GAMER_POS, HOUSES_M, LAMPS_M, LOBBY_GATE_M, MAILBOX,
  MSG_STATIONS, NEXT_STAGE_MESSAGES, NOTICE_BOARD, POST_OFFICE, PURPLE, ROBOT_LOOK_MSG, ROBOT_POS_MSG, SAFE_INTERNET, SCROLLS, STALL, TREES_M,
  messagesRobotLines,
} from '../data/messagesLayout'
import { FLOWERS_M, FOREST_M, GRASS_M, HOUSES_FAR, messagesWorld } from '../data/messagesScatter'
import { MESSAGES } from '../data/phStages'
import type { HouseSpec } from '../data/scenery'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import GamerNpc from '../game/GamerNpc'
import { InfoSignboard } from '../game/InfoSignboard'
import { InteractionSystem, useInteractable } from '../game/interaction'
import {
  GateSign, GroundStation, Mailbox, MarketStall, PostOffice, ScrollBursts, ScrollItem, StepPath, TownFences, TownSquare,
  type ScrollBurstsHandle,
} from '../game/MessagesProps'
import { PhBench, PhDecor, PhLamp, PhPlanters, usePhPreload } from '../game/phProps'
import Player from '../game/Player'
import Portal from '../game/Portal'
import { Bushes, Flowers, GrassField, TreeSet, type TreeItem } from '../game/props'
import Robot from '../game/Robot'
import { LobbyGatePortal, StageExitPortal } from '../game/stageGates'
import { GateWall } from '../game/stageKit'
import { Castle, Ground, Houses, BannerPole } from '../game/structures'
import { SHOWCASE } from '../showcase/boot'
import { useProgress } from '../state/progress'
import { SCROLL_COUNT, collectScroll, openMission, showToast, useUI } from '../state/ui'

const HOUSES_M_AND_FAR: HouseSpec[] = [...HOUSES_M, ...HOUSES_FAR]
const NEAR_TREES_M: TreeItem[] = TREES_M.map(([x, z, s, kind]) => ({ x, z, s, kind }))
const FOREST_TREES_M: TreeItem[] = FOREST_M

const EXIT_TALK = { x: EXIT_PORTAL_M.talkX, z: EXIT_PORTAL_M.z }
const LOBBY_TALK = { x: LOBBY_GATE_M.x, z: LOBBY_GATE_M.talkZ }
const EXIT_BURST = { color: '#6dff7a', spark: '#b8ffbf' }

function onBoard() {
  const n = useUI.getState().scrollsFound.length
  if (!SHOWCASE && n < SCROLL_COUNT && !useProgress.getState().missions[4]) {
    showToast(`Намери още ${SCROLL_COUNT - n} съобщения в града!`)
  } else {
    openMission(4)
  }
}

const onStation = (id: 4 | 5 | 6) => (id === 4 ? onBoard : () => openMission(id))
const STATION_HANDLERS = { 4: onStation(4), 5: onStation(5), 6: onStation(6) }

function GamerInteractable() {
  useInteractable({ id: 'gamer', x: GAMER_POS.x, z: GAMER_POS.z, radius: 2.4, label: 'Геймър', onInteract: () => openMission(6) })
  return null
}

function Scrolls({ burstRef }: { burstRef: React.RefObject<ScrollBurstsHandle | null> }) {
  const found = useUI((s) => s.scrollsFound)
  const m4 = useProgress((s) => s.missions[4] === true)
  if (m4) return null

  const onCollect = (i: number) => {
    if (useUI.getState().scrollsFound.includes(i)) return
    collectScroll(i)
    burstRef.current?.fire(SCROLLS[i].x, 1.2, SCROLLS[i].z)
    const n = useUI.getState().scrollsFound.length
    showToast(`Намери съобщение! (${n}/${SCROLL_COUNT})`)
    if (n >= SCROLL_COUNT) showToast('Всички са намерени! Отиди до дъската за обяви.', 3200)
  }

  return (
    <>
      {SCROLLS.map((s, i) => (found.includes(i) ? null : <ScrollItem key={i} index={i} x={s.x} z={s.z} onCollect={onCollect} />))}
    </>
  )
}

export default function MessagesScene() {
  usePhPreload(MESSAGES.models)
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)
  const burstRef = useRef<ScrollBurstsHandle>(null)
  const missions = useProgress((s) => s.missions)
  const foundCount = useUI((s) => s.scrollsFound.length)
  const lines = useMemo(() => messagesRobotLines(missions, foundCount), [missions, foundCount])

  return (
    <>
      <Ground />
      <GrassField tufts={GRASS_M} />
      <TownSquare />
      <StepPath />
      <TownFences />

      <group position={[CASTLE_GATE.x, 0, CASTLE_GATE.z]}>
        <GateWall />
        <Portal stage={SAFE_INTERNET} badge="" hideSign />
        <GateSign />
      </group>

      <Castle position={CASTLE_POS} scale={0.95} />
      <Houses specs={HOUSES_M_AND_FAR} />

      <PostOffice x={POST_OFFICE.x} z={POST_OFFICE.z} rotY={POST_OFFICE.rotY} />
      <Mailbox x={MAILBOX.x} z={MAILBOX.z} rotY={MAILBOX.rotY} />
      <MarketStall x={STALL.x} z={STALL.z} rotY={STALL.rotY} />
      <InfoSignboard x={NOTICE_BOARD.x} z={NOTICE_BOARD.z} rotY={NOTICE_BOARD.rotY} y={0} scale={1.25} />

      <TreeSet trees={NEAR_TREES_M} shadow />
      <TreeSet trees={FOREST_TREES_M} shadow={false} />
      <Bushes items={BUSHES_M} />
      <Flowers spots={FLOWERS_M} />

      <PhPlanters items={MESSAGES.planters} />
      <PhDecor items={MESSAGES.decor} />

      {BANNERS_M.map(([x, z, h]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <BannerPole height={h} w={1.4} h={h * 0.5} color={PURPLE} />
        </group>
      ))}
      {LAMPS_M.map(([x, z]) => (
        <PhLamp key={`${x},${z}`} position={[x, 0, z]} />
      ))}
      {BENCHES_M.map((b) => (
        <PhBench key={`${b.x},${b.z}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}

      {MSG_STATIONS.map((def) => (
        <GroundStation key={def.id} def={def} onInteract={STATION_HANDLERS[def.id]} />
      ))}
      <Scrolls burstRef={burstRef} />
      <ScrollBursts ref={burstRef} />

      <GamerNpc pos={GAMER_POS} lookAt={GAMER_LOOK} />
      <GamerInteractable />
      <Robot pos={ROBOT_POS_MSG} idleLook={ROBOT_LOOK_MSG} lines={lines} />

      <StageExitPortal
        x={EXIT_PORTAL_M.x}
        z={EXIT_PORTAL_M.z}
        rotY={EXIT_PORTAL_M.rotY}
        talk={EXIT_TALK}
        clearStage={2}
        next={NEXT_STAGE_MESSAGES}
        badge="3"
        burst={EXIT_BURST}
        target="privacy"
        lockedToast="Завърши трите мисии, за да отключиш портала!"
      />
      <LobbyGatePortal x={LOBBY_GATE_M.x} z={LOBBY_GATE_M.z} rotY={LOBBY_GATE_M.rotY} talk={LOBBY_TALK} />

      <InteractionSystem />
      <Player ref={player} rig={rig} world={messagesWorld} />
      <CameraController target={player} rig={rig} world={messagesWorld} />
    </>
  )
}
