import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { boxUV, extrudeUp, extrudeXY, merge, paint, rbox, rng, scaleUV, xf, type V3 } from './geo'
import { cached, Instanced, type Placement } from './props'
import { UVS, useMats } from './materials'
import { archShape, shieldShape, starShape } from './shapes'
import { radialGlow } from './glowTextures'
import {
  ARENA,
  BANNERS_F,
  BRAZIERS_F,
  CARPET,
  COURT_F,
  LAWNS,
  PADS_F,
  POLES_F,
  POTS_F,
  TORCHES_F,
} from '../data/finalLayout'

type BG = THREE.BufferGeometry

const STONE = '#f5e4c2'
const STONE2 = '#ecd6b0'
const PI = Math.PI

/** Bevelled stone block with world-scale UVs, appended to `list`. */
function sbox(list: BG[], rand: () => number, w: number, h: number, d: number, p: V3, col = STONE, r = 0.08, rot: V3 = [0, 0, 0]) {
  const g = rbox(w, h, d, r, 2)
  xf(g, p, rot)
  boxUV(g, UVS.wall, rand() * 4, rand() * 4)
  list.push(paint(g, col, 0.06, rand))
}

/** Rounded rectangle in extrudeUp's shape plane (shape y = -world z). */
function rrectShape(x0: number, x1: number, z0: number, z1: number, r: number) {
  const y0 = -z1
  const y1 = -z0
  const s = new THREE.Shape()
  s.moveTo(x0 + r, y0)
  s.lineTo(x1 - r, y0)
  s.absarc(x1 - r, y0 + r, r, -PI / 2, 0, false)
  s.lineTo(x1, y1 - r)
  s.absarc(x1 - r, y1 - r, r, 0, PI / 2, false)
  s.lineTo(x0 + r, y1)
  s.absarc(x0 + r, y1 - r, r, PI / 2, PI, false)
  s.lineTo(x0, y0 + r)
  s.absarc(x0 + r, y0 + r, r, PI, PI * 1.5, false)
  s.closePath()
  return s
}

/** Flat extruded shield / star (lying in XY, facing +Z) with a custom depth. */
export function flatShape(shape: THREE.Shape, depth: number) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 })
}

// ---------------------------------------------------------------- floor: paving, lawns, pads, carpet, arena

function buildFloor() {
  const rand = rng(404)
  const X = COURT_F.x
  const slab = extrudeUp(rrectShape(-X - 0.5, X + 0.5, COURT_F.zN - 0.5, COURT_F.zS + 0.5, 0.2), 0.06, 0.01, UVS.paving)

  const lawn: BG[] = []
  const rim: BG[] = []
  for (const l of LAWNS) {
    const rimG = extrudeUp(rrectShape(l.x0 - 0.3, l.x1 + 0.3, l.z0 - 0.3, l.z1 + 0.3, 1.3), 0.15, 0.05, UVS.wall)
    rim.push(paint(rimG, '#f1ddb8', 0.05, rand))
    const g = extrudeUp(rrectShape(l.x0, l.x1, l.z0, l.z1, 1.0), 0.12, 0.04, UVS.grass)
    xf(g, [0, 0.0, 0])
    lawn.push(g)
  }

  const disc: BG[] = []
  const curb: BG[] = []
  for (const p of PADS_F) {
    const d = new THREE.CylinderGeometry(p.r, p.r, 0.16, 48, 1)
    xf(d, [p.x, 0.08, p.z])
    boxUV(d, UVS.slab, 0.1, 0.4)
    disc.push(paint(d, '#ffffff'))
    const n = Math.max(12, Math.round((PI * 2 * p.r) / 0.72))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      const b = rbox(0.62, 0.17, 0.42, 0.06, 2)
      boxUV(b, UVS.wall, rand() * 4, rand() * 4)
      xf(b, [p.x + Math.sin(a) * (p.r + 0.12), 0.07, p.z + Math.cos(a) * (p.r + 0.12)], [0, a, 0])
      curb.push(paint(b, '#f6e7c8', 0.08, rand))
    }
  }

  // arena: cream outer ring, blue slate inner disc, curb blocks all around
  const outer = new THREE.CylinderGeometry(ARENA.r, ARENA.r, 0.16, 72, 1)
  xf(outer, [ARENA.x, 0.08, ARENA.z])
  boxUV(outer, UVS.slab, 0.2, 0.1)
  const inner = new THREE.CylinderGeometry(ARENA.r - 1.15, ARENA.r - 1.15, 0.2, 72, 1)
  xf(inner, [ARENA.x, 0.1, ARENA.z])
  boxUV(inner, UVS.slab, 0.7, 0.3)
  const n = 56
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2
    const b = rbox(0.9, 0.26, 0.6, 0.08, 2)
    boxUV(b, UVS.wall, rand() * 4, rand() * 4)
    xf(b, [ARENA.x + Math.sin(a) * (ARENA.r + 0.2), 0.11, ARENA.z + Math.cos(a) * (ARENA.r + 0.2)], [0, a, 0])
    curb.push(paint(b, '#f6e7c8', 0.08, rand))
  }

  // red carpet with gold borders, from the lobby gate to the arena
  const carpet: BG[] = []
  const len = CARPET.z1 - CARPET.z0
  const zc = (CARPET.z0 + CARPET.z1) / 2
  const strip = (w: number, y: number, col: string, dx = 0) => {
    const g = new THREE.PlaneGeometry(w, len)
    xf(g, [CARPET.x + dx, y, zc], [-PI / 2, 0, 0])
    carpet.push(paint(g, col))
  }
  strip(CARPET.w, 0.075, '#a81f2c')
  strip(CARPET.w - 0.5, 0.08, '#c52a3a')
  strip(0.14, 0.085, '#f0b92e', -CARPET.w / 2 + 0.1)
  strip(0.14, 0.085, '#f0b92e', CARPET.w / 2 - 0.1)
  strip(0.08, 0.085, '#f0b92e', -CARPET.w / 2 + 0.32)
  strip(0.08, 0.085, '#f0b92e', CARPET.w / 2 - 0.32)
  // gold diamonds down the middle
  for (let z = CARPET.z0 + 1.1; z < CARPET.z1 - 0.6; z += 2.2) {
    const d = new THREE.CircleGeometry(0.34, 4)
    xf(d, [CARPET.x, 0.09, z], [-PI / 2, 0, 0])
    carpet.push(paint(d, '#f0b92e'))
  }
  return {
    slab: paint(slab, '#ffffff'),
    lawn: merge(lawn),
    rim: merge(rim),
    disc: merge(disc),
    curb: merge(curb),
    outer: paint(outer, '#ffffff'),
    inner: paint(inner, '#ffffff'),
    carpet: merge(carpet),
  }
}

