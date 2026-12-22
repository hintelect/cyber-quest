import { forwardRef, useLayoutEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { boxUV, merge, paint, rbox, rng, xf, type V3 } from './geo'
import { cached, Instanced, useDisposable, type Placement } from './props'
import { FenceItems } from './stageKit'
import { UVS, useMats } from './materials'
import { shieldShape } from './shapes'
import { holoGradient, radialGlow } from './glowTextures'
import { useInteractable } from './interaction'
import { useOnTop } from './onTop'
import { FONT_CYR, FONT_LAT } from './fonts'
import { FENCE_ITEMS_M, PATH_STONES, SQUARE, type MsgStationDef } from '../data/messagesLayout'
import { useProgress } from '../state/progress'

const GOLD = '#ffc83d'

// ---------------------------------------------------------------- stepping stones + town square

function buildStone() {
  const g = rbox(0.95, 0.12, 0.76, 0.05, 2)
  xf(g, [0, 0.03, 0])
  boxUV(g, UVS.paving, 0.3, 0.2)
  return paint(g, '#ffffff')
}

const STONE_ITEMS: Placement[] = PATH_STONES.map((p) => ({ x: p.x, y: 0, z: p.z, rotY: p.rotY, s: p.s }))

export function StepPath() {
  const m = useMats()
  const geo = cached('msg:stepStone', buildStone)
  return <Instanced geometry={geo} material={m.paving} items={STONE_ITEMS} />
}

function buildSquare() {
  const rand = rng(23)
  const R = SQUARE.r
  const disc = new THREE.CylinderGeometry(R, R, 0.12, 56, 1)
  boxUV(disc, UVS.paving, 0.1, 0.4)
  paint(disc, '#ffffff')
  const curb: THREE.BufferGeometry[] = []
  const n = 26
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const b = rbox(0.62, 0.2, 0.42, 0.06, 2)
    boxUV(b, UVS.wall, rand() * 4, rand() * 4)
    xf(b, [Math.sin(a) * (R + 0.15), 0.06, Math.cos(a) * (R + 0.15)], [0, a, 0])
    curb.push(paint(b, '#ffffff', 0.08, rand))
  }
  // flat shield inlay (purple with a pale core)
  const mk = (depth: number) => new THREE.ExtrudeGeometry(shieldShape(), { depth, bevelEnabled: false })
  const outer = mk(0.03)
  xf(outer, [0, 0.07, 0.3], [-Math.PI / 2, 0, 0], 2.1)
  const inner = mk(0.03)
  xf(inner, [0, 0.1, 0.3], [-Math.PI / 2, 0, 0], 1.6)
  const ring = new THREE.TorusGeometry(R * 0.82, 0.05, 8, 64)
  xf(ring, [0, 0.07, 0], [Math.PI / 2, 0, 0])
  return {
    disc,
    curb: merge(curb),
    inlay: merge([paint(outer, '#8e54e8'), paint(inner, '#eadfff'), paint(ring, '#a98cf0')]),
  }
}

export function TownSquare() {
  const m = useMats()
  const g = cached('msg:townSquare', buildSquare)
  return (
    <group position={[SQUARE.x, 0, SQUARE.z]}>
      <mesh geometry={g.disc} material={m.paving} receiveShadow />
      <mesh geometry={g.curb} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.inlay} material={m.painted} receiveShadow />
    </group>
  )
}

// ---------------------------------------------------------------- fences

export function TownFences() {
  return <FenceItems items={FENCE_ITEMS_M} />
}

// ---------------------------------------------------------------- post office

