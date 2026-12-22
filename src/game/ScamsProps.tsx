import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { boxUV, merge, paint, rbox, ribbon, rng, xf, type V3 } from './geo'
import { cached, Instanced, type Placement } from './props'
import { FenceItems } from './stageKit'
import { UVS, useMats } from './materials'
import { box, clothMat, cylg, flagMat, sph, strut, stripe } from './clothKit'
import {
  BALLOON_SPOTS,
  BOOTHS,
  EXIT_PORTAL_S,
  FAIR,
  FERRIS,
  ORANGE,
  PADS,
  PATHS,
  PLAZA,
  POLES,
  ROUND_TENTS,
  STRANDS,
  type BoothSpec,
  type RoundTentSpec,
} from '../data/scamsLayout'

const CREAM = '#fff6e6'

const bulbMat = () => cached('scams:bulbMat', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.2), toneMapped: false }))
const bulbMatInst = () => cached('scams:bulbMatInst', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), toneMapped: false }))

const stripeIndex = (angle: number, n: number) => Math.floor((Math.atan2(Math.sin(angle), Math.cos(angle)) / (Math.PI * 2) + 0.5) * n) % 2

const tri = (w: number, h: number) => {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.lineTo(w, h * 0.5)
  s.lineTo(0, h)
  s.closePath()
  return new THREE.ShapeGeometry(s)
}

// module-level scratch (useFrame must not allocate)
const M4 = new THREE.Matrix4()
const OBJ = new THREE.Object3D()
const QUAT = new THREE.Quaternion()
const POS = new THREE.Vector3()
const SCL = new THREE.Vector3()
const DIR = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const COL = new THREE.Color()

// ---------------------------------------------------------------- ground: packed earth, paths, pads, fence

function dirtTexture() {
  return cached('scams:dirt', () => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#d9b27c'
    ctx.fillRect(0, 0, 256, 256)
    const rand = rng(99)
    for (let i = 0; i < 1500; i++) {
      const v = rand()
      ctx.fillStyle = v < 0.5 ? 'rgba(150,100,55,0.22)' : v < 0.8 ? 'rgba(255,230,180,0.2)' : 'rgba(110,70,40,0.3)'
      const s = 1 + rand() * 3.6
      ctx.beginPath()
      ctx.arc(rand() * 256, rand() * 256, s, 0, Math.PI * 2)
      ctx.fill()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set((FAIR.x1 - FAIR.x0) / 4, (FAIR.z1 - FAIR.z0) / 4)
    t.anisotropy = 4
    return t
  })
}

function buildPaths() {
  const edge = merge(PATHS.map((p, i) => ribbon(p.pts, p.w + 0.5, 0.03, '#b79c78', UVS.wall, 10 + i)))
  const top = merge(PATHS.map((p, i) => ribbon(p.pts, p.w, 0.055, '#ffffff', UVS.paving, 30 + i)))
  return { edge, top }
}

function buildPads() {
  const rand = rng(61)
  const disc: THREE.BufferGeometry[] = []
  const curb: THREE.BufferGeometry[] = []
  const inlay: THREE.BufferGeometry[] = []
  for (const p of PADS) {
    const d = new THREE.CylinderGeometry(p.r, p.r, 0.12, 48, 1)
    xf(d, [p.x, 0, p.z])
    boxUV(d, UVS.paving, 0.1, 0.4)
    disc.push(paint(d, '#ffffff'))
    const n = Math.max(12, Math.round((Math.PI * 2 * p.r) / 0.72))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const b = rbox(0.62, 0.2, 0.42, 0.06, 2)
      boxUV(b, UVS.wall, rand() * 4, rand() * 4)
      xf(b, [p.x + Math.sin(a) * (p.r + 0.12), 0.06, p.z + Math.cos(a) * (p.r + 0.12)], [0, a, 0])
      curb.push(paint(b, '#ffffff', 0.08, rand))
    }
    if (p.plaza) {
      for (const [rr, col] of [[p.r * 0.86, ORANGE], [p.r * 0.5, '#ffd23a']] as [number, string][]) {
        const t = new THREE.TorusGeometry(rr, 0.06, 6, 64)
        xf(t, [p.x, 0.075, p.z], [Math.PI / 2, 0, 0])
        inlay.push(paint(t, col))
      }
    }
  }
  return { disc: merge(disc), curb: merge(curb), inlay: merge(inlay) }
}

