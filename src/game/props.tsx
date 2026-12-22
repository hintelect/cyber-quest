import { useLayoutEffect, useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { boxUV, merge, paint, paintFn, rbox, rng, xf, type V3 } from './geo'
import { UVS, useMats } from './materials'
import { BACK_TREES, BUSHES, TREES } from '../data/layout'
import { FLOWER_SPOTS, GRASS_TUFTS, HOUSE_BUSHES, OUTER_TREES, type Tuft } from '../data/scenery'

/**
 * Ownership rule: anything returned by `cached()` is shared for the page session and never disposed.
 * A per-mount geometry/material/texture built outside JSX goes through `useDisposable`.
 * Objects created in JSX are disposed by R3F.
 */

const cache = new Map<string, unknown>()
export function cached<T>(key: string, build: () => T): T {
  if (!cache.has(key)) cache.set(key, build())
  return cache.get(key) as T
}

export interface Placement {
  x: number
  y?: number
  z: number
  rotY?: number
  s?: number
}

/** Static InstancedMesh from a list of placements. */
export function Instanced({
  geometry,
  material,
  items,
  castShadow = true,
  receiveShadow = true,
  colors,
}: {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  items: Placement[]
  castShadow?: boolean
  receiveShadow?: boolean
  colors?: THREE.Color[]
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const mat = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3()
    items.forEach((it, i) => {
      q.setFromEuler(e.set(0, it.rotY ?? 0, 0))
      s.setScalar(it.s ?? 1)
      mat.compose(p.set(it.x, it.y ?? 0, it.z), q, s)
      m.setMatrixAt(i, mat)
      if (colors) m.setColorAt(i, colors[i % colors.length])
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items, colors])
  if (items.length === 0) return null
  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      frustumCulled={false}
    />
  )
}

/** Per-mount disposable resource: built with the deps, disposed on unmount or when the deps change. */
export function useDisposable<T extends { dispose(): void }>(factory: () => T, deps: React.DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(factory, deps)
  useEffect(() => () => value.dispose(), [value])
  return value
}

// ---------------------------------------------------------------- lamp

function buildLamp() {
  // stone plinth
  const stone = merge([
    paint(boxUV(xf(rbox(0.62, 0.34, 0.62, 0.05), [0, 0.17, 0]), UVS.wall, 0.3, 0.1), '#ffffff'),
    paint(boxUV(xf(rbox(0.46, 0.2, 0.46, 0.04), [0, 0.44, 0]), UVS.wall, 0.6, 0.2), '#f4efe8'),
  ])
  // iron: lathe foot + pole + collars + scrolls + lantern frame
  const foot = new THREE.LatheGeometry(
    [new THREE.Vector2(0.22, 0), new THREE.Vector2(0.21, 0.08), new THREE.Vector2(0.12, 0.2), new THREE.Vector2(0.085, 0.38), new THREE.Vector2(0.07, 0.5)],
    18,
  )
  xf(foot, [0, 0.54, 0])
  const ironParts: THREE.BufferGeometry[] = [foot]
  ironParts.push(xf(new THREE.CylinderGeometry(0.055, 0.07, 2.7, 12), [0, 1.9, 0]))
  for (const y of [1.0, 1.95, 3.15]) ironParts.push(xf(new THREE.TorusGeometry(0.075, 0.025, 8, 16), [0, y, 0], [Math.PI / 2, 0, 0]))
  // scrolls under the lantern
  for (const sd of [-1, 1]) {
    ironParts.push(xf(new THREE.TorusGeometry(0.2, 0.02, 8, 20, Math.PI * 1.1), [sd * 0.2, 2.95, 0], [0, 0, sd > 0 ? Math.PI * 0.45 : -Math.PI * 0.55]))
  }
  // lantern frame
  ironParts.push(xf(new THREE.CylinderGeometry(0.21, 0.15, 0.09, 6), [0, 3.28, 0]))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    ironParts.push(xf(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), [Math.cos(a) * 0.19, 3.6, Math.sin(a) * 0.19]))
  }
  ironParts.push(xf(new THREE.ConeGeometry(0.3, 0.26, 6), [0, 3.97, 0]))
  ironParts.push(xf(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 6), [0, 3.86, 0]))
  ironParts.push(xf(new THREE.TorusGeometry(0.05, 0.018, 8, 12), [0, 4.18, 0], [Math.PI / 2, 0, 0]))
  const iron = merge(ironParts)
  const brass = merge([xf(new THREE.SphereGeometry(0.06, 12, 10), [0, 4.12, 0]), xf(new THREE.SphereGeometry(0.05, 10, 8), [0, 0.96, 0])])
  const glass = merge([xf(new THREE.CylinderGeometry(0.17, 0.14, 0.5, 6), [0, 3.58, 0]), xf(new THREE.SphereGeometry(0.09, 10, 8), [0, 3.56, 0])])
  return { stone, iron, brass, glass }
}