export function CourtFloor() {
  const m = useMats()
  const g = cached('final:floor', buildFloor)
  return (
    <>
      <mesh geometry={g.slab} material={m.paving} receiveShadow />
      <mesh geometry={g.rim} material={m.stone} receiveShadow castShadow />
      <mesh geometry={g.lawn} material={m.grass} receiveShadow />
      <mesh geometry={g.disc} material={m.slateLight} receiveShadow />
      <mesh geometry={g.outer} material={m.slateLight} receiveShadow />
      <mesh geometry={g.inner} material={m.slate} receiveShadow />
      <mesh geometry={g.curb} material={m.stone} receiveShadow castShadow />
      <mesh geometry={g.carpet} material={m.painted} receiveShadow />
    </>
  )
}

// ---------------------------------------------------------------- gold materials + emblem

const GOLD = '#ffcf45'
const NAVY = '#1c3a8c'

/** Gold, navy and star materials shared by every golden prop of the courtyard (built once per page session). */
function goldSet() {
  return cached('final:gold', () => ({
    gold: new THREE.MeshStandardMaterial({ color: GOLD, emissive: '#ff9a1a', emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.85 }),
    navy: new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.5, metalness: 0.2, emissive: '#10224e', emissiveIntensity: 0.3 }),
    star: new THREE.MeshStandardMaterial({ color: '#ffe38a', emissive: '#ffb81f', emissiveIntensity: 1.5, roughness: 0.4, toneMapped: false }),
    ringThin: new THREE.MeshStandardMaterial({ color: GOLD, emissive: '#ffb81f', emissiveIntensity: 0.8, toneMapped: false }),
    ringWall: new THREE.MeshStandardMaterial({ color: GOLD, emissive: '#ffb81f', emissiveIntensity: 1.4, toneMapped: false }),
    ringFloor: new THREE.MeshStandardMaterial({ color: GOLD, emissive: '#ffb81f', emissiveIntensity: 1.1, toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({
      map: radialGlow(),
      color: new THREE.Color('#ffb84a').multiplyScalar(1.4),
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  }))
}

const shieldG = (depth: number) => cached(`final:shield${depth}`, () => flatShape(shieldShape(), depth))
const starG = (depth: number) => cached(`final:star${depth}`, () => flatShape(starShape(0.5, 0.215), depth))

/** Gold shield + navy field + glowing star. Faces +Z, centred; `s` = shield width in metres. */
function EmblemModel({ s }: { s: number }) {
  const { gold, navy, star, ringThin } = goldSet()
  return (
    <group scale={s}>
      <mesh geometry={shieldG(0.06)} material={gold} castShadow />
      <mesh geometry={shieldG(0.05)} material={navy} position={[0, 0, 0.05]} scale={0.84} />
      <mesh geometry={starG(0.05)} material={star} position={[0, 0.1, 0.1]} scale={0.7} />
      <mesh position={[0, 0.1, 0.05]} scale={0.7} material={ringThin}>
        <torusGeometry args={[0.6, 0.012, 8, 48]} />
      </mesh>
    </group>
  )
}

/** The big star-and-shield on the north wall (above the arena). */
export function WallEmblem() {
  const { glow, ringWall } = goldSet()
  return (
    <group position={[0, 6.0, COURT_F.zN + 0.1]}>
      <mesh position={[0, 0, 0.02]} material={glow}>
        <planeGeometry args={[13, 13]} />
      </mesh>
      <mesh position={[0, 0.2, 0.05]} material={ringWall}>
        <torusGeometry args={[3.55, 0.09, 10, 64]} />
      </mesh>
      <EmblemModel s={4.6} />
    </group>
  )
}

function buildFloorEmblem() {
  const y0 = 0.205
  const lay = (g: BG, y: number, s: number) => {
    xf(g, [0, 0, 0], [0, 0, 0], s)
    g.rotateX(-PI / 2)
    g.translate(ARENA.x, y, ARENA.z + 0.5)
    return g
  }
  return {
    gold: lay(flatShape(shieldShape(), 0.035), y0, 6.7),
    navy: lay(flatShape(shieldShape(), 0.035), y0 + 0.03, 5.9),
    star: lay(flatShape(starShape(0.5, 0.215), 0.035), y0 + 0.06, 5.1),
  }
}

/** The emblem lying on the arena floor (shield top points north, towards the main wall). */
export function FloorEmblem() {
  const { gold, navy, star, ringFloor } = goldSet()
  const geo = cached('final:floorEmblem', buildFloorEmblem)
  return (
    <>
      <mesh geometry={geo.gold} material={gold} receiveShadow />
      <mesh geometry={geo.navy} material={navy} receiveShadow />
      <mesh geometry={geo.star} material={star} receiveShadow />
      <mesh position={[ARENA.x, 0.215, ARENA.z]} rotation={[-PI / 2, 0, 0]} material={ringFloor}>
        <torusGeometry args={[ARENA.r - 0.2, 0.07, 8, 96]} />
      </mesh>
      <mesh position={[ARENA.x, 0.215, ARENA.z]} rotation={[-PI / 2, 0, 0]} material={ringFloor}>
        <torusGeometry args={[ARENA.r - 1.15, 0.05, 8, 96]} />
      </mesh>
    </>
  )
}

// ---------------------------------------------------------------- walls, towers, keep

function crenelLine(list: BG[], rand: () => number, a: [number, number], b: [number, number], y: number, step = 2.1) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.floor(len / step)
  const ang = Math.atan2(b[0] - a[0], b[1] - a[1]) // rotation about Y so local +Z runs along the line
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : i / n
    const x = a[0] + (b[0] - a[0]) * t
    const z = a[1] + (b[1] - a[1]) * t
    sbox(list, rand, 0.55, 1.0, 1.2, [x, y + 0.5, z], '#fbeccb', 0.07, [0, ang, 0])
  }
}