const FENCE_ITEMS: Placement[] = (() => {
  const out: Placement[] = []
  const x1 = FAIR.x1 - 0.1
  for (let z = FAIR.z0 + 1; z <= FAIR.z1 - 0.5; z += 2) {
    out.push({ x: -x1, z, rotY: Math.PI / 2 })
    if (!(z > EXIT_PORTAL_S.z - 4.4 && z < EXIT_PORTAL_S.z + 4.4)) out.push({ x: x1, z, rotY: Math.PI / 2 })
  }
  for (let x = FAIR.x0 + 1; x <= FAIR.x1 - 1; x += 2) {
    out.push({ x, z: FAIR.z0 + 0.2, rotY: 0 })
    if (Math.abs(x) > 5.4) out.push({ x, z: FAIR.z1 - 0.1, rotY: 0 })
  }
  return out
})()

export function FairGround() {
  const m = useMats()
  const tex = dirtTexture()
  const p = cached('scams:paths', buildPaths)
  const g = cached('scams:pads', buildPads)
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[FAIR.x1 - FAIR.x0, FAIR.z1 - FAIR.z0]} />
        <meshStandardMaterial map={tex} color="#fff0d8" roughness={1} />
      </mesh>
      <mesh geometry={p.edge} material={m.stone} receiveShadow />
      <mesh geometry={p.top} material={m.paving} receiveShadow />
      <mesh geometry={g.disc} material={m.paving} receiveShadow />
      <mesh geometry={g.curb} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.inlay} material={m.painted} />
      <FenceItems items={FENCE_ITEMS} />
    </>
  )
}

// ---------------------------------------------------------------- round striped tents

function buildRoundTent(s: RoundTentSpec) {
  const { r, h, a, b } = s
  const roofH = r * 0.95
  const roofR = r * 1.2
  const wall = new THREE.CylinderGeometry(r, r, h, 16, 1, true)
  xf(wall, [0, h / 2, 0])
  const roof = new THREE.ConeGeometry(roofR, roofH, 16, 1, true)
  xf(roof, [0, h + roofH / 2, 0])
  const parts: THREE.BufferGeometry[] = [stripe(wall, 8, a, b), stripe(roof, 8, a, b)]
  for (let i = 0; i < 16; i++) {
    const ang = ((i + 0.5) / 16) * Math.PI * 2
    const v = new THREE.ConeGeometry(0.26, 0.42, 4, 1)
    xf(v, [Math.sin(ang) * (roofR - 0.05), h - 0.18, Math.cos(ang) * (roofR - 0.05)], [Math.PI, Math.PI / 4, 0])
    parts.push(paint(v, stripeIndex(ang, 8) ? b : a))
  }
  parts.push(cylg(0.04, 0.05, 1.5, [0, h + roofH + 0.55, 0], CREAM, 8))
  parts.push(sph(0.1, [0, h + roofH + 1.35, 0], '#ffc83d'))
  const flag = tri(0.95, 0.42)
  xf(flag, [0.02, h + roofH + 0.7, 0])
  parts.push(paint(flag, ORANGE))
  const base = cylg(r + 0.05, r + 0.05, 0.18, [0, 0.09, 0], '#6b4a2a', 16)
  const door = box(1.0, 1.7, 0.06, [0, 0.9, r + 0.01], '#3b2230', 0.03)
  const doorTrim = box(1.2, 0.14, 0.1, [0, 1.8, r + 0.02], '#ffc83d', 0.03)
  return { cloth: merge(parts), solid: merge([base, door, doorTrim]) }
}

function RoundTent({ spec }: { spec: RoundTentSpec }) {
  const m = useMats()
  const g = cached(`scams:rtent:${spec.x},${spec.z}`, () => buildRoundTent(spec))
  return (
    <group position={[spec.x, 0, spec.z]} rotation={[0, spec.rotY, 0]}>
      <mesh geometry={g.cloth} material={clothMat()} castShadow receiveShadow />
      <mesh geometry={g.solid} material={m.painted} castShadow receiveShadow />
    </group>
  )
}