function buildPostOffice() {
  const rand = rng(515)
  const plaster: THREE.BufferGeometry[] = []
  const wood: THREE.BufferGeometry[] = []
  const roof: THREE.BufferGeometry[] = []
  const glass: THREE.BufferGeometry[] = []
  const stone: THREE.BufferGeometry[] = []
  const paintd: THREE.BufferGeometry[] = []
  const W = 7
  const D = 5
  const H = 3.9
  const RH = 2.3
  const beam = (bw: number, bh: number, bd: number, p: V3, r: V3 = [0, 0, 0]) => {
    const g = rbox(bw, bh, bd, 0.03, 1)
    boxUV(g, UVS.wood, rand() * 3, rand() * 3)
    xf(g, p, r)
    wood.push(paint(g, '#ffffff', 0.1, rand))
  }
  plaster.push(paint(xf(rbox(W, H, D, 0.1, 2), [0, H / 2, 0]), '#ece1fa'))
  stone.push(paint(boxUV(xf(rbox(W + 0.25, 0.55, D + 0.25, 0.07, 2), [0, 0.27, 0]), UVS.wall, 0, 0), '#e6dccf'))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(0.24, H + 0.1, 0.24, [(sx * W) / 2, H / 2, (sz * D) / 2])
  for (const y of [1.3, H]) {
    beam(W + 0.3, 0.2, 0.3, [0, y, D / 2])
    beam(W + 0.3, 0.2, 0.3, [0, y, -D / 2])
    beam(0.3, 0.2, D + 0.3, [W / 2, y, 0])
    beam(0.3, 0.2, D + 0.3, [-W / 2, y, 0])
  }
  // door
  beam(1.5, 2.5, 0.2, [0, 1.25, D / 2 + 0.02])
  paintd.push(paint(xf(rbox(1.1, 2.2, 0.14, 0.05), [0, 1.1, D / 2 + 0.12]), '#7a3fd0'))
  paintd.push(paint(xf(new THREE.SphereGeometry(0.06, 10, 8), [0.35, 1.1, D / 2 + 0.22]), GOLD))
  stone.push(paint(boxUV(xf(rbox(2.4, 0.18, 0.95, 0.05), [0, 0.1, D / 2 + 0.6]), 3.4, 1, 1), '#efe6d8'))
  // windows
  for (const x of [-2.3, 2.3]) {
    const frame = rbox(1.5, 1.35, 0.14, 0.03, 1)
    boxUV(frame, UVS.wood, rand() * 3, rand() * 3)
    const gl = rbox(1.2, 1.05, 0.1, 0.02, 1)
    const sill = rbox(1.8, 0.12, 0.35, 0.03, 1)
    boxUV(sill, UVS.wood, 1, 1)
    const mull = rbox(0.06, 1.05, 0.06, 0.01, 1)
    const mull2 = rbox(1.2, 0.06, 0.06, 0.01, 1)
    wood.push(paint(xf(frame, [x, 1.95, D / 2 + 0.02]), '#ffffff'))
    wood.push(paint(xf(sill, [x, 1.2, D / 2 + 0.12]), '#ffffff'))
    wood.push(paint(xf(mull, [x, 1.95, D / 2 + 0.16]), '#ffffff'))
    wood.push(paint(xf(mull2, [x, 1.95, D / 2 + 0.16]), '#ffffff'))
    glass.push(paint(xf(gl, [x, 1.95, D / 2 + 0.09]), '#ffffff'))
  }
  // sign plaque above the door (text added in React)
  paintd.push(paint(xf(rbox(3.7, 1.05, 0.12, 0.08), [0, 3.25, D / 2 + 0.1]), '#ffd35a'))
  paintd.push(paint(xf(rbox(3.5, 0.85, 0.2, 0.07), [0, 3.25, D / 2 + 0.14]), '#2b4fd6'))
  // roof
  const half = W / 2 + 0.35
  const theta = Math.atan2(RH, half)
  const slabLen = Math.hypot(half, RH) + 0.1
  for (const sd of [-1, 1]) {
    const slab = rbox(slabLen, 0.2, D + 0.9, 0.05, 1)
    boxUV(slab, UVS.roof, 0, 0)
    xf(slab, [(sd * half) / 2, H + RH / 2 + 0.05, 0], [0, 0, -sd * theta])
    roof.push(paint(slab, '#ffffff', 0.08, rand))
  }
  const ridge = rbox(0.3, 0.26, D + 1.0, 0.07, 1)
  boxUV(ridge, UVS.wood, 0, 0)
  wood.push(paint(xf(ridge, [0, H + RH + 0.14, 0]), '#ffffff'))
  const gable = new THREE.Shape()
  gable.moveTo(-W / 2, 0)
  gable.lineTo(W / 2, 0)
  gable.lineTo(0, RH)
  gable.closePath()
  for (const sz of [-1, 1]) {
    const gg = new THREE.ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false })
    xf(gg, [0, H, sz * (D / 2) - 0.15])
    plaster.push(paint(gg, '#ece1fa'))
  }
  // chimney
  const ch = rbox(0.8, 2.2, 0.8, 0.08, 1)
  boxUV(ch, 3.4, 2, 2)
  stone.push(paint(xf(ch, [W / 4, H + RH * 0.8, -D / 5]), '#e0d0c0'))
  // small envelope emblem in the gable
  paintd.push(paint(xf(rbox(0.9, 0.62, 0.08, 0.04), [0, H + 0.8, D / 2 + 0.2]), '#ffffff'))
  const fl = new THREE.Shape()
  fl.moveTo(-0.45, 0.31)
  fl.lineTo(0.45, 0.31)
  fl.lineTo(0, -0.02)
  fl.closePath()
  paintd.push(paint(xf(new THREE.ExtrudeGeometry(fl, { depth: 0.02, bevelEnabled: false }), [0, H + 0.5, D / 2 + 0.25]), '#b99bff'))
  return {
    plaster: merge(plaster),
    wood: merge(wood),
    roof: merge(roof),
    glass: merge(glass),
    stone: merge(stone),
    paint: merge(paintd),
  }
}