function buildCastle() {
  const rand = rng(612)
  const stone: BG[] = []
  const roof: BG[] = []
  const dark: BG[] = []
  const lit: BG[] = []
  const iron: BG[] = []
  const brass: BG[] = []
  const cloth: BG[] = []
  const X = COURT_F.x
  const ZN = COURT_F.zN
  const ZS = COURT_F.zS
  const HN = 9
  const HS = 7.6
  const HW = 6.4
  const T = 1.4

  // north wall, side walls, south wall (thick curtain walls with a parapet cap)
  const wall = (cx: number, cz: number, w: number, d: number, h: number, alongX: boolean) => {
    sbox(stone, rand, alongX ? w : d, h, alongX ? d : w, [cx, h / 2, cz], STONE, 0.12)
    sbox(stone, rand, alongX ? w + 0.2 : d + 0.5, 0.36, alongX ? d + 0.5 : w + 0.2, [cx, h + 0.18, cz], '#fbeccb', 0.08)
  }
  wall(0, ZN - T / 2, 2 * X + 2 * T, T, HN, true)
  wall(0, ZS + T / 2, 2 * X + 2 * T, T, HS, true)
  for (const sd of [-1, 1]) wall(sd * (X + T / 2), (ZN + ZS) / 2, ZS - ZN, T, HW, false)
  // plinth + string course along the inner faces
  sbox(stone, rand, 2 * X, 0.7, 0.5, [0, 0.35, ZN + 0.25], STONE2, 0.06)
  sbox(stone, rand, 2 * X, 0.7, 0.5, [0, 0.35, ZS - 0.25], STONE2, 0.06)
  sbox(stone, rand, 0.5, 0.7, ZS - ZN, [-X + 0.25, 0.35, (ZN + ZS) / 2], STONE2, 0.06)
  sbox(stone, rand, 0.5, 0.7, ZS - ZN, [X - 0.25, 0.35, (ZN + ZS) / 2], STONE2, 0.06)
  sbox(stone, rand, 2 * X, 0.24, 0.3, [0, 4.9, ZN + 0.15], '#fbeccb', 0.05)
  // crenellations on both edges of every wall
  crenelLine(stone, rand, [-X - T, ZN - 0.25], [X + T, ZN - 0.25], HN + 0.36)
  crenelLine(stone, rand, [-X - T, ZN - T + 0.25], [X + T, ZN - T + 0.25], HN + 0.36)
  crenelLine(stone, rand, [-X - T, ZS + 0.25], [X + T, ZS + 0.25], HS + 0.36)
  crenelLine(stone, rand, [-X - T, ZS + T - 0.25], [X + T, ZS + T - 0.25], HS + 0.36)
  for (const sd of [-1, 1]) {
    crenelLine(stone, rand, [sd * (X + 0.25), ZN], [sd * (X + 0.25), ZS], HW + 0.36)
    crenelLine(stone, rand, [sd * (X + T - 0.25), ZN], [sd * (X + T - 0.25), ZS], HW + 0.36)
  }

  // arched windows on the inner faces: [lit?]
  const win = (x: number, y: number, z: number, rotY: number, isLit: boolean, w = 1.2, h = 2.8) => {
    const g = extrudeXY(archShape(w, h - w / 2), 0.3, 0.02, 2)
    xf(g, [0, -h / 2, 0.0])
    xf(g, [x, y, z], [0, rotY, 0])
    ;(isLit ? lit : dark).push(paint(g, isLit ? '#ffffff' : '#222a44'))
    const sill = rbox(w + 0.55, 0.26, 0.6, 0.06)
    xf(sill, [0, -h / 2 - 0.06, 0.05])
    xf(sill, [x, y, z], [0, rotY, 0])
    boxUV(sill, UVS.wall, rand() * 3, 0)
    stone.push(paint(sill, '#fff2d6'))
  }
  for (const x of [-16.6, -8.4, 8.4, 16.6]) win(x, 6.9, ZN + 0.05, 0, Math.abs(x) < 10)
  win(-X + 0.05, 4.0, 7.2, PI / 2, false, 1.0, 2.4)
  win(X - 0.05, 4.0, -8.7, -PI / 2, false, 1.0, 2.4)
  for (const x of [-16, 16]) win(x, 3.6, ZS - 0.05, PI, true, 1.0, 2.4)

  // towers
  const towers: { x: number; z: number; r: number; h: number; roofH: number }[] = [
    { x: -X - 0.2, z: ZN - 0.2, r: 3.7, h: 15.5, roofH: 8.4 },
    { x: X + 0.2, z: ZN - 0.2, r: 3.7, h: 15.5, roofH: 8.4 },
    { x: -X - 0.2, z: ZS + 0.2, r: 3.2, h: 12.0, roofH: 7.2 },
    { x: X + 0.2, z: ZS + 0.2, r: 3.2, h: 12.0, roofH: 7.2 },
  ]
  towers.forEach((t, i) => {
    const uvR = (PI * 2 * t.r) / UVS.wall
    const body = scaleUV(new THREE.CylinderGeometry(t.r, t.r * 1.07, t.h, 28, 1), uvR, t.h / UVS.wall)
    xf(body, [t.x, t.h / 2, t.z])
    stone.push(paint(body, i % 2 ? '#f0dcb8' : '#f5e4c2'))
    const ring = scaleUV(new THREE.CylinderGeometry(t.r * 1.26, t.r * 1.1, 1.0, 28, 1), uvR, 0.3)
    xf(ring, [t.x, t.h + 0.1, t.z])
    stone.push(paint(ring, '#fbeccb'))
    const band = scaleUV(new THREE.CylinderGeometry(t.r * 1.1, t.r * 1.1, 0.4, 28, 1), uvR, 0.12)
    xf(band, [t.x, t.h * 0.55, t.z])
    stone.push(paint(band, '#fbeccb'))
    const rh = t.roofH
    const cone = scaleUV(new THREE.ConeGeometry(t.r * 1.45, rh, 28, 1, true), (PI * 2 * t.r * 1.45) / 3.5, Math.hypot(rh, t.r * 1.45) / 3.5)
    xf(cone, [t.x, t.h + 0.6 + rh / 2, t.z])
    roof.push(paint(cone, '#ffffff'))
    const top = t.h + 0.6 + rh
    iron.push(xf(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), [t.x, top + 1.3, t.z]))
    brass.push(xf(new THREE.SphereGeometry(0.22, 12, 10), [t.x, top + 0.1, t.z]))
    // golden pennant
    const flag = new THREE.PlaneGeometry(2.6, 1.15, 6, 2)
    const pos = flag.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const px = pos.getX(k)
      pos.setXYZ(k, px, pos.getY(k) * (1 - 0.85 * ((px + 1.3) / 2.6)), 0.12 * Math.sin(px * 2.2))
    }
    flag.computeVertexNormals()
    xf(flag, [t.x + 1.5, top + 2.2, t.z])
    cloth.push(paint(flag, '#f2b61f'))
    // windows towards the courtyard
    const ang = Math.atan2(-t.x, -t.z)
    for (const f of [0.38, 0.74]) {
      for (const da of [-0.55, 0.55]) {
        const a = ang + da
        const g = extrudeXY(archShape(0.9, 1.3), 0.3, 0.02, 2)
        xf(g, [t.x + Math.sin(a) * t.r * 0.99, t.h * f - 1, t.z + Math.cos(a) * t.r * 0.99], [0, a, 0])
        ;(f > 0.5 ? lit : dark).push(paint(g, f > 0.5 ? '#ffffff' : '#222a44'))
      }
    }
  })

  // the keep behind the north wall (only its upper part shows above the wall)
  sbox(stone, rand, 28, 17, 9, [0, 8.5, ZN - T - 4.0], '#efdcb6', 0.2)
  sbox(stone, rand, 28.6, 0.4, 9.6, [0, 17.2, ZN - T - 4.0], '#fbeccb', 0.08)
  crenelLine(stone, rand, [-13.4, ZN - T - 0.1], [13.4, ZN - T - 0.1], 17.4, 2.0)
  for (const x of [-8.6, 0, 8.6]) win(x, 12.6, ZN - T + 0.55, 0, true, 1.5, 3.2)
  for (const sd of [-1, 1]) {
    const tx = sd * 12.2
    const tz = ZN - T - 1.2
    const body = scaleUV(new THREE.CylinderGeometry(2.4, 2.5, 21, 24, 1), (PI * 2 * 2.4) / UVS.wall, 21 / UVS.wall)
    xf(body, [tx, 10.5, tz])
    stone.push(paint(body, '#f3e0bb'))
    const cone = scaleUV(new THREE.ConeGeometry(3.4, 7.5, 24, 1, true), (PI * 2 * 3.4) / 3.5, 8.2 / 3.5)
    xf(cone, [tx, 21.6 + 3.75, tz])
    roof.push(paint(cone, '#ffffff'))
    brass.push(xf(new THREE.SphereGeometry(0.28, 12, 10), [tx, 29.4, tz]))
  }
  return {
    stone: merge(stone),
    roof: merge(roof),
    dark: merge(dark),
    lit: merge(lit),
    iron: merge(iron),
    brass: merge(brass),
    cloth: merge(cloth),
  }
}