export function Lamp({ position }: { position: V3 }) {
  const m = useMats()
  const g = cached('lamp', buildLamp)
  return (
    <group position={position}>
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.iron} material={m.iron} castShadow />
      <mesh geometry={g.brass} material={m.brass} />
      <mesh geometry={g.glass} material={m.glow} />
    </group>
  )
}

// ---------------------------------------------------------------- foliage

const GREENS = ['#38a535', '#4cbb3c', '#62cd47', '#2f9a3a', '#78d94f']

/** Lumpy sphere with radial (smooth) normals and shaded vertex colours. */
function clump(r: number, p: V3, seed: number, color: THREE.ColorRepresentation, treeBase = 0, shade = 1) {
  const g = new THREE.IcosahedronGeometry(r, 3)
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const d = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    d.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize()
    const lump =
      1 +
      0.11 * Math.sin(d.x * 4.3 + seed) * Math.sin(d.y * 3.7 + seed * 1.7) +
      0.07 * Math.sin(d.z * 7.1 + d.x * 5.0 + seed * 2.3)
    pos.setXYZ(i, d.x * r * lump, d.y * r * lump * 0.92, d.z * r * lump)
    nor.setXYZ(i, d.x, d.y * 0.9 + 0.1, d.z)
  }
  xf(g, p)
  const base = new THREE.Color(color)
  paintFn(g, (x, y, z, nx, ny, nz, out) => {
    const top = 0.62 + 0.5 * (ny * 0.5 + 0.5) // lit top, shaded underside
    const inner = THREE.MathUtils.clamp((y - treeBase) / 2.2, 0.4, 1) // darker lower canopy
    const n = 0.94 + 0.12 * Math.sin(x * 9 + z * 7 + y * 5 + seed)
    out.copy(base).multiplyScalar(top * (0.7 + 0.3 * inner) * n * shade)
    void nx
    void nz
  })
  return g
}

function trunkGeo(h: number, r0: number, r1: number, lean = 0) {
  const parts: THREE.BufferGeometry[] = []
  const t = new THREE.CylinderGeometry(r1, r0, h, 12, 4)
  xf(t, [lean * 0.5, h / 2, 0], [0, 0, -lean * 0.3])
  parts.push(t)
  // root flare
  parts.push(xf(new THREE.CylinderGeometry(r0, r0 * 1.55, 0.35, 12, 1), [0, 0.12, 0]))
  const g = merge(parts)
  boxUV(g, UVS.bark)
  paintFn(g, (_x, y, _z, _nx, _ny, _nz, out) => {
    out.setScalar(0.65 + 0.35 * THREE.MathUtils.clamp(y / h, 0, 1))
  })
  return g
}

function buildRoundTree(v: number) {
  const rand = rng(100 + v * 17)
  const trunk = trunkGeo(2.3, 0.2, 0.13, 0.12)
  // branch stubs
  const br: THREE.BufferGeometry[] = [trunk]
  const parts: THREE.BufferGeometry[] = []
  const n = 6 + v
  parts.push(clump(1.35, [0, 3.0, 0], v * 3.1, GREENS[v % 5], 1.5))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.6
    const rr = 0.85 + rand() * 0.4
    const y = 2.2 + rand() * 1.6
    const r = 0.7 + rand() * 0.35
    parts.push(clump(r, [Math.cos(a) * rr, y, Math.sin(a) * rr], rand() * 10, GREENS[Math.floor(rand() * GREENS.length)], 1.5))
    const bx = Math.cos(a) * rr * 0.55
    const bz = Math.sin(a) * rr * 0.55
    const b = new THREE.CylinderGeometry(0.035, 0.07, 1.0, 6)
    xf(b, [bx, 2.2, bz], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9])
    boxUV(b, UVS.bark)
    paint(b, '#c9a27a')
    br.push(b)
  }
  return { trunk: merge(br), foliage: merge(parts) }
}

function buildPineTree(v: number) {
  const rand = rng(300 + v * 13)
  const trunk = trunkGeo(1.6, 0.17, 0.1)
  const tiers = 5
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const r = 1.55 - t * 1.05 + rand() * 0.08
    const h = 1.5 - t * 0.35
    const y = 1.5 + i * 0.85
    const g = new THREE.ConeGeometry(r, h, 16, 1, true)
    xf(g, [0, y + h / 2, 0], [0, rand() * 3, 0])
    const c = new THREE.Color(v === 0 ? '#2f9a4a' : '#3aa655').lerp(new THREE.Color('#5ccf6a'), t * 0.6)
    paintFn(g, (_x, py, _z, _nx, _ny, _nz, out) => {
      const k = 0.62 + 0.55 * THREE.MathUtils.clamp((py - y) / h, 0, 1)
      out.copy(c).multiplyScalar(k)
    })
    parts.push(g)
    // skirt underside disc so the tier reads as solid
    const d = new THREE.CircleGeometry(r, 16)
    xf(d, [0, y + 0.01, 0], [Math.PI / 2, 0, 0])
    paint(d, c.clone().multiplyScalar(0.45))
    parts.push(d)
  }
  return { trunk, foliage: merge(parts) }
}