export function PostOffice({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const m = useMats()
  const g = cached('msg:postOffice', buildPostOffice)
  const roofMat = cached('msg:roofPurple', () => {
    const c = m.roofBlue.clone()
    c.color = new THREE.Color('#9a6cff').multiplyScalar(3.2)
    return c
  })
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={g.plaster} material={m.plaster} castShadow receiveShadow />
      <mesh geometry={g.wood} material={m.woodDark} castShadow />
      <mesh geometry={g.roof} material={roofMat} castShadow />
      <mesh geometry={g.glass} material={m.windowDark} />
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.paint} material={m.painted} castShadow />
      <Text font={FONT_CYR} position={[0, 3.25, 2.5 + 0.27]} fontSize={0.62} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#0b1a60">
        Поща
      </Text>
    </group>
  )
}

// ---------------------------------------------------------------- mailbox

function buildMailbox() {
  const parts: THREE.BufferGeometry[] = []
  const p = (g: THREE.BufferGeometry, pos: V3, col: string, rot: V3 = [0, 0, 0]) => {
    xf(g, pos, rot)
    parts.push(paint(g, col))
  }
  p(rbox(1.2, 0.1, 1.0, 0.04, 1), [0, 0.05, 0], '#d3c9e0')
  p(rbox(0.55, 0.55, 0.55, 0.06, 2), [0, 0.37, 0], '#5a3aa8')
  p(rbox(1.2, 1.3, 1.0, 0.12, 3), [0, 1.2, 0], '#6d56ee')
  const top = new THREE.CylinderGeometry(0.6, 0.6, 1.0, 28, 1)
  p(top, [0, 1.85, 0], '#7f6cff', [Math.PI / 2, 0, 0])
  // gold bands
  p(rbox(1.24, 0.1, 1.04, 0.03, 1), [0, 0.68, 0], '#ffd35a')
  p(rbox(1.24, 0.1, 1.04, 0.03, 1), [0, 1.72, 0], '#ffd35a')
  // slot + envelope emblem
  p(rbox(0.72, 0.1, 0.08, 0.03, 1), [0, 1.5, 0.5], '#1a1030')
  p(rbox(0.56, 0.38, 0.05, 0.03, 1), [0, 1.0, 0.51], '#ffffff')
  const fs = new THREE.Shape()
  fs.moveTo(-0.27, 0.19)
  fs.lineTo(0.27, 0.19)
  fs.lineTo(0, -0.02)
  fs.closePath()
  p(new THREE.ExtrudeGeometry(fs, { depth: 0.02, bevelEnabled: false }), [0, 1.0, 0.54], '#b99bff')
  // red flag
  p(rbox(0.05, 0.6, 0.05, 0.015, 1), [0.67, 1.7, 0], '#c9c2d6')
  p(rbox(0.38, 0.22, 0.04, 0.02, 1), [0.86, 1.92, 0], '#ff3b3b')
  return merge(parts)
}

export function Mailbox({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const m = useMats()
  const g = cached('msg:mailbox', buildMailbox)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} scale={1.35}>
      <mesh geometry={g} material={m.painted} castShadow receiveShadow />
    </group>
  )
}

// ---------------------------------------------------------------- market stall

const STRIPES = ['#e4372f', '#fbf7ef', '#2d6be0']