export function CourtWalls() {
  const m = useMats()
  const g = cached('final:castle', buildCastle)
  const flag = cached('final:flagMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }))
  return (
    <>
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.roof} material={m.roofClay} castShadow />
      <mesh geometry={g.dark} material={m.windowDark} />
      <mesh geometry={g.lit} material={m.windowLit} />
      <mesh geometry={g.iron} material={m.iron} />
      <mesh geometry={g.brass} material={m.brass} />
      <mesh geometry={g.cloth} material={flag} />
    </>
  )
}

// ---------------------------------------------------------------- golden banners (wall + pole)

const BANNER_W = 1.7
const BANNER_H = 4.2

function buildBanner() {
  const w = BANNER_W
  const h = BANNER_H
  const cloth = new THREE.PlaneGeometry(w, h, 5, 14)
  const pos = cloth.attributes.position
  const col = new Float32Array(pos.count * 3)
  const base = new THREE.Color('#f2b61f')
  const edge = new THREE.Color('#fff0b0')
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    let y = pos.getY(i)
    if (y < -h / 2 + 0.01) y += h * 0.14 * (1 - Math.abs(x) / (w / 2)) // swallow tail
    pos.setXYZ(i, x, y, 0.03 * Math.sin(y * 2.3 + x * 3.1) * (0.4 + (h / 2 - y) / h))
    const nearEdge = Math.abs(x) > w / 2 - w * 0.07 || y > h / 2 - 0.1
    c.copy(nearEdge ? edge : base).multiplyScalar(0.82 + 0.22 * Math.sin(y * 2.3 + x * 3.1 + 1))
    col.set([c.r, c.g, c.b], i * 3)
  }
  cloth.setAttribute('color', new THREE.BufferAttribute(col, 3))
  cloth.computeVertexNormals()
  xf(cloth, [0, -h / 2 - 0.05, 0.1])
  const parts: BG[] = [cloth]
  const sh = (depth: number, s: number, y: number, z: number, color: string) => {
    const g = flatShape(shieldShape(), depth)
    xf(g, [0, y, z], [0, 0, 0], s)
    parts.push(paint(g, color))
  }
  sh(0.03, 1.28, -h * 0.4, 0.16, '#ffd96a')
  sh(0.03, 1.1, -h * 0.4, 0.19, '#1c3a8c')
  const st = flatShape(starShape(0.5, 0.215), 0.03)
  xf(st, [0, -h * 0.4 + 0.1, 0.23], [0, 0, 0], 0.88)
  parts.push(paint(st, '#ffd96a'))
  const bar = new THREE.CylinderGeometry(0.05, 0.05, w + 0.5, 8)
  xf(bar, [0, 0, 0.1], [0, 0, PI / 2])
  const balls = [-1, 1].map((s) => xf(new THREE.SphereGeometry(0.09, 8, 6), [s * (w / 2 + 0.25), 0, 0.1]))
  return { cloth: merge(parts), iron: merge([bar]), brass: merge(balls) }
}

