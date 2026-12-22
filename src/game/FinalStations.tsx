import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { boxUV, extrudeXY, merge, paint, rbox, rng, scaleUV, xf, type V3 } from './geo'
import { cached, Instanced, useDisposable, type Placement } from './props'
import { UVS, useMats } from './materials'
import { archShape, shieldShape, starShape } from './shapes'
import { radialGlow } from './glowTextures'
import { flatShape } from './FinalWorld'
import { GATE17, MAZE, MAZE_ENTRANCE, MAZE_GOAL, mazeSegments } from '../data/finalLayout'
import { useProgress } from '../state/progress'

type BG = THREE.BufferGeometry
const PI = Math.PI

// ---------------------------------------------------------------- M17: the big castle gate with the golden padlock

function buildGate() {
  const rand = rng(1717)
  const stone: BG[] = []
  const wood: BG[] = []
  const iron: BG[] = []
  const brass: BG[] = []
  const roof: BG[] = []
  const sb = (w: number, h: number, d: number, p: V3, col = '#f5e4c2', r = 0.1) => {
    const g = rbox(w, h, d, r, 2)
    xf(g, p)
    boxUV(g, UVS.wall, rand() * 4, rand() * 4)
    stone.push(paint(g, col, 0.06, rand))
  }
  // arched stone frame with an arched opening; the wooden doors sit inside it
  const outer = archShape(9.4, 5.2)
  outer.holes.push(archShape(7.4, 4.3))
  const frame = extrudeXY(outer, 0.9, 0.06, UVS.wall)
  xf(frame, [0, -0.2, 0])
  stone.push(paint(frame, '#f2dfba', 0.04, rand))
  const door = extrudeXY(archShape(7.5, 4.3), 0.3, 0.02, UVS.wood)
  xf(door, [0, 0, 0.05])
  wood.push(paint(door, '#ffffff', 0.04, rand))
  // iron bands, seam, studs
  const band = (y: number) => iron.push(xf(rbox(7.4, 0.3, 0.1, 0.03), [0, y, 0.24]))
  for (const y of [1.0, 2.7, 4.4]) band(y)
  iron.push(xf(rbox(0.12, 8.0, 0.1, 0.03), [0, 4.0, 0.24]))
  for (const y of [1.0, 2.7, 4.4]) {
    for (let x = -3.3; x <= 3.31; x += 0.78) {
      if (Math.abs(x) < 0.6) continue
      brass.push(xf(new THREE.SphereGeometry(0.075, 8, 6), [x, y, 0.3]))
    }
  }
  // gold studs around the arch
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI
    brass.push(xf(new THREE.SphereGeometry(0.09, 8, 6), [Math.cos(a) * 4.2, 4.3 + Math.sin(a) * 4.2, 0.47]))
  }
  // gold keystone shield above the arch
  const key = flatShape(shieldShape(), 0.18)
  xf(key, [0, 8.8, 0.4], [0, 0, 0], 1.0)
  brass.push(key)
  // flanking round turrets with cone roofs (the gatehouse)
  for (const sd of [-1, 1]) {
    const tx = sd * 5.9
    const body = scaleUV(new THREE.CylinderGeometry(1.75, 1.85, 12, 24, 1), (PI * 2 * 1.75) / UVS.wall, 12 / UVS.wall)
    xf(body, [tx, 6, 0.3])
    stone.push(paint(body, '#f3e1bd'))
    const ring = scaleUV(new THREE.CylinderGeometry(2.1, 1.85, 0.9, 24, 1), (PI * 2 * 2.1) / UVS.wall, 0.3)
    xf(ring, [tx, 12.2, 0.3])
    stone.push(paint(ring, '#fbeccb'))
    const rh = 5.2
    const cone = scaleUV(new THREE.ConeGeometry(2.55, rh, 24, 1, true), (PI * 2 * 2.55) / 3.5, Math.hypot(rh, 2.55) / 3.5)
    xf(cone, [tx, 12.7 + rh / 2, 0.3])
    roof.push(paint(cone, '#ffffff'))
    brass.push(xf(new THREE.SphereGeometry(0.24, 10, 8), [tx, 12.7 + rh + 0.1, 0.3]))
    // slit windows
    for (const y of [4.2, 7.8]) {
      const w = rbox(0.28, 1.5, 0.3, 0.04)
      xf(w, [tx, y, 2.0])
      iron.push(w)
    }
  }
  // steps in front of the gate
  sb(7.4, 0.2, 1.6, [0, 0.1, 1.5], '#f6e7c8', 0.05)
  sb(8.2, 0.14, 2.4, [0, 0.07, 1.9], '#f6e7c8', 0.05)
  return { stone: merge(stone), wood: merge(wood), iron: merge(iron), brass: merge(brass), roof: merge(roof) }
}