export function RoundTents() {
  return (
    <>
      {ROUND_TENTS.map((t) => (
        <RoundTent key={`${t.x},${t.z}`} spec={t} />
      ))}
    </>
  )
}

// ---------------------------------------------------------------- decor booths (popcorn / candy / balloons / ring toss)

const BAL = ['#ff3b3b', '#ffd23a', '#2aa8ff', '#ff6fb5', '#3ddc4a', '#ff8a1f']

function buildBooth(s: BoothSpec) {
  const { w, d, a, b, kind } = s
  const rand = rng(Math.round(s.x * 7 + s.z * 13 + 40))
  const wood: THREE.BufferGeometry[] = []
  const wd = (g: THREE.BufferGeometry) => {
    boxUV(g, UVS.wood, rand() * 3, rand() * 3)
    wood.push(paint(g, '#ffffff', 0.08, rand))
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) wd(xf(rbox(0.14, 2.7, 0.14, 0.03, 1), [sx * (w / 2 - 0.1), 1.35, sz * (d / 2 - 0.1)]))
    wd(xf(rbox(0.1, 2.4, d - 0.2, 0.02, 1), [sx * (w / 2 - 0.1), 1.3, 0]))
  }
  wd(xf(rbox(w - 0.2, 2.4, 0.1, 0.02, 1), [0, 1.3, -d / 2 + 0.1]))
  const goods: THREE.BufferGeometry[] = [
    box(w - 0.4, 1.0, 0.7, [0, 0.5, d / 2 - 0.35], a, 0.04),
    box(w - 0.2, 0.08, 0.92, [0, 1.04, d / 2 - 0.36], b, 0.03),
  ]
  const cloth: THREE.BufferGeometry[] = []
  const bulbs: THREE.BufferGeometry[] = []
  const yBack = 2.95
  const yFront = 2.45
  const zBack = -d / 2 - 0.2
  const zFront = d / 2 + 0.55
  const len = Math.hypot(zFront - zBack, yFront - yBack)
  const slope = Math.atan2(yBack - yFront, zFront - zBack)
  const n = Math.round(w / 0.6)
  const sw = w / n
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + sw * (i + 0.5)
    const col = i % 2 ? b : a
    const g = new THREE.BoxGeometry(sw, 0.05, len)
    xf(g, [x, (yBack + yFront) / 2, (zBack + zFront) / 2], [slope, 0, 0])
    cloth.push(paint(g, col))
    const v = new THREE.ConeGeometry(sw * 0.7, 0.36, 4, 1)
    xf(v, [x, yFront - 0.2, zFront], [Math.PI, Math.PI / 4, 0])
    cloth.push(paint(v, col))
    bulbs.push(xf(new THREE.SphereGeometry(0.06, 8, 6), [x, yFront - 0.44, zFront + 0.03]))
  }
  const topY = yBack + 0.1
  if (kind === 'popcorn') {
    const bucket = new THREE.CylinderGeometry(0.62, 0.46, 0.95, 12, 1, true)
    xf(bucket, [0, topY + 0.5, -0.1])
    cloth.push(stripe(bucket, 6, '#e8344f', CREAM))
    for (let i = 0; i < 16; i++) {
      const aa = rand() * Math.PI * 2
      const rr = Math.sqrt(rand()) * 0.55
      goods.push(sph(0.17 + rand() * 0.07, [Math.sin(aa) * rr, topY + 1.05 + (0.55 - rr) * 0.5, -0.1 + Math.cos(aa) * rr], ['#fff1b8', '#ffe69a', '#fffbe8'][i % 3]))
    }
    for (let i = 0; i < 3; i++) {
      const bk = new THREE.CylinderGeometry(0.2, 0.14, 0.34, 10, 1, true)
      xf(bk, [-w * 0.28 + i * 0.8, 1.26, d / 2 - 0.3])
      cloth.push(stripe(bk, 4, '#e8344f', CREAM))
      for (let k = 0; k < 4; k++) goods.push(sph(0.09, [-w * 0.28 + i * 0.8 + (k % 2) * 0.1 - 0.05, 1.46, d / 2 - 0.3 + (k > 1 ? 0.07 : -0.07)], '#fff1b8'))
    }
  } else if (kind === 'candy') {
    const disc = new THREE.CylinderGeometry(0.62, 0.62, 0.1, 16)
    xf(disc, [0, topY + 0.95, -0.1], [Math.PI / 2, 0, 0])
    cloth.push(stripe(disc, 8, '#ff6fb5', '#ffffff', 'xy'))
    goods.push(cylg(0.04, 0.04, 0.95, [0, topY + 0.2, -0.1], CREAM, 8))
    for (let i = 0; i < 3; i++) {
      const x = -w * 0.28 + i * 0.85
      goods.push(cylg(0.2, 0.2, 0.44, [x, 1.3, d / 2 - 0.3], ['#9fe0ff', '#ffd1e8', '#d8ffb5'][i], 12))
      goods.push(sph(0.2, [x, 1.54, d / 2 - 0.3], ['#2aa8ff', '#ff6fb5', '#3ddc4a'][i], [1, 0.55, 1]))
    }
    for (let i = 0; i < 2; i++) {
      goods.push(xf(new THREE.ConeGeometry(0.08, 0.34, 8), [w * 0.2 + i * 0.4, 1.25, d / 2 - 0.3], [Math.PI, 0, 0]))
      goods.push(sph(0.2, [w * 0.2 + i * 0.4, 1.56, d / 2 - 0.3], i ? '#ffd1e8' : '#d8b8ff'))
    }
    paint(goods[goods.length - 2], CREAM)
    paint(goods[goods.length - 4], CREAM)
  } else if (kind === 'balloons') {
    for (let i = 0; i < 6; i++) {
      const aa = (i / 6) * Math.PI * 2
      goods.push(cylg(0.012, 0.012, 0.9, [Math.sin(aa) * 0.5, topY + 0.45, -0.1 + Math.cos(aa) * 0.5], '#d8d8d8', 4))
      goods.push(sph(0.34, [Math.sin(aa) * 0.5, topY + 1.15 + (i % 2) * 0.25, -0.1 + Math.cos(aa) * 0.5], BAL[i], [0.9, 1.12, 0.9]))
    }
    for (let i = 0; i < 5; i++) goods.push(sph(0.22, [-w * 0.34 + i * 0.5, 1.32, d / 2 - 0.3], BAL[(i + 2) % 6], [0.9, 1.1, 0.9]))
  } else {
    const target = new THREE.CylinderGeometry(0.75, 0.75, 0.1, 20)
    xf(target, [0, topY + 0.95, 0.1], [Math.PI / 2, 0, 0])
    cloth.push(stripe(target, 4, '#e8344f', '#ffffff', 'xy'))
    goods.push(xf(paint(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 18), '#2aa8ff'), [0, topY + 0.95, 0.11], [Math.PI / 2, 0, 0]))
    goods.push(xf(paint(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 14), '#ffd23a'), [0, topY + 0.95, 0.14], [Math.PI / 2, 0, 0]))
    goods.push(cylg(0.04, 0.04, 0.5, [0, topY + 0.35, 0.1], CREAM, 8))
    for (let i = 0; i < 5; i++) {
      const x = -w * 0.32 + i * 0.6
      goods.push(cylg(0.07, 0.1, 0.36, [x, 1.26, d / 2 - 0.3], ['#3ddc4a', '#2aa8ff', '#ff6fb5'][i % 3], 10))
      goods.push(xf(new THREE.TorusGeometry(0.13, 0.025, 6, 14), [x, 1.5, d / 2 - 0.3], [Math.PI / 2, 0, 0]))
      paint(goods[goods.length - 1], ['#ff3b3b', '#ffd23a'][i % 2])
    }
  }
  return { wood: merge(wood), cloth: merge(cloth), goods: merge(goods), bulbs: merge(bulbs) }
}