function buildPole(h: number) {
  return merge([xf(new THREE.CylinderGeometry(0.07, 0.1, h, 10), [0, h / 2, 0]), xf(new THREE.SphereGeometry(0.16, 12, 10), [0, h + 0.1, 0])])
}

/** Instance lists, computed once at module level. */
const WALL_BANNER_ITEMS: Placement[] = BANNERS_F.map(([x, y, z, rotY, s]) => ({ x, y, z, rotY, s }))
const POLE_BANNER_ITEMS: Placement[] = POLES_F.map(([x, z, h]) => ({ x, y: h - 0.5, z: z + 0.15, s: h > 5.6 ? 1.05 : 1.0 }))
const POLE6_ITEMS: Placement[] = POLES_F.filter((p) => p[2] === 6.0).map(([x, z]) => ({ x, z }))
const POLE54_ITEMS: Placement[] = POLES_F.filter((p) => p[2] === 5.4).map(([x, z]) => ({ x, z }))

export function GoldBanners() {
  const m = useMats()
  const g = cached('final:banner', buildBanner)
  const cloth = cached('final:bannerCloth', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.15 }))
  const pole6 = cached('final:pole6.0', () => buildPole(6.0))
  const pole54 = cached('final:pole5.4', () => buildPole(5.4))
  return (
    <>
      <Instanced geometry={g.cloth} material={cloth} items={WALL_BANNER_ITEMS} />
      <Instanced geometry={g.iron} material={m.iron} items={WALL_BANNER_ITEMS} />
      <Instanced geometry={g.brass} material={m.brass} items={WALL_BANNER_ITEMS} castShadow={false} />
      <Instanced geometry={g.cloth} material={cloth} items={POLE_BANNER_ITEMS} />
      <Instanced geometry={g.iron} material={m.iron} items={POLE_BANNER_ITEMS} />
      <Instanced geometry={g.brass} material={m.brass} items={POLE_BANNER_ITEMS} castShadow={false} />
      <Instanced geometry={pole6} material={m.iron} items={POLE6_ITEMS} />
      <Instanced geometry={pole54} material={m.iron} items={POLE54_ITEMS} />
    </>
  )
}

