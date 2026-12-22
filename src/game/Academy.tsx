import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { boxUV, extrudeUp, extrudeXY, merge, paint, rbox, rng, scaleUV, xf, type V3 } from './geo'
import { cached, type Placement } from './props'
import { FenceItems } from './stageKit'
import { UVS, useMats } from './materials'
import { archShape, shieldShape } from './shapes'
import { radialGlow } from './glowTextures'
import { FONT_CYR } from './fonts'
import { COURT, COURT_Y, EXIT_PORTAL, FENCE_X } from '../data/academyLayout'

const UVB = 4.5 // metres per stone texture tile on the facade
const PODIUM_TOP = 0.74
const HALL_H = 7.6
const HALL_TOP = PODIUM_TOP + HALL_H
const HALL_FRONT = -14 // front plane of the low hall + wings
const FRONT = -13.85 // front plane of the tall central block (entrance, sign, emblem)
const TOWER_H = 16.4
const TOWER_TOP = PODIUM_TOP + TOWER_H
const TOWER_Z = -16.45
/** The whole building is built big, then shrunk so the facade fits the default camera. Pivot: front centre. */
export const ACADEMY_SCALE = 0.82

// ---------------------------------------------------------------- courtyard

/** Rectangle in extrudeUp's shape plane for world x in [x0,x1], world z in [z0,z1] (shape y = -z). */
function rectShape(x0: number, x1: number, z0: number, z1: number) {
  const s = new THREE.Shape()
  s.moveTo(x0, -z1)
  s.lineTo(x1, -z1)
  s.lineTo(x1, -z0)
  s.lineTo(x0, -z0)
  s.closePath()
  return s
}

function buildCourt() {
  const rand = rng(77)
  const slab = extrudeUp(rectShape(COURT.x0, COURT.x1, -12.7, 12.0), COURT_Y, 0.03, UVS.paving)
  // curb blocks on the left/right edges (the exit portal gap is skipped)
  const curb: THREE.BufferGeometry[] = []
  for (const sd of [-1, 1]) {
    for (let z = -12.2; z <= 11.6; z += 1.1) {
      if (sd > 0 && z > EXIT_PORTAL.z - 2.5 && z < EXIT_PORTAL.z + 2.6) continue
      const b = rbox(0.55, 0.26, 1.05, 0.06, 2)
      boxUV(b, UVS.wall, rand() * 4, rand() * 4)
      paint(b, '#ffffff', 0.1, rand)
      xf(b, [sd * (COURT.x1 + 0.1), 0.13, z])
      curb.push(b)
    }
  }
  // lighter inlay: a path from the steps between the two inner stations
  const inlay = xf(extrudeUp(rectShape(-1.9, 1.9, -12.7, -0.5), 0.03, 0.01, UVS.slab), [0, COURT_Y, 0])
  return { slab, curb: merge(curb), inlay }
}

export function Courtyard() {
  const m = useMats()
  const g = cached('academy:court', buildCourt)
  return (
    <group>
      <mesh geometry={g.slab} material={m.paving} receiveShadow />
      <mesh geometry={g.curb} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.inlay} material={m.slateLight} receiveShadow />
    </group>
  )
}

// ---------------------------------------------------------------- fences

function buildFenceItems() {
  const out: Placement[] = []
  for (let z = -11; z <= 11; z += 2) {
    out.push({ x: -FENCE_X, y: COURT_Y, z, rotY: Math.PI / 2 })
    if (!(z > 0 && z < 6)) out.push({ x: FENCE_X, y: COURT_Y, z, rotY: Math.PI / 2 })
  }
  // front returns either side of the lobby gate
  for (let x = 5; x <= 13; x += 2) {
    out.push({ x, y: COURT_Y, z: 11.3, rotY: 0 })
    out.push({ x: -x, y: COURT_Y, z: 11.3, rotY: 0 })
  }
  return out
}

const FENCE_ITEMS: Placement[] = buildFenceItems()

export function Fences() {
  return <FenceItems items={FENCE_ITEMS} />
}

// ---------------------------------------------------------------- the academy building