function buildStall() {
  const rand = rng(626)
  const wood: THREE.BufferGeometry[] = []
  const paintd: THREE.BufferGeometry[] = []
  const w = (g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0]) => {
    boxUV(g, UVS.wood, rand() * 3, rand() * 3)
    xf(g, p, r)
    wood.push(paint(g, '#ffffff', 0.1, rand))
  }
  const q = (g: THREE.BufferGeometry, p: V3, col: string, r: V3 = [0, 0, 0]) => {
    xf(g, p, r)
    paintd.push(paint(g, col))
  }
  const SW = 4.2
  // posts (front lower, back taller: the awning slopes forwards)
  for (const sx of [-1, 1]) {
    w(rbox(0.16, 3.0, 0.16, 0.03, 1), [sx * 2.05, 1.5, 1.05])
    w(rbox(0.16, 4.6, 0.16, 0.03, 1), [sx * 2.05, 2.3, -1.0])
  }
  // counter
  w(rbox(4.0, 1.0, 0.9, 0.05, 2), [0, 0.5, 0.6])
  w(rbox(4.4, 0.1, 1.25, 0.04, 2), [0, 1.05, 0.62])
  // back wall + shelves
  w(rbox(4.1, 2.5, 0.1, 0.03, 1), [0, 1.25, -1.0])
  for (const y of [1.5, 2.1]) w(rbox(3.8, 0.07, 0.4, 0.02, 1), [0, y, -0.78])
  // crates
  w(rbox(0.7, 0.55, 0.7, 0.05, 2), [-2.55, 0.275, 1.0])
  w(rbox(0.6, 0.45, 0.6, 0.05, 2), [-2.45, 0.78, 1.0], [0, 0.4, 0])
  w(rbox(0.7, 0.55, 0.7, 0.05, 2), [2.55, 0.275, 0.8], [0, -0.3, 0])
  // game cases on the shelves and counter
  const cols = ['#ff4d6d', '#ffcf3f', '#35d0c0', '#6d8cff', '#a855f7', '#4cd964', '#ff9a2b']
  for (let i = 0; i < 9; i++) {
    q(rbox(0.3, 0.42, 0.06, 0.02, 1), [-1.7 + i * 0.42, 1.5 + 0.255, -0.78], cols[i % cols.length], [0, 0, ((i % 3) - 1) * 0.03])
    q(rbox(0.3, 0.42, 0.06, 0.02, 1), [-1.5 + i * 0.4, 2.1 + 0.255, -0.78], cols[(i + 3) % cols.length])
  }
  for (let i = 0; i < 4; i++) q(rbox(0.3, 0.42, 0.06, 0.02, 1), [-1.4 + i * 0.5, 1.1 + 0.25, 0.3], cols[(i + 1) % cols.length], [-0.25, 0.1 * i, 0])
  // striped awning: slanted slab of coloured stripes + round scallops on the front edge
  const n = 11
  const sw = (SW + 0.5) / n
  const tilt = Math.atan2(0.55, 2.45)
  for (let i = 0; i < n; i++) {
    const x = -((SW + 0.5) / 2) + sw * (i + 0.5)
    const col = STRIPES[i % 3]
    q(rbox(sw - 0.005, 0.1, 2.5, 0.03, 1), [x, 3.5, 0.15], col, [tilt, 0, 0])
    const disc = new THREE.CylinderGeometry(sw / 2, sw / 2, 0.06, 18)
    q(disc, [x, 3.2, 1.35], col, [Math.PI / 2 - tilt * 0.2, 0, 0])
  }
  return { wood: merge(wood), paint: merge(paintd) }
}

const PAD_BTNS: [number, number, string][] = [
  [0.42, 0.14, '#4cd964'],
  [0.42, -0.1, '#4fa9ff'],
  [0.3, 0.02, '#ff4d6d'],
  [0.54, 0.02, '#ffd24a'],
]