// ---------------------------------------------------------------- braziers + wall torches (flickering flames)

const BR_FLAME_Y = 1.04

function buildBrazier() {
  const rand = rng(77)
  const stone: BG[] = []
  const iron: BG[] = []
  const base = new THREE.CylinderGeometry(0.62, 0.7, 0.28, 16)
  xf(base, [0, 0.14, 0])
  boxUV(base, UVS.wall, 0.2, 0.2)
  stone.push(paint(base, STONE2, 0.05, rand))
  const col = new THREE.CylinderGeometry(0.2, 0.3, 0.55, 12)
  xf(col, [0, 0.55, 0])
  boxUV(col, UVS.wall, 0.4, 0.2)
  stone.push(paint(col, STONE))
  const bowl = new THREE.LatheGeometry(
    [new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.2, 0.0), new THREE.Vector2(0.45, 0.14), new THREE.Vector2(0.56, 0.36), new THREE.Vector2(0.58, 0.38)],
    20,
  )
  xf(bowl, [0, 0.76, 0])
  iron.push(bowl)
  iron.push(xf(new THREE.TorusGeometry(0.58, 0.04, 8, 24), [0, 1.14, 0], [PI / 2, 0, 0]))
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    iron.push(xf(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), [Math.sin(a) * 0.5, 0.78, Math.cos(a) * 0.5], [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35]))
  }
  const coals = new THREE.CylinderGeometry(0.5, 0.45, 0.06, 16)
  xf(coals, [0, 0.98, 0])
  return { stone: merge(stone), iron: merge(iron), coals }
}