function treeVariants() {
  return cached('treeVariants', () => [
    buildRoundTree(0),
    buildRoundTree(1),
    buildRoundTree(2),
    buildPineTree(0),
    buildPineTree(1),
  ])
}

export type TreeItem = { x: number; z: number; s: number; kind: 'round' | 'pine'; rot?: number }

export function TreeSet({ trees, shadow }: { trees: TreeItem[]; shadow: boolean }) {
  const m = useMats()
  const variants = treeVariants()
  const groups = useMemo(() => {
    const g: Placement[][] = [[], [], [], [], []]
    trees.forEach((t, i) => {
      const vi = t.kind === 'round' ? i % 3 : 3 + (i % 2)
      g[vi].push({ x: t.x, z: t.z, s: t.s * 0.72, rotY: t.rot ?? (i * 2.399) % (Math.PI * 2) })
    })
    return g
  }, [trees])
  return (
    <>
      {groups.map((items, vi) => (
        <group key={vi}>
          <Instanced geometry={variants[vi].trunk} material={m.bark} items={items} castShadow={shadow} />
          <Instanced geometry={variants[vi].foliage} material={m.foliage} items={items} castShadow={shadow} />
        </group>
      ))}
    </>
  )
}

const NEAR_TREES: TreeItem[] = [...TREES, ...BACK_TREES].map(([x, z, s, kind]) => ({ x, z, s, kind }))
const FAR_TREES: TreeItem[] = OUTER_TREES

export function Trees() {
  return (
    <>
      <TreeSet trees={NEAR_TREES} shadow />
      <TreeSet trees={FAR_TREES} shadow={false} />
    </>
  )
}

// ---------------------------------------------------------------- bushes + flowers

const FLOWER_COLORS = ['#ff5a7a', '#ffd23a', '#ffffff', '#ff9a3a', '#c07bff']

function buildBush(v: number) {
  const rand = rng(500 + v * 7)
  const parts: THREE.BufferGeometry[] = []
  const centers: { p: V3; r: number }[] = [
    { p: [0, 0.5, 0], r: 0.78 },
    { p: [0.6, 0.38, 0.28], r: 0.52 },
    { p: [-0.55, 0.34, -0.22], r: 0.5 },
    { p: [0.1, 0.4, -0.55], r: 0.48 },
    { p: [-0.2, 0.32, 0.55], r: 0.44 },
  ]
  centers.forEach((c, i) => parts.push(clump(c.r, c.p, v * 5 + i * 2.1, GREENS[(i + v) % 5], 0, 1.2)))
  // flowers
  const flowerCount = v === 0 ? 0 : 14
  for (let i = 0; i < flowerCount; i++) {
    const c = centers[Math.floor(rand() * centers.length)]
    const d = new THREE.Vector3(rand() - 0.5, rand() * 0.9 + 0.1, rand() - 0.5).normalize()
    const col = FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)]
    const f = new THREE.SphereGeometry(0.06, 8, 6)
    xf(f, [c.p[0] + d.x * c.r * 0.98, c.p[1] + d.y * c.r * 0.9, c.p[2] + d.z * c.r * 0.98])
    paint(f, col)
    parts.push(f)
    const core = new THREE.SphereGeometry(0.028, 6, 5)
    xf(core, [c.p[0] + d.x * c.r * 1.03, c.p[1] + d.y * c.r * 0.95, c.p[2] + d.z * c.r * 1.03])
    paint(core, '#ffcc33')
    parts.push(core)
  }
  return merge(parts)
}

const LOBBY_BUSHES: [number, number, number][] = [...BUSHES, ...HOUSE_BUSHES]

export function Bushes({ items: all = LOBBY_BUSHES }: { items?: [number, number, number][] }) {
  const m = useMats()
  const geos = cached('bushes', () => [buildBush(0), buildBush(1), buildBush(2)])
  const groups = useMemo(() => {
    const g: Placement[][] = [[], [], []]
    all.forEach(([x, z, s], i) => g[i % 3].push({ x, y: 0.1, z, s, rotY: i * 1.7 }))
    return g
  }, [all])
  return (
    <>
      {groups.map((items, i) => (
        <Instanced key={i} geometry={geos[i]} material={m.foliage} items={items} />
      ))}
    </>
  )
}