function buildPadlock() {
  const body = rbox(1.2, 1.0, 0.46, 0.14, 4)
  xf(body, [0, 0, 0])
  const plate = rbox(1.0, 0.78, 0.06, 0.06, 2)
  xf(plate, [0, -0.02, 0.24])
  const shackle = new THREE.TorusGeometry(0.38, 0.1, 12, 28, PI)
  return { body: merge([paint(body, '#ffffff'), paint(plate, '#ffe9a0')]), shackle: paint(shackle, '#ffffff') }
}

/** M17: castle gate on the west wall; the padlock opens once Mission 1 of the finale is done. */
export function CastleGate() {
  const m = useMats()
  const g = cached('final:gate', buildGate)
  const pl = cached('final:padlock', buildPadlock)
  const done = useProgress((s) => s.missions[17] === true)
  const lock = useRef<THREE.Group>(null)
  const shackle = useRef<THREE.Group>(null)
  const open = useRef(done ? 1 : 0)
  // gold is animated per frame (emissive), so it is per-mount; the glow quad and keyhole are static
  const gold = useDisposable(() => new THREE.MeshStandardMaterial({ color: '#ffcf45', emissive: '#ff9a1a', emissiveIntensity: 0.5, roughness: 0.28, metalness: 0.9 }), [])
  const glowMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ map: radialGlow(), color: new THREE.Color('#ffc13a').multiplyScalar(1.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  )
  const hole = cached('final:keyhole', () => new THREE.MeshStandardMaterial({ color: '#2a1c0a', roughness: 0.6 }))

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = clock.elapsedTime
    open.current += ((done ? 1 : 0) - open.current) * (1 - Math.exp(-3 * dt))
    if (lock.current) {
      lock.current.rotation.z = Math.sin(t * 1.4) * 0.05 * (1 - open.current)
      lock.current.position.y = 3.15 + Math.sin(t * 1.1) * 0.04
    }
    if (shackle.current) {
      shackle.current.position.y = 0.5 + open.current * 0.26
      shackle.current.rotation.y = open.current * 2.2
    }
    gold.emissiveIntensity = (0.5 + Math.sin(t * 2.2) * 0.12) * (1 + open.current)
    glowMat.opacity = 0.55 + Math.sin(t * 2.2) * 0.1
  })

  return (
    <group position={[GATE17.x, 0, GATE17.z]} rotation={[0, GATE17.rotY, 0]}>
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.wood} material={m.woodDark} castShadow receiveShadow />
      <mesh geometry={g.iron} material={m.iron} castShadow />
      <mesh geometry={g.brass} material={m.brass} castShadow />
      <mesh geometry={g.roof} material={m.roofClay} castShadow />
      <mesh position={[0, 3.3, 0.56]} material={glowMat}>
        <planeGeometry args={[5.6, 5.6]} />
      </mesh>
      {/* the golden padlock */}
      <group ref={lock} position={[0, 3.15, 0.74]} scale={1.9}>
        <mesh geometry={pl.body} material={gold} castShadow />
        <group ref={shackle} position={[-0.38, 0.5, 0]}>
          <mesh geometry={pl.shackle} material={gold} position={[0.38, 0, 0]} castShadow />
        </group>
        <mesh position={[0, 0.06, 0.28]}>
          <circleGeometry args={[0.1, 16]} />
          <primitive object={hole} attach="material" />
        </mesh>
        <mesh position={[0, -0.12, 0.28]}>
          <planeGeometry args={[0.07, 0.22]} />
          <primitive object={hole} attach="material" />
        </mesh>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- M18: hedge maze

const HEDGE_GREENS = ['#2f9a3a', '#38a535', '#4cbb3c', '#2a8a38']

function buildHedge(h: number, seed: number) {
  const rand = rng(seed)
  const parts: BG[] = []
  const body = rbox(1.98, h, 0.86, 0.3, 4)
  xf(body, [0, h / 2, 0])
  parts.push(paint(body, HEDGE_GREENS[0], 0.06, rand))
  for (let i = 0; i < 5; i++) {
    const r = 0.3 + rand() * 0.14
    const s = new THREE.SphereGeometry(r, 9, 7)
    xf(s, [-0.8 + i * 0.4 + (rand() - 0.5) * 0.15, h - 0.02 + rand() * 0.1, (rand() - 0.5) * 0.3], [0, 0, 0], [1.1, 0.85, 1.1])
    parts.push(paint(s, HEDGE_GREENS[1 + Math.floor(rand() * 3)], 0.08, rand))
  }
  for (let i = 0; i < 4; i++) {
    const r = 0.26 + rand() * 0.1
    const s = new THREE.SphereGeometry(r, 8, 6)
    xf(s, [-0.6 + i * 0.4, h * 0.55 + (rand() - 0.5) * 0.3, (rand() > 0.5 ? 1 : -1) * 0.38])
    parts.push(paint(s, HEDGE_GREENS[Math.floor(rand() * 4)], 0.08, rand))
  }
  return merge(parts)
}