function buildAcademy() {
  const rand = rng(2025)
  const stone: THREE.BufferGeometry[] = []
  const roof: THREE.BufferGeometry[] = []
  const dark: THREE.BufferGeometry[] = []
  const lit: THREE.BufferGeometry[] = []
  const iron: THREE.BufferGeometry[] = []
  const brass: THREE.BufferGeometry[] = []

  const block = (w: number, h: number, d: number, p: V3, col: string, r = 0.2) => {
    const g = rbox(w, h, d, r, 2)
    xf(g, p)
    boxUV(g, UVB, rand() * 4, rand() * 4)
    stone.push(paint(g, col, 0.03, rand))
  }
  // podium + steps
  block(31, 0.64, 10, [0, COURT_Y + 0.32, -18.6], '#e6dccf', 0.1)
  for (let i = 0; i < 4; i++) {
    const front = -12.4 - 0.32 * i
    const back = FRONT + 0.05
    const d = front - back
    const h = 0.16 * (i + 1)
    const g = rbox(7.8 - i * 0.25, h, d, 0.04, 1)
    xf(g, [0, COURT_Y + h / 2, (front + back) / 2])
    boxUV(g, UVS.slab, rand() * 3, rand() * 3)
    stone.push(paint(g, '#f2e9dc'))
  }

  // hall + tower + wings
  block(12.4, HALL_H, 5.5, [0, PODIUM_TOP + HALL_H / 2, -16.75], '#efe6da')
  block(8.4, TOWER_H, 5.2, [0, PODIUM_TOP + TOWER_H / 2, TOWER_Z], '#e6dcd2')
  const WING_H = HALL_H
  for (const sd of [-1, 1]) block(7.8, WING_H, 5.2, [sd * 9.8, PODIUM_TOP + WING_H / 2, -16.6], sd < 0 ? '#e9dfd6' : '#efe6da')
  // belt courses
  block(12.6, 0.35, 0.9, [0, HALL_TOP - 0.1, HALL_FRONT - 0.15], '#f7efe3', 0.08)
  block(8.7, 0.35, 0.8, [0, PODIUM_TOP + 10.6, FRONT - 0.1], '#f7efe3', 0.08)
  for (const sd of [-1, 1]) block(7.9, 0.3, 0.8, [sd * 9.8, PODIUM_TOP + WING_H - 0.1, HALL_FRONT - 0.1], '#f7efe3', 0.08)
  // crenellations on the hall front flanks
  for (const sd of [-1, 1]) for (const x of [4.9, 6.0]) block(1.0, 0.9, 0.85, [sd * x, HALL_TOP + 0.4, HALL_FRONT - 0.3], '#f4ecdf', 0.12)

  // entrance arch frame (stone) with a recessed glowing doorway added separately
  const frameShape = archShape(4.7, 3.4)
  frameShape.holes.push(archShape(3.4, 3.4))
  const frame = extrudeXY(frameShape, 0.5, 0.04, UVB)
  xf(frame, [0, PODIUM_TOP, FRONT + 0.1])
  stone.push(paint(frame, '#fff7ec'))
  // keystone
  block(0.9, 0.8, 0.7, [0, PODIUM_TOP + 3.4 + 2.35 + 0.1, FRONT + 0.1], '#fffaf0', 0.1)
  // door pilasters
  for (const sd of [-1, 1]) {
    block(0.5, 4.6, 0.6, [sd * 2.75, PODIUM_TOP + 2.3, FRONT + 0.2], '#f4ecdf', 0.1)
    block(0.7, 0.3, 0.8, [sd * 2.75, PODIUM_TOP + 4.75, FRONT + 0.2], '#fff8ee', 0.08)
  }

  const win = (x: number, y: number, z: number, w = 1.1, h = 2.3, litNow = false) => {
    const g = extrudeXY(archShape(w, h - w / 2), 0.3, 0.03, 2)
    xf(g, [x, y - h / 2, z])
    ;(litNow ? lit : dark).push(paint(g, '#ffffff'))
    block(w + 0.5, 0.26, 0.55, [x, y - h / 2 - 0.08, z + 0.1], '#fff6ea', 0.06)
  }
  for (const sd of [-1, 1]) {
    win(sd * 8.2, 5.3, HALL_FRONT)
    win(sd * 11.4, 5.3, HALL_FRONT)
    win(sd * 8.2, 1.9, HALL_FRONT, 0.8, 1.2)
    win(sd * 11.4, 1.9, HALL_FRONT, 0.8, 1.2)
    win(sd * 5.35, 4.9, HALL_FRONT, 0.9, 2.2, true)
  }

  // pyramid roof helper (flat-shaded, rectangular footprint)
  const pyramid = (cx: number, base: number, cz: number, hx: number, hz: number, h: number, uv: number) => {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, h, 4, 1, true)
    g.rotateY(Math.PI / 4)
    xf(g, [0, 0, 0], [0, 0, 0], [hx * 2, 1, hz * 2])
    g.translate(cx, base + h / 2, cz)
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    boxUV(flat, uv, 0, 0)
    roof.push(paint(flat, '#ffffff', 0.05, rand))
  }
  // main tower roof + finial
  pyramid(0, TOWER_TOP, TOWER_Z, 5.1, 3.7, 6.0, 2.4)
  iron.push(xf(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 8), [0, TOWER_TOP + 6.0 + 1.2, TOWER_Z]))
  brass.push(xf(new THREE.SphereGeometry(0.2, 12, 10), [0, TOWER_TOP + 6.0 + 2.9, TOWER_Z]))
  // wing hip roofs
  for (const sd of [-1, 1]) pyramid(sd * 9.8, PODIUM_TOP + WING_H, -16.6, 4.5, 3.2, 3.2, 2.2)

  // round towers with cone roofs
  const tower = (x: number, z: number, r: number, h: number, roofH: number, col: string) => {
    const wallUV = (2 * Math.PI * r) / UVB
    const body = scaleUV(new THREE.CylinderGeometry(r, r * 1.08, h, 28, 1), wallUV, h / UVB)
    xf(body, [x, PODIUM_TOP + h / 2, z])
    stone.push(paint(body, col))
    const ring = scaleUV(new THREE.CylinderGeometry(r * 1.2, r * 1.1, 0.8, 28, 1), wallUV, 0.2)
    xf(ring, [x, PODIUM_TOP + h + 0.05, z])
    stone.push(paint(ring, '#f6eee2'))
    const rr = r * 1.4
    const cone = new THREE.ConeGeometry(rr, roofH, 28, 1, true)
    scaleUV(cone, (2 * Math.PI * rr) / 3, Math.hypot(roofH, rr) / 3)
    xf(cone, [x, PODIUM_TOP + h + 0.45 + roofH / 2, z])
    roof.push(paint(cone, '#ffffff', 0.03, rand))
    iron.push(xf(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), [x, PODIUM_TOP + h + 0.45 + roofH + 0.7, z]))
    brass.push(xf(new THREE.SphereGeometry(0.13, 10, 8), [x, PODIUM_TOP + h + 0.45 + roofH + 1.75, z]))
    for (const f of [0.55, 0.8]) {
      const g = extrudeXY(archShape(0.7, 1.2), 0.3, 0.02, 2)
      xf(g, [x, PODIUM_TOP + h * f - 1, z + r])
      ;(f > 0.7 ? lit : dark).push(paint(g, '#ffffff'))
    }
  }
  for (const sd of [-1, 1]) {
    tower(sd * 6.4, -14.75, 1.45, 12.4, 5.0, '#e4dad2')
    tower(sd * 13.6, -15.4, 1.9, 9.6, 4.6, '#ece3d6')
  }
  return {
    stone: merge(stone),
    roof: merge(roof),
    dark: merge(dark),
    lit: merge(lit),
    iron: merge(iron),
    brass: merge(brass),
  }
}