function Gamepad() {
  return (
    <group>
      <RoundedBox args={[1.25, 0.6, 0.2]} radius={0.16} smoothness={4}>
        <meshStandardMaterial color="#8d5bff" emissive="#6a3df0" emissiveIntensity={0.7} roughness={0.35} />
      </RoundedBox>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.55, -0.3, 0]} rotation={[0, 0, sd * 0.35]}>
          <capsuleGeometry args={[0.2, 0.28, 8, 16]} />
          <meshStandardMaterial color="#8d5bff" emissive="#6a3df0" emissiveIntensity={0.7} roughness={0.35} />
        </mesh>
      ))}
      {/* d-pad */}
      <group position={[-0.42, 0.02, 0.12]}>
        <mesh>
          <boxGeometry args={[0.28, 0.09, 0.06]} />
          <meshStandardMaterial color="#1c1840" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.09, 0.28, 0.06]} />
          <meshStandardMaterial color="#1c1840" />
        </mesh>
      </group>
      {/* buttons */}
      {PAD_BTNS.map(([x, y, c], i) => (
        <mesh key={i} position={[x, y, 0.12]}>
          <sphereGeometry args={[0.062, 12, 10]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.1} toneMapped={false} />
        </mesh>
      ))}
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, -0.1, 0.11]}>
          <sphereGeometry args={[0.07, 12, 10]} />
          <meshStandardMaterial color="#1c1840" roughness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

export function MarketStall({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const m = useMats()
  const g = cached('msg:marketStall', buildStall)
  const sign = useRef<THREE.Group>(null)
  const t = useRef(0)
  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    if (sign.current) sign.current.rotation.z = Math.sin(t.current * 1.2) * 0.012
  })
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.paint} material={m.painted} castShadow receiveShadow />
      {/* glowing screen on the back wall */}
      <mesh position={[1.3, 1.62, -0.93]}>
        <planeGeometry args={[0.9, 0.55]} />
        <meshStandardMaterial color="#6fd0ff" emissive="#3aa8ff" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      {/* gamepad sign above the awning */}
      <group ref={sign} position={[0, 4.55, -0.82]}>
        <RoundedBox args={[3.9, 1.3, 0.16]} radius={0.12} smoothness={4} position={[0, 0, -0.04]}>
          <meshStandardMaterial color="#ffd35a" emissive="#ffb300" emissiveIntensity={0.6} toneMapped={false} />
        </RoundedBox>
        <RoundedBox args={[3.7, 1.1, 0.2]} radius={0.1} smoothness={4}>
          <meshStandardMaterial color="#232a6b" emissive="#2b3ac0" emissiveIntensity={0.3} roughness={0.55} />
        </RoundedBox>
        <group position={[-1.2, 0.05, 0.16]} scale={0.8}>
          <Gamepad />
        </group>
        <Text font={FONT_CYR} position={[0.75, 0.0, 0.14]} fontSize={0.78} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.03} outlineColor="#0b0f40">
          игри
        </Text>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- ground station (glowing ring + floating sign)

function Check({ color }: { color: string }) {
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.3} roughness={0.4} toneMapped={false} />
  return (
    <group scale={1.1}>
      <RoundedBox args={[0.14, 0.4, 0.09]} radius={0.04} smoothness={3} position={[-0.2, -0.12, 0]} rotation={[0, 0, 0.82]}>
        {mat}
      </RoundedBox>
      <RoundedBox args={[0.14, 0.78, 0.09]} radius={0.04} smoothness={3} position={[0.13, 0, 0]} rotation={[0, 0, -0.72]}>
        {mat}
      </RoundedBox>
    </group>
  )
}

function stationGeo(ringR: number) {
  return cached('gstation:' + ringR, () => ({
    spill: new THREE.PlaneGeometry(ringR * 4.4, ringR * 4.4),
    ring: new THREE.TorusGeometry(ringR, 0.075, 12, 64),
    ring2: new THREE.TorusGeometry(ringR * 0.74, 0.035, 10, 64),
    column: new THREE.CylinderGeometry(ringR * 0.98, ringR * 0.98, 2.8, 40, 1, true),
  }))
}