function Booth({ spec }: { spec: BoothSpec }) {
  const m = useMats()
  const g = cached(`scams:booth:${spec.kind},${spec.x},${spec.z}`, () => buildBooth(spec))
  return (
    <group position={[spec.x, 0, spec.z]} rotation={[0, spec.rotY, 0]}>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.cloth} material={clothMat()} castShadow receiveShadow />
      <mesh geometry={g.goods} material={m.painted} castShadow receiveShadow />
      <mesh geometry={g.bulbs} material={bulbMat()} />
    </group>
  )
}

export function Booths() {
  return (
    <>
      {BOOTHS.map((b) => (
        <Booth key={`${b.x},${b.z}`} spec={b} />
      ))}
    </>
  )
}

// ---------------------------------------------------------------- string lights, bunting, poles

const BULB_COLORS = ['#ffd23a', '#ff8a1f', '#ff4a6a', '#fff2c8', '#7fe0ff'].map((c) => new THREE.Color(c))
const FLAG_COLORS = ['#ff8a1f', '#e8344f', '#ffd23a', '#fff6e6', '#2aa8ff', '#3ddc4a'].map((c) => new THREE.Color(c))

function strandPoint(a: V3, b: V3, sag: number, t: number): V3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
}

const STRAND_DATA = STRANDS.map(([ia, ib, sag, kind]) => {
  const pa = POLES[ia]
  const pb = POLES[ib]
  const a: V3 = [pa[0], pa[2] - 0.15, pa[1]]
  const b: V3 = [pb[0], pb[2] - 0.15, pb[1]]
  return { a, b, sag, kind, len: Math.hypot(b[0] - a[0], b[2] - a[2]) }
})