function buildTorch() {
  const iron: BG[] = []
  iron.push(xf(rbox(0.3, 0.6, 0.08, 0.03), [0, 0, 0.04]))
  iron.push(xf(rbox(0.08, 0.08, 0.5, 0.02), [0, -0.2, 0.28]))
  iron.push(xf(rbox(0.1, 0.78, 0.1, 0.02), [0, 0.05, 0.5]))
  const cup = new THREE.LatheGeometry([new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.09, 0.0), new THREE.Vector2(0.17, 0.2), new THREE.Vector2(0.19, 0.22)], 12)
  xf(cup, [0, 0.4, 0.5])
  iron.push(cup)
  return merge(iron)
}

function flameGeo(scaleY: number) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.17, 0.06),
    new THREE.Vector2(0.23, 0.22),
    new THREE.Vector2(0.17, 0.48),
    new THREE.Vector2(0.07, 0.76),
    new THREE.Vector2(0.0, 1.0),
  ].map((p) => new THREE.Vector2(p.x, p.y * scaleY))
  return new THREE.LatheGeometry(pts, 10)
}

interface FlameSpec {
  x: number
  y: number
  z: number
  s: number
  ph: number
}

/** 15 flames: 4 brazier fires + 11 wall torches. */
const FLAMES: FlameSpec[] = [
  ...BRAZIERS_F.map(([x, z], i) => ({ x, y: BR_FLAME_Y, z, s: 1.0, ph: i * 1.7 })),
  ...TORCHES_F.map(([x, y, z, rot], i) => ({ x: x + Math.sin(rot) * 0.5, y: y + 0.6, z: z + Math.cos(rot) * 0.5, s: 0.42, ph: 5 + i * 0.93 })),
]
const TORCH_ITEMS: Placement[] = TORCHES_F.map(([x, y, z, rotY]) => ({ x, y, z, rotY }))
const BRAZIER_ITEMS: Placement[] = BRAZIERS_F.map(([x, z]) => ({ x, z }))

const dummy = new THREE.Object3D()

