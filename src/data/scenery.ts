// Decorative (non-colliding) scenery placement: houses, outer forest ring, grass tuft scatter.
// Everything is seeded so the scene is identical on every load.
import { BACK_TREES, BENCHES, TREES } from './layout'

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const rad = (d: number) => (d * Math.PI) / 180
const pol = (aDeg: number, r: number): [number, number] => [Math.sin(rad(aDeg)) * r, -Math.cos(rad(aDeg)) * r]

export interface HouseSpec {
  x: number
  z: number
  rotY: number
  variant: number
  scale: number
}

/** [compass angle deg (0 = -Z), radius, variant] */
const HOUSE_SLOTS: [number, number, number][] = [
  [-150, 40, 0],
  [-125, 41, 1],
  [-100, 38, 2],
  [-78, 42, 0],
  [-58, 49, 1],
  [-40, 56, 2],
  [40, 56, 1],
  [58, 49, 0],
  [78, 42, 2],
  [100, 38, 1],
  [125, 41, 0],
  [150, 40, 2],
  [180, 38, 1],
  [165, 50, 0],
  [-165, 50, 2],
]

export const HOUSES: HouseSpec[] = HOUSE_SLOTS.map(([a, r, v], i) => {
  const [x, z] = pol(a, r)
  return { x, z, rotY: -rad(a) + (i % 2 ? 0.12 : -0.1), variant: v, scale: 1 + ((i * 37) % 10) / 40 }
})

export interface TreeSpec {
  x: number
  z: number
  s: number
  kind: 'round' | 'pine'
  rot: number
}

function farFromAll(x: number, z: number, pts: { x: number; z: number }[], d: number) {
  for (const p of pts) if (Math.hypot(p.x - x, p.z - z) < d) return false
  return true
}

/** Forest ring around the whole scene so no orbit angle shows an empty field. */
export const OUTER_TREES: TreeSpec[] = (() => {
  const rand = rng(1234)
  const avoid = [
    ...HOUSES.map((h) => ({ x: h.x, z: h.z, d: 11 })),
    ...TREES.map(([x, z]) => ({ x, z, d: 5 })),
    ...BACK_TREES.map(([x, z]) => ({ x, z, d: 5 })),
    ...BENCHES.map((b) => ({ x: b.x, z: b.z, d: 4 })),
  ]
  const out: TreeSpec[] = []
  let guard = 0
  while (out.length < 170 && guard++ < 6000) {
    const a = rand() * 360 - 180
    const r = 26 + Math.pow(rand(), 1.35) * 95
    const [x, z] = pol(a, r)
    // keep the castle front and the first stretch behind the wall readable
    if (z < -48 && Math.abs(x) < 46) continue
    if (z < -20 && z > -48 && Math.abs(x) < 12) continue
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.d)) continue
    if (!farFromAll(x, z, out, 4.2)) continue
    out.push({ x, z, s: 1.5 + rand() * 1.4 + r * 0.012, kind: rand() < 0.35 ? 'pine' : 'round', rot: rand() * Math.PI * 2 })
  }
  return out
})()

/** Extra bushes tucked against houses. [x, z, scale] */
export const HOUSE_BUSHES: [number, number, number][] = HOUSES.flatMap((h, i) => {
  const rand = rng(900 + i)
  const out: [number, number, number][] = []
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1
    const lx = side * (2.8 + rand() * 1.2) * h.scale
    const lz = (2.4 + rand()) * h.scale
    const c = Math.cos(h.rotY)
    const s = Math.sin(h.rotY)
    out.push([h.x + lx * c + lz * s, h.z - lx * s + lz * c, 1.1 + rand() * 0.5])
  }
  return out
})

export interface Tuft {
  x: number
  z: number
  s: number
  rot: number
}

/** Grass tufts on grass areas: plaza flanks/front, behind the wall, and out into the field. */
export const GRASS_TUFTS: Tuft[] = (() => {
  const rand = rng(777)
  const out: Tuft[] = []
  let guard = 0
  while (out.length < 3400 && guard++ < 40000) {
    const a = rand() * 360 - 180
    const r = 12.4 + Math.pow(rand(), 1.9) * 42
    const inBack = Math.abs(a) < 94
    if (inBack && r < 18.9) continue // plaza + portal terrace
    if (!inBack && r < 12.5) continue // plaza disc
    const [x, z] = pol(a, r)
    if (z < -48 && Math.abs(x) < 46) continue
    if (BENCHES.some((b) => Math.hypot(b.x - x, b.z - z) < 1.6)) continue
    out.push({ x, z, s: 0.8 + rand() * 0.9, rot: rand() * Math.PI * 2 })
  }
  return out
})()

/** Flower patches (small coloured blobs) near the plaza edge. [x, z] */
export const FLOWER_SPOTS: [number, number][] = (() => {
  const rand = rng(31)
  const out: [number, number][] = []
  let guard = 0
  while (out.length < 46 && guard++ < 4000) {
    const a = rand() * 360 - 180
    const r = 13 + rand() * 6
    if (Math.abs(a) < 96) continue
    const [x, z] = pol(a, r)
    if (BENCHES.some((b) => Math.hypot(b.x - x, b.z - z) < 2)) continue
    out.push([x, z])
  }
  return out
})()
