import { useMemo } from 'react'
import * as THREE from 'three'
import { boxUV, extrudeXY, merge, paint, rbox, rng, scaleUV, xf, type V3 } from './geo'
import { cached, Instanced, useDisposable, type Placement } from './props'
import { UVS, useMats } from './materials'
import { archShape, shieldShape } from './shapes'
import { HOUSES, type HouseSpec } from '../data/scenery'

// ---------------------------------------------------------------- ground

export function Ground() {
  const m = useMats()
  const geo = useDisposable(() => {
    const g = new THREE.CircleGeometry(420, 72)
    g.rotateX(-Math.PI / 2)
    return boxUV(g, UVS.grass)
  }, [])
  return <mesh geometry={geo} material={m.grass} receiveShadow />
}

// ---------------------------------------------------------------- banners

function clothGeometry(w: number, h: number, baseColor = '#2b6bff') {
  const g = new THREE.PlaneGeometry(w, h, 5, 14)
  const pos = g.attributes.position
  const col = new Float32Array(pos.count * 3)
  const base = new THREE.Color(baseColor)
  const edge = new THREE.Color('#ffd35a')
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    let y = pos.getY(i)
    // swallow-tail bottom
    if (y < -h / 2 + 0.01) y += h * 0.14 * (1 - Math.abs(x) / (w / 2))
    pos.setXYZ(i, x, y, 0.07 * Math.sin(y * 2.3 + x * 3.1) * (0.4 + (h / 2 - y) / h))
    const nearEdge = Math.abs(x) > w / 2 - w * 0.09 || y > h / 2 - 0.1
    c.copy(nearEdge ? edge : base).multiplyScalar(0.8 + 0.25 * Math.sin(y * 2.3 + x * 3.1 + 1))
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

export function Banner({ x = 0, y, z, w = 1.8, h = 4.2, color }: { x?: number; y: number; z: number; w?: number; h?: number; color?: string }) {
  const m = useMats()
  const g = cached(`banner${w}x${h}${color ?? ''}`, () => ({
    cloth: clothGeometry(w, h, color),
    emblem: (() => {
      const e = new THREE.ExtrudeGeometry(shieldShape(), { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 })
      return e
    })(),
    bar: xf(new THREE.CylinderGeometry(0.05, 0.05, w + 0.5, 8), [0, h / 2 + 0.05, 0], [0, 0, Math.PI / 2]),
  }))
  // a custom colour is baked into the vertex colours, so the shared (blue-tinted) cloth material is replaced by a white clone
  const white = useDisposable(() => {
    const c = m.cloth.clone()
    c.color = new THREE.Color('#ffffff')
    return c
  }, [m])
  const cloth = color ? white : m.cloth
  return (
    <group position={[x, y, z]}>
      <mesh geometry={g.cloth} material={cloth} castShadow />
      <mesh geometry={g.emblem} material={m.emblem} position={[0, h * 0.06, 0.06]} scale={w * 0.5} />
      <mesh geometry={g.bar} material={m.iron} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 + 0.25), h / 2 + 0.05, 0]} material={m.brass}>
          <sphereGeometry args={[0.09, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

/** Iron pole with a blue shield banner hanging from a crossbar near the top. */
export function BannerPole({ height = 10.4, w = 1.7, h = 4.2, color }: { height?: number; w?: number; h?: number; color?: string }) {
  const m = useMats()
  const pole = cached(`pole${height}`, () => merge([xf(new THREE.CylinderGeometry(0.07, 0.1, height, 10), [0, height / 2, 0]), xf(new THREE.SphereGeometry(0.16, 12, 10), [0, height + 0.1, 0])]))
  return (
    <>
      <mesh geometry={pole} material={m.iron} castShadow />
      <Banner x={0} y={height - 0.5 - h / 2} z={0.15} w={w} h={h} color={color} />
    </>
  )
}

// ---------------------------------------------------------------- castle backdrop

interface TowerSpec {
  x: number
  z: number
  r: number
  h: number
  roof: 'blue' | 'purple'
}
const TOWERS: TowerSpec[] = [
  { x: -36, z: 2, r: 3.6, h: 22, roof: 'blue' },
  { x: -22, z: 8, r: 3, h: 28, roof: 'blue' },
  { x: -9, z: 3, r: 3.2, h: 24, roof: 'purple' },
  { x: 0, z: -6, r: 5, h: 34, roof: 'blue' },
  { x: 10, z: 4, r: 3.2, h: 26, roof: 'blue' },
  { x: 24, z: 8, r: 3, h: 29, roof: 'purple' },
  { x: 37, z: 2, r: 3.8, h: 21, roof: 'blue' },
]
const CASTLE_UV = 5.5

function crenels(parts: THREE.BufferGeometry[], rand: () => number, n: number, spacing: number, x0: number, y: number, z: number) {
  for (let i = 0; i < n; i++) {
    const g = rbox(1.2, 1.5, 1.0, 0.1, 1)
    boxUV(g, CASTLE_UV, rand() * 3, rand() * 3)
    paint(g, '#ffffff', 0.06, rand)
    xf(g, [x0 + i * spacing, y, z])
    parts.push(g)
  }
}

function buildCastle() {
  const rand = rng(88)
  const stone: THREE.BufferGeometry[] = []
  const dark: THREE.BufferGeometry[] = []
  const lit: THREE.BufferGeometry[] = []
  const wood: THREE.BufferGeometry[] = []

  const block = (w: number, h: number, d: number, p: V3, col: THREE.ColorRepresentation, r = 0.25) => {
    const g = rbox(w, h, d, r, 2)
    xf(g, p)
    boxUV(g, CASTLE_UV, rand() * 4, rand() * 4)
    paint(g, col)
    stone.push(g)
  }
  // curtain wall + stepped keep + gatehouse
  block(84, 16, 9, [0, 8, 0], '#e8dfd4')
  block(20, 14, 10, [0, 23, -2], '#dcd1d8')
  block(11, 6, 8, [0, 33, -2], '#e8dfd4')
  block(12, 22, 8, [0, 11, 4.2], '#efe6da')
  crenels(stone, rand, 42, 2, -41, 16.9, 4.1)
  crenels(stone, rand, 10, 2, -9, 30.8, 2.6)
  crenels(stone, rand, 6, 2, -5, 36.6, 1.4)
  crenels(stone, rand, 6, 2, -5, 22.8, 7.7)

  // gate arch + door (dark)
  const gate = extrudeXY(archShape(5, 5.5), 0.5, 0.05, 4)
  xf(gate, [0, 0, 8.3])
  dark.push(paint(gate, '#2a2236'))

  // windows on wall + keep
  const win = (x: number, y: number, z: number, w = 1.1, h = 2.2, litNow = false) => {
    const g = extrudeXY(archShape(w, h - w / 2), 0.35, 0.03, 2)
    xf(g, [x, y - h / 2, z])
    ;(litNow ? lit : dark).push(paint(g, litNow ? '#ffffff' : '#222a44'))
    const sill = rbox(w + 0.5, 0.3, 0.55, 0.06)
    boxUV(sill, CASTLE_UV, rand() * 3, 0)
    paint(sill, '#fff6ea')
    xf(sill, [x, y - h / 2 - 0.1, z + 0.08])
    stone.push(sill)
  }
  for (let i = -6; i <= 6; i++) {
    if (Math.abs(i) < 2) continue
    win(i * 6, 10.5, 4.6)
    win(i * 6, 4.6, 4.6, 0.6, 1.6)
  }
  for (const x of [-6, -2, 2, 6]) win(x, 21, 3.2, 1.2, 2.6, x % 4 === 2)
  for (const x of [-4, 0, 4]) win(x, 31.5, 2.2, 1.0, 2.2)
  for (const x of [-3.5, 3.5]) win(x, 14, 8.3, 1.3, 3)

  const roofBlue: THREE.BufferGeometry[] = []
  const roofPurple: THREE.BufferGeometry[] = []
  const flags: THREE.BufferGeometry[] = []
  TOWERS.forEach((t, i) => {
    const wallUV = (2 * Math.PI * t.r) / CASTLE_UV
    const body = scaleUV(new THREE.CylinderGeometry(t.r, t.r * 1.1, t.h, 24, 1), wallUV, t.h / CASTLE_UV)
    xf(body, [t.x, t.h / 2, t.z])
    stone.push(paint(body, i % 2 ? '#dcd2d8' : '#ece3d6'))
    // corbel + parapet ring
    const ring = scaleUV(new THREE.CylinderGeometry(t.r * 1.22, t.r * 1.1, 0.9, 24, 1), wallUV, 0.2)
    xf(ring, [t.x, t.h + 0.05, t.z])
    stone.push(paint(ring, '#f4ede2'))
    // roof cone
    const rh = t.r * 3
    const slant = Math.hypot(rh, t.r * 1.45)
    const cone = scaleUV(new THREE.ConeGeometry(t.r * 1.45, rh, 24, 1, true), (2 * Math.PI * t.r * 1.45) / 3.5, slant / 3.5)
    xf(cone, [t.x, t.h + 0.5 + rh / 2, t.z])
    ;(t.roof === 'purple' ? roofPurple : roofBlue).push(paint(cone, '#ffffff'))
    // spire + ball
    const spire = new THREE.CylinderGeometry(0.06, 0.06, 3, 6)
    xf(spire, [t.x, t.h + 0.5 + rh + 1.2, t.z])
    wood.push(paint(spire, '#3a3f55'))
    // windows (front-facing arcs)
    for (const f of [0.52, 0.78]) {
      for (const ang of [-0.5, 0.5]) {
        const g = extrudeXY(archShape(0.8, 1.2), 0.3, 0.02, 2)
        xf(g, [t.x + Math.sin(ang) * t.r * 0.99, t.h * f - 1, t.z + Math.cos(ang) * t.r * 0.99], [0, ang, 0])
        dark.push(paint(g, '#222a44'))
      }
      const g = extrudeXY(archShape(0.9, 1.4), 0.3, 0.02, 2)
      xf(g, [t.x, t.h * f - 1.1, t.z + t.r * 1.0])
      lit.push(paint(g, '#ffffff'))
    }
    // pennant flag on the spire
    const flag = new THREE.PlaneGeometry(2.4, 1.2, 4, 2)
    xf(flag, [t.x + 1.3, t.h + 0.5 + rh + 2.3, t.z], [0, 0, 0])
    flags.push(paint(flag, '#ffffff'))
  })
  return {
    stone: merge(stone),
    roofBlue: merge(roofBlue),
    roofPurple: roofPurple.length ? merge(roofPurple) : null,
    dark: merge(dark),
    lit: merge(lit),
    wood: merge(wood),
    flags: merge(flags),
  }
}

export function Castle({ position = [0, 0, -78], scale = 1 }: { position?: [number, number, number]; scale?: number } = {}) {
  const m = useMats()
  const g = cached('castle', buildCastle)
  const purple = useDisposable(() => {
    const c = m.roofBlue.clone()
    c.color = new THREE.Color('#9a6cff').multiplyScalar(3.2)
    return c
  }, [m])
  return (
    <group position={position} scale={scale}>
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.roofBlue} material={m.roofBlue} castShadow />
      {g.roofPurple && (
        <mesh geometry={g.roofPurple} castShadow>
          <primitive object={purple} attach="material" />
        </mesh>
      )}
      <mesh geometry={g.dark} material={m.windowDark} />
      <mesh geometry={g.lit} material={m.windowLit} />
      <mesh geometry={g.wood} material={m.iron} />
      <mesh geometry={g.flags} material={m.cloth} />
      {[-30, -15, 15, 30].map((x) => (
        <Banner key={x} x={x} y={11.5} z={4.8} w={2.4} h={6} />
      ))}
      {[-5, 5].map((x) => (
        <Banner key={x} x={x} y={25} z={3.3} w={2.2} h={7} />
      ))}
    </group>
  )
}

// ---------------------------------------------------------------- houses (placeholders until real models arrive)

interface HouseSpecDef {
  w: number
  d: number
  h: number
  rh: number
  plaster: string
  floors: number
}
const HOUSE_DEFS: HouseSpecDef[] = [
  { w: 6.4, d: 5.4, h: 3.3, rh: 2.4, plaster: '#f7e6c4', floors: 1 },
  { w: 7.2, d: 5.6, h: 5.6, rh: 2.6, plaster: '#f3cdb8', floors: 2 },
  { w: 5.6, d: 5.0, h: 3.8, rh: 2.2, plaster: '#efd9a0', floors: 1 },
]

function buildHouse(v: number) {
  const def = HOUSE_DEFS[v]
  const rand = rng(40 + v)
  const { w, d, h, rh, floors } = def
  const plaster: THREE.BufferGeometry[] = []
  const wood: THREE.BufferGeometry[] = []
  const roof: THREE.BufferGeometry[] = []
  const glass: THREE.BufferGeometry[] = []
  const stone: THREE.BufferGeometry[] = []

  // body + stone footing
  plaster.push(paint(xf(rbox(w, h, d, 0.1, 2), [0, h / 2, 0]), def.plaster))
  stone.push(paint(boxUV(xf(rbox(w + 0.25, 0.55, d + 0.25, 0.07, 2), [0, 0.27, 0]), 3.4, 0, 0), '#e6dccf'))
  // timber frame
  const beam = (bw: number, bh: number, bd: number, p: V3, r: V3 = [0, 0, 0]) => {
    const g = rbox(bw, bh, bd, 0.03, 1)
    boxUV(g, UVS.wood, rand() * 3, rand() * 3)
    xf(g, p, r)
    wood.push(paint(g, '#ffffff', 0.1, rand))
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(0.24, h + 0.1, 0.24, [(sx * (w + 0.0)) / 2, h / 2, (sz * (d + 0.0)) / 2])
  for (let f = 1; f <= floors; f++) {
    const y = (h / floors) * f
    beam(w + 0.3, 0.22, 0.3, [0, y, d / 2])
    beam(w + 0.3, 0.22, 0.3, [0, y, -d / 2])
    beam(0.3, 0.22, d + 0.3, [w / 2, y, 0])
    beam(0.3, 0.22, d + 0.3, [-w / 2, y, 0])
  }
  // diagonal braces on the front
  const brace = Math.atan2(h / floors - 0.6, w / 2 - 0.9)
  for (const sx of [-1, 1]) beam(0.16, Math.hypot(h / floors - 0.6, w / 2 - 0.9), 0.12, [sx * (w / 4 + 0.35), h - (h / floors) / 2, d / 2 + 0.02], [0, 0, -sx * (Math.PI / 2 - brace)])
  // door
  beam(1.3, 2.4, 0.2, [0, 1.2, d / 2 + 0.02])
  const door = rbox(1.0, 2.1, 0.14, 0.05)
  xf(door, [0, 1.05, d / 2 + 0.12])
  glass.push(paint(door, '#5a3a22'))
  stone.push(paint(boxUV(xf(rbox(1.9, 0.18, 0.9, 0.05), [0, 0.1, d / 2 + 0.55]), 3.4, 1, 1), '#efe6d8'))
  // windows
  const window = (x: number, y: number, z: number, ry = 0) => {
    const frame = rbox(1.15, 1.25, 0.14, 0.03, 1)
    boxUV(frame, UVS.wood, rand() * 3, rand() * 3)
    xf(frame, [0, 0, 0.02])
    const gl = rbox(0.85, 0.95, 0.1, 0.02, 1)
    xf(gl, [0, 0, 0.09])
    const sill = rbox(1.4, 0.12, 0.35, 0.03, 1)
    boxUV(sill, UVS.wood, 1, 1)
    xf(sill, [0, -0.7, 0.12])
    const mull = rbox(0.06, 0.95, 0.06, 0.01, 1)
    xf(mull, [0, 0, 0.16])
    const mull2 = rbox(0.85, 0.06, 0.06, 0.01, 1)
    xf(mull2, [0, 0, 0.16])
    for (const g of [frame, sill, mull, mull2]) wood.push(paint(xf(g, [x, y, z], [0, ry, 0]), '#ffffff'))
    glass.push(paint(xf(gl, [x, y, z], [0, ry, 0]), '#ffffff'))
  }
  for (let f = 0; f < floors; f++) {
    const y = (h / floors) * f + (f === 0 ? 1.8 : 1.5)
    window(-w / 2 + 1.1, y, d / 2 + 0.02)
    window(w / 2 - 1.1, y, d / 2 + 0.02)
    if (f > 0) window(0, y, d / 2 + 0.02)
  }
  // roof: two slabs + gable infill + ridge
  const half = w / 2 + 0.35
  const theta = Math.atan2(rh, half)
  const slabLen = Math.hypot(half, rh) + 0.1
  for (const sd of [-1, 1]) {
    const slab = rbox(slabLen, 0.2, d + 0.9, 0.05, 1)
    scaleUVBox(slab, slabLen, d + 0.9)
    xf(slab, [(sd * half) / 2, h + rh / 2 + 0.05, 0], [0, 0, -sd * theta])
    roof.push(paint(slab, '#ffffff', 0.08, rand))
  }
  const ridge = rbox(0.3, 0.26, d + 1.0, 0.07, 1)
  boxUV(ridge, UVS.wood, 0, 0)
  xf(ridge, [0, h + rh + 0.14, 0])
  wood.push(paint(ridge, '#ffffff'))
  const gableShape = new THREE.Shape()
  gableShape.moveTo(-w / 2, 0)
  gableShape.lineTo(w / 2, 0)
  gableShape.lineTo(0, rh)
  gableShape.closePath()
  for (const sz of [-1, 1]) {
    const gg = new THREE.ExtrudeGeometry(gableShape, { depth: 0.3, bevelEnabled: false })
    xf(gg, [0, h, sz * (d / 2) - (sz > 0 ? 0.15 : 0.15)])
    plaster.push(paint(gg, def.plaster))
    beam(0.16, Math.hypot(w / 2, rh) * 0.98, 0.14, [-w / 4, h + rh / 2, sz * (d / 2 + 0.16)], [0, 0, Math.atan2(rh, w / 2) - Math.PI / 2])
    beam(0.16, Math.hypot(w / 2, rh) * 0.98, 0.14, [w / 4, h + rh / 2, sz * (d / 2 + 0.16)], [0, 0, -(Math.atan2(rh, w / 2) - Math.PI / 2)])
  }
  // round attic window
  const attic = new THREE.CylinderGeometry(0.4, 0.4, 0.12, 20)
  xf(attic, [0, h + rh * 0.4, d / 2 + 0.2], [Math.PI / 2, 0, 0])
  glass.push(paint(attic, '#ffffff'))
  const atticRing = new THREE.TorusGeometry(0.42, 0.07, 8, 20)
  boxUV(atticRing, UVS.wood)
  xf(atticRing, [0, h + rh * 0.4, d / 2 + 0.22])
  wood.push(paint(atticRing, '#ffffff'))
  // chimney
  const ch = rbox(0.8, 2.2, 0.8, 0.08, 1)
  boxUV(ch, 3.4, 2, 2)
  xf(ch, [w / 4, h + rh * 0.8, -d / 5])
  stone.push(paint(ch, '#e0d0c0'))
  const chCap = rbox(1.0, 0.18, 1.0, 0.05, 1)
  boxUV(chCap, 3.4, 1, 3)
  xf(chCap, [w / 4, h + rh * 0.8 + 1.15, -d / 5])
  stone.push(paint(chCap, '#f4eadc'))
  return {
    plaster: merge(plaster),
    wood: merge(wood),
    roof: merge(roof),
    glass: merge(glass),
    stone: merge(stone),
  }
}

/** UV the slab in its own plane (slate texture ~2 m per tile). */
function scaleUVBox(g: THREE.BufferGeometry, _len: number, _wid: number) {
  return boxUV(g, UVS.roof, 0, 0)
}

export function Houses({ specs = HOUSES }: { specs?: HouseSpec[] } = {}) {
  const m = useMats()
  const sets = cached('houses', () => [0, 1, 2].map(buildHouse))
  const groups = useMemo(() => {
    const g: Placement[][] = [[], [], []]
    specs.forEach((h) => g[h.variant].push({ x: h.x, z: h.z, rotY: h.rotY, s: h.scale }))
    return g
  }, [specs])
  const roofMat = [m.roofBlue, m.roofClay, m.roofBlue]
  return (
    <>
      {groups.map((items, v) => (
        <group key={v}>
          <Instanced geometry={sets[v].plaster} material={m.plaster} items={items} castShadow={false} />
          <Instanced geometry={sets[v].wood} material={m.woodDark} items={items} castShadow={false} />
          <Instanced geometry={sets[v].roof} material={roofMat[v]} items={items} castShadow={false} />
          <Instanced geometry={sets[v].glass} material={m.windowDark} items={items} castShadow={false} />
          <Instanced geometry={sets[v].stone} material={m.stone} items={items} castShadow={false} />
        </group>
      ))}
    </>
  )
}