function buildPoles() {
  const parts: THREE.BufferGeometry[] = []
  for (const [x, z, h] of POLES) {
    const bands = Math.round(h / 0.45)
    const bh = h / bands
    for (let i = 0; i < bands; i++) parts.push(cylg(0.075, 0.085, bh, [x, bh * (i + 0.5), z], i % 2 ? '#e8344f' : CREAM, 10))
    parts.push(cylg(0.3, 0.34, 0.16, [x, 0.08, z], '#8a6a4a', 12))
    parts.push(sph(0.14, [x, h + 0.06, z], '#ffc83d'))
  }
  return merge(parts)
}

function buildWires() {
  const parts: THREE.BufferGeometry[] = []
  for (const s of STRAND_DATA) {
    const pts = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(...strandPoint(s.a, s.b, s.sag, i / 12)))
    parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.017, 4), '#2a2a33'))
  }
  return merge(parts)
}

const BULBS = STRAND_DATA.filter((s) => s.kind === 'lights').flatMap((s, si) => {
  const n = Math.max(3, Math.floor(s.len / 0.75))
  return Array.from({ length: n }, (_, i) => {
    const p = strandPoint(s.a, s.b, s.sag, (i + 0.5) / n)
    return { x: p[0], y: p[1] - 0.1, z: p[2], ph: si * 1.7 + i * 0.9, ci: (si + i) % BULB_COLORS.length }
  })
})

const FLAGS: Placement[] = STRAND_DATA.filter((s) => s.kind === 'flags').flatMap((s) => {
  const n = Math.max(3, Math.floor(s.len / 0.7))
  const rotY = Math.atan2(-(s.b[2] - s.a[2]), s.b[0] - s.a[0])
  return Array.from({ length: n }, (_, i) => {
    const p = strandPoint(s.a, s.b, s.sag, (i + 0.5) / n)
    return { x: p[0], y: p[1] - 0.02, z: p[2], rotY }
  })
})

function flagGeo() {
  const s = new THREE.Shape()
  s.moveTo(-0.19, 0)
  s.lineTo(0.19, 0)
  s.lineTo(0, -0.46)
  s.closePath()
  return new THREE.ShapeGeometry(s)
}

function Bulbs() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = cached('scams:bulbGeo', () => new THREE.SphereGeometry(0.09, 8, 6))
  const frame = useRef(0)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < BULBS.length; i++) {
      const b = BULBS[i]
      m.setMatrixAt(i, M4.makeTranslation(b.x, b.y, b.z))
      m.setColorAt(i, BULB_COLORS[b.ci])
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [])
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m || (frame.current++ & 1)) return
    const t = clock.elapsedTime
    for (let i = 0; i < BULBS.length; i++) {
      const b = BULBS[i]
      COL.copy(BULB_COLORS[b.ci]).multiplyScalar(0.72 + 0.28 * Math.sin(t * 2.4 + b.ph))
      m.setColorAt(i, COL)
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, bulbMatInst(), BULBS.length]} frustumCulled={false} />
}