export function GroundStation({ def, onInteract }: { def: MsgStationDef; onInteract: () => void }) {
  const done = useProgress((s) => !!s.missions[def.id])
  const glowTex = radialGlow()
  const holoTex = holoGradient()
  const geo = stationGeo(def.ringR)
  const base = done ? GOLD : def.color
  const { color, colTint, panelCol } = useMemo(() => {
    const c = new THREE.Color(base)
    return { color: c, colTint: c.clone().multiplyScalar(1.6), panelCol: c.clone().multiplyScalar(0.22) }
  }, [base])
  const k = done ? 0.45 : 1
  const ringMat = useDisposable(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3.2 * k, toneMapped: false }), [color, done])
  const ring2Mat = useDisposable(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 * k, toneMapped: false }), [color, done])
  const colMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ map: holoTex, color: colTint, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    [color, done],
  )
  const spillMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [color, done],
  )
  const borderMat = useDisposable(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4 * (done ? 0.6 : 1), toneMapped: false }), [color, done])
  const panelMat = useDisposable(() => new THREE.MeshStandardMaterial({ color: panelCol, emissive: color, emissiveIntensity: 0.18, roughness: 0.6 }), [color, done])
  const check = useRef<THREE.Group>(null)
  const signRef = useRef<THREE.Group>(null)
  useOnTop(signRef, done)
  const t = useRef(def.id * 1.3)

  useInteractable({ id: `station-${def.id}`, x: def.x, z: def.z, radius: 3.1, label: def.label, onInteract })

  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    const time = t.current
    const pulse = Math.sin(time * 2.4)
    ringMat.emissiveIntensity = (3.2 + pulse * 0.8) * k
    ring2Mat.emissiveIntensity = (2 + Math.sin(time * 2.4 + 1.2) * 0.5) * k
    colMat.opacity = (0.2 + pulse * 0.04) * (done ? 0.55 : 1)
    spillMat.opacity = (0.6 + pulse * 0.1) * (done ? 0.5 : 1)
    if (check.current) {
      check.current.rotation.y = time * 1.15
      check.current.position.y = def.signY - 1.25 + Math.sin(time * 1.8) * 0.1
    }
  })

  const lines = Math.max(1, Math.ceil((def.name.length * 0.27 * 0.56) / 3.3))
  const signH = 0.62 + lines * 0.36
  return (
    <group position={[def.x, 0, def.z]}>
      <mesh geometry={geo.spill} material={spillMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} />
      <mesh geometry={geo.ring} material={ringMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} />
      <mesh geometry={geo.ring2} material={ring2Mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} />
      <mesh geometry={geo.column} material={colMat} position={[0, 1.4, 0]} renderOrder={2} />

      {done && (
        <group ref={check} position={[0, def.signY - 1.25, 0]}>
          <Check color="#2fd06a" />
        </group>
      )}

      <Billboard ref={signRef} follow lockX lockZ position={[0, def.signY, 0]} scale={lines > 1 ? 0.8 : 1}>
        <mesh position={[0, 0, -0.03]} material={borderMat}>
          <boxGeometry args={[3.7, signH + 0.16, 0.08]} />
        </mesh>
        <RoundedBox args={[3.54, signH, 0.12]} radius={0.12} smoothness={4} material={panelMat} />
        <Text font={FONT_CYR} position={[-0.24, signH / 2 - 0.3, 0.08]} fontSize={0.3} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#10182b">
          Мисия
        </Text>
        <Text font={FONT_LAT} position={[0.5, signH / 2 - 0.3, 0.08]} fontSize={0.3} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#10182b">
          {String(def.num)}
        </Text>
        <Text font={FONT_CYR} position={[0, -0.22, 0.08]} fontSize={0.27} maxWidth={3.3} lineHeight={1.1} textAlign="center" color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#10182b">
          {def.name}
        </Text>
      </Billboard>
    </group>
  )
}

// ---------------------------------------------------------------- mission 4 scrolls

const goldMat = () =>
  cached('msg:waypointGold', () => new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ffb800', emissiveIntensity: 2.4, roughness: 0.35, toneMapped: false }))

const envelopeMats = () =>
  cached('msg:envelopeMats', () => ({
    body: new THREE.MeshStandardMaterial({ color: '#f4ecff', emissive: '#b27cff', emissiveIntensity: 0.9, roughness: 0.45, toneMapped: false }),
    flap: new THREE.MeshStandardMaterial({ color: '#d9c2ff', emissive: '#9d5cff', emissiveIntensity: 0.9, roughness: 0.5, side: THREE.DoubleSide, toneMapped: false }),
    seal: new THREE.MeshStandardMaterial({ color: '#8a3ffc', emissive: '#8a3ffc', emissiveIntensity: 1.6, toneMapped: false }),
  }))

const envelopeFlap = () =>
  cached('msg:scrollFlap', () => {
    const s = new THREE.Shape()
    s.moveTo(-0.34, 0.2)
    s.lineTo(0.34, 0.2)
    s.lineTo(0, -0.06)
    s.closePath()
    return new THREE.ShapeGeometry(s)
  })

/** Golden "!" waypoint marker (billboarded, bobbing, blooming). */
function Waypoint({ y }: { y: number }) {
  const g = useRef<THREE.Group>(null)
  const glowTex = radialGlow()
  const gold = goldMat()
  const t = useRef(0)
  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    const time = t.current
    if (g.current) {
      g.current.position.y = y + Math.sin(time * 2.0) * 0.14
      g.current.scale.setScalar(1 + Math.sin(time * 3.2) * 0.05)
    }
  })
  return (
    <Billboard follow lockX lockZ>
      <group ref={g} position={[0, y, 0]}>
        <mesh position={[0, 0, -0.1]}>
          <planeGeometry args={[2.6, 2.6]} />
          <meshBasicMaterial map={glowTex} color="#ffc83d" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={gold}>
          <cylinderGeometry args={[0.17, 0.1, 0.62, 18]} />
        </mesh>
        <mesh position={[0, 0.51, 0]} material={gold}>
          <sphereGeometry args={[0.17, 18, 12]} />
        </mesh>
        <mesh position={[0, -0.27, 0]} material={gold}>
          <sphereGeometry args={[0.108, 16, 12]} />
        </mesh>
      </group>
    </Billboard>
  )
}