function buildMazeArch() {
  const rand = rng(1818)
  const stone: BG[] = []
  const leaf: BG[] = []
  const gold: BG[] = []
  const X = 1.35
  const pillar = (sd: number) => {
    const g = rbox(0.75, 3.7, 0.75, 0.1, 2)
    xf(g, [sd * X, 1.85, 0])
    boxUV(g, UVS.wall, rand() * 3, rand() * 3)
    stone.push(paint(g, '#f6e6c6', 0.05, rand))
    const cap = rbox(1.0, 0.25, 1.0, 0.06, 2)
    xf(cap, [sd * X, 3.8, 0])
    boxUV(cap, UVS.wall, 1, 1)
    stone.push(paint(cap, '#fff0d4'))
    const ball = new THREE.SphereGeometry(0.26, 12, 10)
    xf(ball, [sd * X, 4.2, 0])
    gold.push(ball)
  }
  pillar(-1)
  pillar(1)
  const arc = scaleUV(new THREE.TorusGeometry(X, 0.26, 10, 28, PI), 6, 1.5)
  xf(arc, [0, 3.7, 0])
  stone.push(paint(arc, '#f6e6c6'))
  // ivy clumps along the arch and the pillars
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * PI
    const r = 0.17 + rand() * 0.1
    const s = new THREE.IcosahedronGeometry(r, 1)
    xf(s, [Math.cos(a) * X + (rand() - 0.5) * 0.12, 3.7 + Math.sin(a) * X + (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.34])
    leaf.push(paint(s, HEDGE_GREENS[Math.floor(rand() * 4)], 0.1, rand))
  }
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const s = new THREE.IcosahedronGeometry(0.16 + rand() * 0.08, 1)
      xf(s, [sd * X + (rand() - 0.5) * 0.7, 0.5 + k * 0.55, (rand() - 0.5) * 0.7])
      leaf.push(paint(s, HEDGE_GREENS[Math.floor(rand() * 4)], 0.1, rand))
    }
  }
  const key = flatShape(shieldShape(), 0.12)
  xf(key, [0, 5.15, 0.0], [0, 0, 0], 0.7)
  xf(key, [0, 0, 0.3])
  gold.push(key)
  return { stone: merge(stone), leaf: merge(leaf), gold: merge(gold) }
}

function MazeGoal() {
  const m = useMats()
  const star = useRef<THREE.Group>(null)
  const geo = cached('final:mazeStar', () => flatShape(starShape(0.5, 0.215), 0.12))
  const mat = cached('final:mazeStarMat', () => new THREE.MeshStandardMaterial({ color: '#ffe38a', emissive: '#ffb81f', emissiveIntensity: 1.5, roughness: 0.4, toneMapped: false }))
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (star.current) {
      star.current.rotation.y = t * 1.2
      star.current.position.y = 1.55 + Math.sin(t * 1.8) * 0.1
    }
  })
  return (
    <group position={[MAZE_GOAL.x, 0, MAZE_GOAL.z]}>
      <mesh position={[0, 0.35, 0]} material={m.stone} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.55, 0.7, 14]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={m.brass} castShadow>
        <cylinderGeometry args={[0.34, 0.4, 0.14, 14]} />
      </mesh>
      <group ref={star} position={[0, 1.55, 0]}>
        <mesh geometry={geo} material={mat} position={[0, 0, -0.06]} scale={0.95} />
      </group>
    </group>
  )
}

const HEDGE_SCALE = MAZE.cell / 1.98 + 0.03
const HEDGE_LOW: Placement[] = []
const HEDGE_TALL: Placement[] = []
for (const h of mazeSegments()) (h.tall ? HEDGE_TALL : HEDGE_LOW).push({ x: h.x, y: 0.12, z: h.z, rotY: h.rotY, s: HEDGE_SCALE })

export function HedgeMaze() {
  const m = useMats()
  const low = cached('final:hedgeLow', () => buildHedge(0.85, 5))
  const tall = cached('final:hedgeTall', () => buildHedge(1.2, 6))
  const arch = cached('final:mazeArch', buildMazeArch)
  return (
    <>
      <Instanced geometry={low} material={m.foliage} items={HEDGE_LOW} />
      <Instanced geometry={tall} material={m.foliage} items={HEDGE_TALL} />
      <group position={[MAZE_ENTRANCE.x, 0.1, MAZE_ENTRANCE.z]}>
        <mesh geometry={arch.stone} material={m.stone} castShadow receiveShadow />
        <mesh geometry={arch.leaf} material={m.foliage} castShadow />
        <mesh geometry={arch.gold} material={m.brass} castShadow />
      </group>
      <MazeGoal />
    </>
  )
}