export function LightStrings() {
  const m = useMats()
  const poles = cached('scams:poles', buildPoles)
  const wires = cached('scams:wires', buildWires)
  const fg = cached('scams:flagGeo', flagGeo)
  return (
    <>
      <mesh geometry={poles} material={m.painted} castShadow />
      <mesh geometry={wires} material={m.painted} />
      <Bulbs />
      <Instanced geometry={fg} material={flagMat()} items={FLAGS} colors={FLAG_COLORS} castShadow={false} />
    </>
  )
}

// ---------------------------------------------------------------- balloons (instanced, bobbing)

function buildStands() {
  return merge(
    BALLOON_SPOTS.flatMap(([x, z]) => [cylg(0.035, 0.035, 0.95, [x, 0.475, z], CREAM, 6), cylg(0.28, 0.32, 0.14, [x, 0.07, z], '#6b4a2a', 10), sph(0.07, [x, 0.97, z], '#ffc83d')]),
  )
}

const BALLOON_ITEMS = (() => {
  const r = rng(2025)
  return BALLOON_SPOTS.flatMap(([x, z, n]) =>
    Array.from({ length: n }, (_, i) => ({
      x,
      z,
      tilt: 0.12 + r() * 0.3,
      phi: (i / n) * Math.PI * 2 + r() * 0.8,
      len: 1.1 + r() * 1.5,
      ph: r() * 6.28,
      s: 0.85 + r() * 0.3,
      ci: Math.floor(r() * BAL.length),
    })),
  )
})()
const BAL_COLORS = BAL.map((c) => new THREE.Color(c))

function buildBalloonGeo() {
  const g = new THREE.SphereGeometry(0.34, 16, 12)
  xf(g, [0, 0.4, 0], [0, 0, 0], [0.9, 1.15, 0.9])
  const knot = new THREE.ConeGeometry(0.05, 0.1, 6)
  xf(knot, [0, 0.0, 0], [Math.PI, 0, 0])
  return merge([g, knot])
}

export function Balloons() {
  const m = useMats()
  const stands = cached('scams:balloonStands', buildStands)
  const balloonGeo = cached('scams:balloonGeo', buildBalloonGeo)
  const stringGeo = cached('scams:balloonString', () => xf(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), [0, 0.5, 0]))
  const bRef = useRef<THREE.InstancedMesh>(null)
  const sRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const bm = bRef.current
    if (!bm) return
    for (let i = 0; i < BALLOON_ITEMS.length; i++) bm.setColorAt(i, BAL_COLORS[BALLOON_ITEMS[i].ci])
    if (bm.instanceColor) bm.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ clock }) => {
    const bm = bRef.current
    const sm = sRef.current
    if (!bm || !sm) return
    const t = clock.elapsedTime
    for (let i = 0; i < BALLOON_ITEMS.length; i++) {
      const b = BALLOON_ITEMS[i]
      const a = b.tilt + Math.sin(t * 0.9 + b.ph) * 0.07
      const phi = b.phi + Math.sin(t * 0.4 + b.ph) * 0.25
      const len = b.len + Math.sin(t * 1.3 + b.ph) * 0.12
      DIR.set(Math.sin(a) * Math.cos(phi), Math.cos(a), Math.sin(a) * Math.sin(phi))
      QUAT.setFromUnitVectors(UP, DIR)
      POS.set(b.x, 0.97, b.z)
      SCL.set(1, len, 1)
      sm.setMatrixAt(i, M4.compose(POS, QUAT, SCL))
      POS.addScaledVector(DIR, len)
      SCL.setScalar(b.s)
      bm.setMatrixAt(i, M4.compose(POS, QUAT, SCL))
    }
    bm.instanceMatrix.needsUpdate = true
    sm.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <mesh geometry={stands} material={m.painted} castShadow />
      <instancedMesh ref={sRef} args={[stringGeo, undefined, BALLOON_ITEMS.length]} frustumCulled={false}>
        <meshStandardMaterial color="#e8e8e8" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={bRef} args={[balloonGeo, undefined, BALLOON_ITEMS.length]} frustumCulled={false} castShadow>
        <meshPhysicalMaterial color="#ffffff" roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.2} vertexColors={false} />
      </instancedMesh>
    </>
  )
}