function buildFlowerPatch() {
  const rand = rng(77)
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2
    const r = rand() * 0.35
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const h = 0.2 + rand() * 0.12
    const stem = new THREE.CylinderGeometry(0.008, 0.01, h, 4)
    xf(stem, [x, h / 2, z])
    paint(stem, '#3f9a2c')
    parts.push(stem)
    const col = FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)]
    const head = new THREE.SphereGeometry(0.055, 8, 6)
    xf(head, [x, h + 0.02, z], [0, 0, 0], [1, 0.6, 1])
    paint(head, col)
    parts.push(head)
    const core = new THREE.SphereGeometry(0.025, 6, 4)
    xf(core, [x, h + 0.045, z])
    paint(core, '#ffcc33')
    parts.push(core)
    const leaf = new THREE.SphereGeometry(0.07, 6, 4)
    xf(leaf, [x, 0.02, z], [0, 0, 0], [1.2, 0.35, 1.2])
    paint(leaf, '#3f9a2c')
    parts.push(leaf)
  }
  return merge(parts)
}

export function Flowers({ spots = FLOWER_SPOTS }: { spots?: [number, number][] }) {
  const m = useMats()
  const geo = cached('flowers', buildFlowerPatch)
  const items = useMemo(() => spots.map(([x, z], i) => ({ x, y: 0.1, z, rotY: i * 2.1, s: 0.9 + (i % 4) * 0.2 })), [spots])
  return <Instanced geometry={geo} material={m.painted} items={items} castShadow={false} />
}

// ---------------------------------------------------------------- grass tufts (instanced, wind sway)

function buildTuft() {
  const rand = rng(2024)
  const parts: THREE.BufferGeometry[] = []
  const blades = 7
  const seg = 3
  const bottom = new THREE.Color('#2e8f1e')
  const top = new THREE.Color('#a6e24f')
  for (let b = 0; b < blades; b++) {
    const yaw = rand() * Math.PI * 2
    const h = 0.22 + rand() * 0.26
    const w = 0.035 + rand() * 0.02
    const lean = 0.05 + rand() * 0.16
    const ox = (rand() - 0.5) * 0.22
    const oz = (rand() - 0.5) * 0.22
    const pos: number[] = []
    const col: number[] = []
    const idx: number[] = []
    for (let i = 0; i <= seg; i++) {
      const t = i / seg
      const half = w * (1 - t * 0.92)
      const y = t * h
      const off = lean * t * t
      const c = bottom.clone().lerp(top, Math.min(1, t * 1.1))
      // blade lies in local XY then is yawed
      pos.push(-half, y, off, half, y, off)
      col.push(c.r, c.g, c.b, c.r, c.g, c.b)
      if (i < seg) {
        const a = i * 2
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    const nrm = new Float32Array(pos.length)
    for (let i = 0; i < nrm.length; i += 3) nrm[i + 1] = 1
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    g.setIndex(idx)
    g.rotateY(yaw)
    g.translate(ox, 0, oz)
    parts.push(g)
  }
  return merge(parts)
}

export function GrassField({ tufts = GRASS_TUFTS }: { tufts?: Tuft[] }) {
  const geo = cached('tuft', buildTuft)
  const shaderRef = useRef<{ uniforms: { uTime: { value: number } } } | null>(null)
  const material = useDisposable(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 })
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = { value: 0 }
      shaderRef.current = s as unknown as { uniforms: { uTime: { value: number } } }
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          {
            vec3 ip = instanceMatrix[3].xyz;
            float k = transformed.y * transformed.y * 3.0;
            transformed.x += sin(uTime * 1.9 + ip.x * 0.55 + ip.z * 0.35) * 0.06 * k;
            transformed.z += cos(uTime * 1.5 + ip.x * 0.3 + ip.z * 0.6) * 0.045 * k;
          }`,
        )
    }
    m.customProgramCacheKey = () => 'grass-tuft'
    return m
  }, [])
  const items = useMemo<Placement[]>(() => tufts.map((t) => ({ x: t.x, y: 0.0, z: t.z, rotY: t.rot, s: t.s })), [tufts])
  const colors = useMemo(() => {
    const rand = rng(9)
    return Array.from({ length: 64 }, () => new THREE.Color().setHSL(0.24 + rand() * 0.05, 0.55 + rand() * 0.2, 0.5 + rand() * 0.25).multiplyScalar(1.5))
  }, [])
  useFrame(({ clock }) => {
    if (shaderRef.current) shaderRef.current.uniforms.uTime.value = clock.elapsedTime
  })
  return <Instanced geometry={geo} material={material} items={items} castShadow={false} colors={colors} />
}