function buildDoorway() {
  const door = new THREE.ShapeGeometry(archShape(3.4, 3.4), 24)
  const pos = door.attributes.position
  const cols = new Float32Array(pos.count * 3)
  const bottom = new THREE.Color('#3f94ff').multiplyScalar(1.25)
  const top = new THREE.Color('#1a48d0').multiplyScalar(0.8)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp(pos.getY(i) / 5.1, 0, 1)
    c.copy(bottom).lerp(top, Math.pow(t, 0.8))
    cols.set([c.r, c.g, c.b], i * 3)
  }
  door.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  const rimShape = archShape(3.4, 3.4)
  rimShape.holes.push(archShape(3.1, 3.4))
  const rim = new THREE.ExtrudeGeometry(rimShape, { depth: 0.06, bevelEnabled: false })
  return { door, rim }
}

function buildEmblem() {
  const mk = (depth: number, bevel: number) => new THREE.ExtrudeGeometry(shieldShape(), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 })
  // padlock: pale body + shackle, dark keyhole (positions relative to the padlock group, scale 1.1)
  const lock = merge([
    paint(xf(rbox(0.46, 0.36, 0.1, 0.05, 3), [0, -0.05, 0]), '#f2f9ff'),
    paint(xf(new THREE.TorusGeometry(0.13, 0.04, 10, 24, Math.PI), [0, 0.14, 0]), '#f2f9ff'),
    paint(xf(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10), [-0.13, 0.08, 0]), '#f2f9ff'),
    paint(xf(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10), [0.13, 0.08, 0]), '#f2f9ff'),
  ])
  const keyhole = merge([
    paint(xf(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 14), [0, -0.04, 0.056], [Math.PI / 2, 0, 0]), '#17315e'),
    paint(xf(new THREE.BoxGeometry(0.035, 0.09, 0.02), [0, -0.11, 0.056]), '#17315e'),
  ])
  return { outer: mk(0.14, 0.04), inner: mk(0.06, 0.02), lock, keyhole }
}