// ---------------------------------------------------------------- wheel of fortune (plaza centre, decor)

function buildFortune() {
  const disc = new THREE.CylinderGeometry(1.1, 1.1, 0.16, 12)
  xf(disc, [0, 0, 0], [Math.PI / 2, 0, 0])
  const ng = disc.toNonIndexed()
  const pos = ng.attributes.position
  const nor = ng.attributes.normal
  const cols = ['#ff3b3b', '#ffd23a', '#2aa8ff', '#ff8a1f', '#3ddc4a', '#ff6fb5'].map((c) => new THREE.Color(c))
  const gold = new THREE.Color('#ffc83d')
  const out = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
    const cap = Math.abs(nor.getZ(i)) > 0.5
    const k = Math.floor((Math.atan2(cy, cx) / (Math.PI * 2) + 0.5) * 12) % 6
    const c = cap ? cols[k] : gold
    for (let j = 0; j < 3; j++) out.set([c.r, c.g, c.b], (i + j) * 3)
  }
  ng.setAttribute('color', new THREE.BufferAttribute(out, 3))
  const parts: THREE.BufferGeometry[] = [ng]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    parts.push(sph(0.06, [Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0.1], CREAM))
    parts.push(sph(0.06, [Math.cos(a) * 1.12, Math.sin(a) * 1.12, -0.1], CREAM))
  }
  parts.push(sph(0.2, [0, 0, 0.14], '#ffc83d'))
  const stand = merge([
    cylg(0.55, 0.65, 0.24, [0, 0.12, 0], '#8a6a4a', 14),
    box(0.22, 1.5, 0.22, [0, 0.95, -0.2], '#e8344f', 0.04),
    box(0.16, 0.55, 0.16, [0, 3.35, 0], '#ffc83d', 0.03),
    xf(paint(tri(0.5, 0.4), '#e8344f'), [-0.2, 3.28, 0.2], [0, 0, -Math.PI / 2]),
  ])
  return { wheel: merge(parts), stand }
}