export function Fires() {
  const m = useMats()
  const outer = useRef<THREE.InstancedMesh>(null)
  const inner = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<(THREE.PointLight | null)[]>([])
  const br = cached('final:brazier', buildBrazier)
  const torch = cached('final:torch', buildTorch)
  const outerGeo = cached('final:flameOuter', () => flameGeo(1.0))
  const innerGeo = cached('final:flameInner', () => flameGeo(0.72))
  const fl = cached('final:flameMats', () => ({
    outer: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a1c').multiplyScalar(2.3), toneMapped: false, fog: false }),
    inner: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe27a').multiplyScalar(3.0), toneMapped: false, fog: false }),
    floorGlow: new THREE.MeshBasicMaterial({
      map: radialGlow(),
      color: new THREE.Color('#ff8a2a').multiplyScalar(1.3),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  }))

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const o = outer.current
    const n = inner.current
    if (!o || !n) return
    for (let i = 0; i < FLAMES.length; i++) {
      const f = FLAMES[i]
      const k = 1 + Math.sin(t * 13 + f.ph) * 0.1 + Math.sin(t * 27 + f.ph * 2.1) * 0.06
      const sway = Math.sin(t * 7 + f.ph * 1.3) * 0.07
      const w = f.s * (1.05 - (k - 1) * 0.8)
      dummy.position.set(f.x, f.y, f.z)
      dummy.rotation.set(sway * 0.8, 0, sway)
      dummy.scale.set(w, f.s * k * 1.2, w)
      dummy.updateMatrix()
      o.setMatrixAt(i, dummy.matrix)
      dummy.scale.set(w * 0.62, f.s * k * 1.1, w * 0.62)
      dummy.updateMatrix()
      n.setMatrixAt(i, dummy.matrix)
    }
    o.instanceMatrix.needsUpdate = true
    n.instanceMatrix.needsUpdate = true
    const ls = lights.current
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i]
      if (l) l.intensity = 20 + Math.sin(t * 11 + i * 2) * 3 + Math.sin(t * 23 + i) * 2
    }
  })

  return (
    <>
      <Instanced geometry={br.stone} material={m.stone} items={BRAZIER_ITEMS} />
      <Instanced geometry={br.iron} material={m.iron} items={BRAZIER_ITEMS} />
      <Instanced geometry={br.coals} material={m.glow} items={BRAZIER_ITEMS} castShadow={false} />
      <Instanced geometry={torch} material={m.iron} items={TORCH_ITEMS} />
      <instancedMesh ref={outer} args={[outerGeo, fl.outer, FLAMES.length]} frustumCulled={false} />
      <instancedMesh ref={inner} args={[innerGeo, fl.inner, FLAMES.length]} frustumCulled={false} />
      {BRAZIERS_F.map(([x, z], i) => (
        <group key={i}>
          <pointLight
            ref={(l) => {
              lights.current[i] = l
            }}
            position={[x, 1.9, z]}
            color="#ff9440"
            intensity={20}
            distance={13}
            decay={2}
          />
          <mesh position={[x, 0.2, z]} rotation={[-PI / 2, 0, 0]} material={fl.floorGlow}>
            <planeGeometry args={[8, 8]} />
          </mesh>
        </group>
      ))}
    </>
  )
}

// ---------------------------------------------------------------- flower pots

const POT_PALETTES = [
  ['#ff5a7a', '#ffd23a', '#ffffff'],
  ['#c07bff', '#ffffff', '#ff9a3a'],
  ['#ffd23a', '#ff5a7a', '#ff9a3a'],
]

function buildPot(v: number) {
  const rand = rng(900 + v * 11)
  const parts: BG[] = []
  const pot = new THREE.LatheGeometry(
    [new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.19, 0.0), new THREE.Vector2(0.22, 0.05), new THREE.Vector2(0.3, 0.38), new THREE.Vector2(0.33, 0.4), new THREE.Vector2(0.33, 0.46), new THREE.Vector2(0.29, 0.46), new THREE.Vector2(0.0, 0.42)],
    14,
  )
  parts.push(paint(pot, '#c9693a', 0.05, rand))
  for (let i = 0; i < 4; i++) {
    const a = rand() * PI * 2
    const r = rand() * 0.16
    const leaf = new THREE.SphereGeometry(0.16 + rand() * 0.06, 8, 6)
    xf(leaf, [Math.cos(a) * r, 0.52, Math.sin(a) * r], [0, 0, 0], [1.1, 0.7, 1.1])
    parts.push(paint(leaf, '#3f9a2c', 0.1, rand))
  }
  for (let i = 0; i < 8; i++) {
    const a = rand() * PI * 2
    const r = rand() * 0.22
    const h = 0.62 + rand() * 0.2
    const stem = new THREE.CylinderGeometry(0.01, 0.012, h - 0.45, 4)
    xf(stem, [Math.cos(a) * r, 0.45 + (h - 0.45) / 2, Math.sin(a) * r])
    parts.push(paint(stem, '#3f9a2c'))
    const head = new THREE.SphereGeometry(0.075, 8, 6)
    xf(head, [Math.cos(a) * r, h, Math.sin(a) * r], [0, 0, 0], [1, 0.65, 1])
    parts.push(paint(head, POT_PALETTES[v][Math.floor(rand() * 3)]))
    const core = new THREE.SphereGeometry(0.03, 6, 4)
    xf(core, [Math.cos(a) * r, h + 0.04, Math.sin(a) * r])
    parts.push(paint(core, '#ffcc33'))
  }
  return merge(parts)
}

const POT_GROUPS: Placement[][] = [[], [], []]
POTS_F.forEach(([x, z, v], i) => POT_GROUPS[v].push({ x, z, rotY: i * 1.9, s: 1.15 + (i % 3) * 0.15 }))

export function FlowerPots() {
  const m = useMats()
  const geos = cached('final:pots', () => [buildPot(0), buildPot(1), buildPot(2)])
  return (
    <>
      {POT_GROUPS.map((items, i) => (
        <Instanced key={i} geometry={geos[i]} material={m.painted} items={items} />
      ))}
    </>
  )
}