export function ScrollItem({ index, x, z, onCollect }: { index: number; x: number; z: number; onCollect: (i: number) => void }) {
  const body = useRef<THREE.Group>(null)
  const glowTex = radialGlow()
  const holoTex = holoGradient()
  const flap = envelopeFlap()
  const mats = envelopeMats()
  const t = useRef((x + z) * 0.37)
  useInteractable({ id: `scroll-${index}`, x, z, radius: 2.3, label: 'Съобщение', onInteract: () => onCollect(index) })
  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    const time = t.current
    if (body.current) {
      body.current.position.y = 1.15 + Math.sin(time * 2.0) * 0.12
      body.current.rotation.y = time * 1.3
      body.current.rotation.z = Math.sin(time * 1.4) * 0.08
    }
  })
  return (
    <group position={[x, 0, z]}>
      {/* soft light on the ground + faint golden beam (visible from afar) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[2.8, 2.8]} />
        <meshBasicMaterial map={glowTex} color="#b983ff" transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.7, 0]} renderOrder={2}>
        <cylinderGeometry args={[0.38, 0.38, 3.4, 20, 1, true]} />
        <meshBasicMaterial map={holoTex} color="#ffd35a" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <group ref={body} position={[0, 1.15, 0]}>
        <RoundedBox args={[0.7, 0.46, 0.08]} radius={0.04} smoothness={3} material={mats.body} />
        {[-1, 1].map((sd) => (
          <mesh key={sd} geometry={flap} material={mats.flap} position={[0, 0, sd * 0.045]} rotation={[0, sd < 0 ? Math.PI : 0, 0]} />
        ))}
        {[-1, 1].map((sd) => (
          <mesh key={sd} material={mats.seal} position={[0, -0.04, sd * 0.065]}>
            <sphereGeometry args={[0.065, 14, 10]} />
          </mesh>
        ))}
      </group>
      <Waypoint y={2.95} />
    </group>
  )
}

// ---------------------------------------------------------------- scroll bursts (pooled, scene-local)

const SLOTS = 4
const SPARKS = 26
const LIFE = 1.3

const BURST_DX = new Float32Array(SPARKS)
const BURST_DY = new Float32Array(SPARKS)
const BURST_DZ = new Float32Array(SPARKS)
for (let i = 0; i < SPARKS; i++) {
  const a = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.5
  const sp = 1.2 + ((i * 37) % 10) / 5
  BURST_DX[i] = Math.cos(a) * sp
  BURST_DY[i] = 1.0 + ((i * 13) % 7) / 4
  BURST_DZ[i] = Math.sin(a) * sp
}
const SPARK_COLORS = ['#ffd35a', '#d6b8ff', '#ffffff']

export interface ScrollBurstsHandle {
  fire(x: number, y: number, z: number): void
}

export const ScrollBursts = forwardRef<ScrollBurstsHandle>(function ScrollBursts(_, ref) {
  const sparks = useRef<THREE.InstancedMesh>(null)
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const st = useMemo(
    () => ({
      active: new Array<boolean>(SLOTS).fill(false),
      age: new Float32Array(SLOTS),
      ox: new Float32Array(SLOTS),
      oy: new Float32Array(SLOTS),
      oz: new Float32Array(SLOTS),
      dummy: new THREE.Object3D(),
    }),
    [],
  )
  const geo = cached('msg:burstSphere', () => new THREE.SphereGeometry(1, 8, 6))
  const ringGeo = cached('msg:burstRing', () => new THREE.RingGeometry(0.85, 1.0, 40))
  const ringColor = useMemo(() => new THREE.Color('#c79bff').multiplyScalar(2.2), [])

  // colours are written once, before the first frame, so the shader never recompiles on the first pickup
  useLayoutEffect(() => {
    const s = sparks.current
    if (!s) return
    const c = new THREE.Color()
    const d = st.dummy
    d.position.set(0, 0, 0)
    d.scale.setScalar(0)
    d.updateMatrix()
    for (let i = 0; i < SLOTS * SPARKS; i++) {
      s.setColorAt(i, c.set(SPARK_COLORS[(i % SPARKS) % 3]).multiplyScalar(2.4))
      s.setMatrixAt(i, d.matrix)
    }
    s.instanceColor!.needsUpdate = true
    s.instanceMatrix.needsUpdate = true
  }, [st])

  useImperativeHandle(
    ref,
    () => ({
      fire(x, y, z) {
        const slot = st.active.indexOf(false)
        if (slot < 0) return
        st.active[slot] = true
        st.age[slot] = 0
        st.ox[slot] = x
        st.oy[slot] = y
        st.oz[slot] = z
        const r = rings.current[slot]
        if (r) {
          r.position.set(x, 0.08, z)
          r.visible = true
        }
      },
    }),
    [st],
  )

  useFrame((_, rawDt) => {
    const s = sparks.current
    if (!s) return
    const dt = Math.min(rawDt, 0.05)
    const d = st.dummy
    let wrote = false
    for (let slot = 0; slot < SLOTS; slot++) {
      if (!st.active[slot]) continue
      const age = (st.age[slot] += dt)
      const ring = rings.current[slot]
      const base = slot * SPARKS
      if (age >= LIFE) {
        d.position.set(0, 0, 0)
        d.scale.setScalar(0)
        d.updateMatrix()
        for (let i = 0; i < SPARKS; i++) s.setMatrixAt(base + i, d.matrix)
        if (ring) ring.visible = false
        st.active[slot] = false
        wrote = true
        continue
      }
      const sc = Math.max(0.001, 0.11 * (1 - age / LIFE))
      for (let i = 0; i < SPARKS; i++) {
        d.position.set(st.ox[slot] + BURST_DX[i] * age, st.oy[slot] + BURST_DY[i] * age - age * age * 2.2, st.oz[slot] + BURST_DZ[i] * age)
        d.scale.setScalar(sc)
        d.updateMatrix()
        s.setMatrixAt(base + i, d.matrix)
      }
      wrote = true
      if (ring) {
        ring.scale.setScalar(0.3 + age * 3.2)
        ;(ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - age / 0.9)
      }
    }
    if (wrote) s.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <instancedMesh ref={sparks} args={[geo, undefined, SLOTS * SPARKS]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      {Array.from({ length: SLOTS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            rings.current[i] = m
          }}
          geometry={ringGeo}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
          frustumCulled={false}
        >
          <meshBasicMaterial color={ringColor} transparent opacity={1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
})

// ---------------------------------------------------------------- castle gate sign

/** Big blue "Сигурен интернет" sign on top of the castle gate wall (local origin = gate centre on the ground). */
export function GateSign() {
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const t = useRef(0)
  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    if (mat.current) mat.current.emissiveIntensity = 1.4 + Math.sin(t.current * 1.6) * 0.3
  })
  return (
    <group position={[0, 6.75, -0.45]}>
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[5.5, 1.45, 0.22]} />
        <meshStandardMaterial ref={mat} color="#59b4ff" emissive="#2f8cff" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      <RoundedBox args={[5.25, 1.2, 0.3]} radius={0.1} smoothness={4}>
        <meshStandardMaterial color="#1c4fb5" emissive="#1c4fb5" emissiveIntensity={0.35} roughness={0.5} />
      </RoundedBox>
      <Text font={FONT_CYR} position={[0, 0.02, 0.18]} fontSize={0.56} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#0b2a66">
        Сигурен интернет
      </Text>
    </group>
  )
}