export function FortuneWheel() {
  const m = useMats()
  const g = cached('scams:fortune', buildFortune)
  const wheel = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (wheel.current) wheel.current.rotation.z -= Math.min(dt, 0.05) * 0.35
  })
  return (
    <group position={[PLAZA.x, 0, PLAZA.z]}>
      <mesh geometry={g.stand} material={m.painted} castShadow />
      <group ref={wheel} position={[0, 2.15, 0]}>
        <mesh geometry={g.wheel} material={m.painted} castShadow />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- Ferris wheel (backdrop)

const GONDOLAS = 12
const WHEEL_R = FERRIS.r

function buildWheelFixed() {
  const parts: THREE.BufferGeometry[] = []
  for (const z of [-1.6, 1.6]) {
    const foot = FERRIS.y
    parts.push(paint(strut([0, 0, z], [-7.2, -foot, z * 1.7], 0.28), '#f4f0e6'))
    parts.push(paint(strut([0, 0, z], [7.2, -foot, z * 1.7], 0.28), '#f4f0e6'))
    parts.push(paint(strut([-4.4, -foot * 0.62, z * 1.35], [4.4, -foot * 0.62, z * 1.35], 0.14), ORANGE))
    parts.push(box(1.6, 0.5, 0.9, [-7.2, -foot + 0.25, z * 1.7], '#8a6a4a'))
    parts.push(box(1.6, 0.5, 0.9, [7.2, -foot + 0.25, z * 1.7], '#8a6a4a'))
  }
  parts.push(paint(xf(new THREE.CylinderGeometry(0.9, 0.9, 4.2, 20), [0, 0, 0], [Math.PI / 2, 0, 0]), ORANGE))
  return merge(parts)
}

function buildWheelRot() {
  const parts: THREE.BufferGeometry[] = []
  for (const z of [-1.0, 1.0]) {
    parts.push(paint(xf(new THREE.TorusGeometry(WHEEL_R, 0.16, 8, 72), [0, 0, z]), '#f6efe0'))
    parts.push(paint(xf(new THREE.TorusGeometry(WHEEL_R * 0.5, 0.1, 8, 48), [0, 0, z]), ORANGE))
    for (let i = 0; i < GONDOLAS * 2; i++) {
      const a = (i / (GONDOLAS * 2)) * Math.PI * 2
      parts.push(paint(strut([0, 0, z], [Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, z], 0.06), i % 2 ? '#f6efe0' : ORANGE))
    }
  }
  for (let i = 0; i < GONDOLAS; i++) {
    const a = (i / GONDOLAS) * Math.PI * 2
    parts.push(paint(strut([Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, -1], [Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 1], 0.1), '#c9bba0'))
  }
  return merge(parts)
}

function buildGondola() {
  return merge([
    box(1.7, 1.15, 1.5, [0, -1.55, 0], '#ffffff', 0.12),
    box(1.9, 0.12, 1.7, [0, -0.93, 0], '#ffffff', 0.04),
    paint(xf(new THREE.ConeGeometry(1.25, 0.6, 4), [0, -0.62, 0], [0, Math.PI / 4, 0], [1, 1, 0.9]), '#ffffff'),
    paint(strut([-0.5, -0.9, 0], [0, 0, 0], 0.035), '#e8e8e8'),
    paint(strut([0.5, -0.9, 0], [0, 0, 0], 0.035), '#e8e8e8'),
    box(1.72, 0.4, 1.52, [0, -1.45, 0], '#4a5a8a', 0.06),
  ])
}

const GOND_COLORS = ['#ff8a1f', '#e8344f', '#ffd23a', '#2aa8ff', '#ff6fb5', '#3ddc4a'].map((c) => new THREE.Color(c))
const RIM_BULBS = 48

export function FerrisWheel() {
  const m = useMats()
  const fixed = cached('scams:ferrisFixed', buildWheelFixed)
  const rot = cached('scams:ferrisRot', buildWheelRot)
  const gond = cached('scams:ferrisGondola', buildGondola)
  const bulbGeo = cached('scams:ferrisBulb', () => new THREE.SphereGeometry(0.17, 8, 6))
  const spin = useRef<THREE.Group>(null)
  const gRef = useRef<THREE.InstancedMesh>(null)
  const rimRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const gm = gRef.current
    if (gm) {
      for (let i = 0; i < GONDOLAS; i++) gm.setColorAt(i, GOND_COLORS[i % GOND_COLORS.length])
      if (gm.instanceColor) gm.instanceColor.needsUpdate = true
    }
    const rm = rimRef.current
    if (rm) {
      for (let i = 0; i < RIM_BULBS; i++) {
        const a = (i / RIM_BULBS) * Math.PI * 2
        rm.setMatrixAt(i, M4.makeTranslation(Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, i % 2 ? 1.12 : -1.12))
        rm.setColorAt(i, BULB_COLORS[i % BULB_COLORS.length])
      }
      rm.instanceMatrix.needsUpdate = true
      if (rm.instanceColor) rm.instanceColor.needsUpdate = true
    }
  }, [])
  const ang = useRef(0)
  useFrame((_, rawDt) => {
    ang.current += Math.min(rawDt, 0.05) * 0.07
    if (spin.current) spin.current.rotation.z = ang.current
    const gm = gRef.current
    if (!gm) return
    for (let i = 0; i < GONDOLAS; i++) {
      const a = ang.current + (i / GONDOLAS) * Math.PI * 2
      OBJ.position.set(Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 0)
      OBJ.updateMatrix()
      gm.setMatrixAt(i, OBJ.matrix)
    }
    gm.instanceMatrix.needsUpdate = true
  })
  return (
    <group position={[FERRIS.x, FERRIS.y, FERRIS.z]}>
      <mesh geometry={fixed} material={m.painted} />
      <group ref={spin}>
        <mesh geometry={rot} material={m.painted} />
        <instancedMesh ref={rimRef} args={[bulbGeo, bulbMatInst(), RIM_BULBS]} frustumCulled={false} />
      </group>
      <instancedMesh ref={gRef} args={[gond, undefined, GONDOLAS]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.6} vertexColors />
      </instancedMesh>
    </group>
  )
}