function buildSign() {
  return {
    trim: xf(new THREE.BoxGeometry(6.9, 2.3, 0.2), [0, 0, -0.02]),
    plate: rbox(6.6, 2.0, 0.3, 0.12, 4),
    ends: merge([xf(new THREE.BoxGeometry(0.5, 2.6, 0.34), [-3.55, 0, 0]), xf(new THREE.BoxGeometry(0.5, 2.6, 0.34), [3.55, 0, 0])]),
  }
}

function Sign() {
  const g = cached('academy:sign', buildSign)
  return (
    <group position={[0, 8.7, FRONT + 0.2]}>
      <mesh geometry={g.trim}>
        <meshStandardMaterial color="#59b4ff" emissive="#2f8cff" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      <mesh geometry={g.plate}>
        <meshStandardMaterial color="#1c4fb5" emissive="#1c4fb5" emissiveIntensity={0.35} roughness={0.5} />
      </mesh>
      <mesh geometry={g.ends}>
        <meshStandardMaterial color="#163f93" roughness={0.5} />
      </mesh>
      <Text
        font={FONT_CYR}
        position={[0, 0.02, 0.2]}
        fontSize={0.78}
        lineHeight={1.0}
        textAlign="center"
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.025}
        outlineColor="#0b2a66"
      >
        {'Академия\nна паролите'}
      </Text>
    </group>
  )
}

function Emblem({ outerMat, innerMat }: { outerMat: React.RefObject<THREE.MeshStandardMaterial | null>; innerMat: React.RefObject<THREE.MeshStandardMaterial | null> }) {
  const g = cached('academy:emblem', buildEmblem)
  return (
    <group position={[0, PODIUM_TOP + 11.5, FRONT + 0.22]} scale={2.9}>
      <mesh geometry={g.outer} position={[0, 0, -0.07]}>
        <meshStandardMaterial ref={outerMat} color="#3d9cff" emissive="#1f7bff" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      <mesh geometry={g.inner} scale={0.8}>
        <meshStandardMaterial ref={innerMat} color="#1450c8" emissive="#1450c8" emissiveIntensity={0.5} roughness={0.4} toneMapped={false} />
      </mesh>
      <group position={[0, -0.04, 0.1]} scale={1.1}>
        <mesh geometry={g.lock}>
          <meshStandardMaterial color="#ffffff" vertexColors emissive="#bfe4ff" emissiveIntensity={0.7} roughness={0.35} />
        </mesh>
        <mesh geometry={g.keyhole}>
          <meshStandardMaterial color="#ffffff" vertexColors />
        </mesh>
      </group>
    </group>
  )
}

export function AcademyBuilding() {
  const m = useMats()
  const g = cached('academy:building', buildAcademy)
  const d = cached('academy:door', buildDoorway)
  const spill = radialGlow()
  const rimMat = useRef<THREE.MeshStandardMaterial>(null)
  const spillMat = useRef<THREE.MeshBasicMaterial>(null)
  const emblemOuter = useRef<THREE.MeshStandardMaterial>(null)
  const emblemInner = useRef<THREE.MeshStandardMaterial>(null)
  const t = useRef(0)
  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    const time = t.current
    const p = Math.sin(time * 1.6)
    const e = Math.sin(time * 1.8)
    if (rimMat.current) rimMat.current.emissiveIntensity = 3.4 + p * 0.7
    if (spillMat.current) spillMat.current.opacity = 0.5 + p * 0.1
    if (emblemOuter.current) emblemOuter.current.emissiveIntensity = 1.5 + e * 0.35
    if (emblemInner.current) emblemInner.current.emissiveIntensity = 0.5 + e * 0.12
  })
  return (
    <group position={[0, 0, HALL_FRONT * (1 - ACADEMY_SCALE)]} scale={ACADEMY_SCALE}>
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.roof} material={m.roofBlue} castShadow />
      <mesh geometry={g.dark} material={m.windowDark} />
      <mesh geometry={g.lit} material={m.windowLit} />
      <mesh geometry={g.iron} material={m.iron} castShadow />
      <mesh geometry={g.brass} material={m.brass} />
      {/* glowing doorway */}
      <mesh geometry={d.door} position={[0, PODIUM_TOP, FRONT + 0.03]}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={d.rim} position={[0, PODIUM_TOP, FRONT + 0.05]}>
        <meshStandardMaterial ref={rimMat} color="#6cc4ff" emissive="#3aa8ff" emissiveIntensity={3.4} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, COURT_Y + 0.011, -11.2]}>
        <planeGeometry args={[9, 5.6]} />
        <meshBasicMaterial ref={spillMat} map={spill} color="#2f8cff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <Sign />
      <Emblem outerMat={emblemOuter} innerMat={emblemInner} />
    </group>
  )
}
