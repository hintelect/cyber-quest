// Generated scatter and collision for the privacy garden: far houses, forest, grass, flowers, obstacles and the
// world. Only the scene imports this file (the minimap drawer imports privacyLayout.ts).
import { rng } from '../game/geo'
import type { Circle } from './layout'
import { rectWorld } from './layout'
import type { DecorItem } from './phDecor'
import { PRIVACY } from './phStages'
import {
  BANNERS_P,
  BEDS,
  BENCHES_P,
  BOOTH,
  BOOTH_CAM,
  BUSHES_P,
  CHEST,
  FOUNTAIN,
  HEDGES,
  KIOSK,
  LAMPS_P,
  PARK,
  PATHS,
  ROBOT_POS_P,
  TREES_P,
  VAULT,
  VAULT_PILLAR_X,
  blocked,
  inPark,
} from './privacyLayout'
import type { HouseSpec, TreeSpec, Tuft } from './scenery'
import { toWorld } from './stationDef'

// ---------------------------------------------------------------- collision

const ring = (cx: number, cz: number, rad: number, r: number, n: number): Circle[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return { x: cx + Math.sin(a) * rad, z: cz + Math.cos(a) * rad, r }
  })

const line = (pts: [number, number][], r: number, step: number): Circle[] => {
  const out: Circle[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]
    const [bx, bz] = pts[i + 1]
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step))
    for (let k = 0; k <= n; k++) out.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, r })
  }
  return out
}

const KIOSK_FOOT = [-1.5, 0, 1.5].map((dx) => ({ ...toWorld(KIOSK.x, KIOSK.z, KIOSK.rotY, dx, 0), r: 0.8 }))
const KIOSK_PODIUM: Circle = { ...toWorld(KIOSK.x, KIOSK.z, KIOSK.rotY, 0, 1.55), r: 0.8 }
const BOOTH_FOOT = [
  { ...toWorld(BOOTH.x, BOOTH.z, BOOTH.rotY, -0.6, 0), r: 1.1 },
  { ...toWorld(BOOTH.x, BOOTH.z, BOOTH.rotY, 0.7, 0), r: 1.1 },
  { x: BOOTH_CAM.x, z: BOOTH_CAM.z, r: 0.45 },
]

export const OBSTACLES_P: Circle[] = [
  ...PRIVACY.obstacles,
  ...ring(VAULT.x, VAULT.z, VAULT.r - 0.7, 1.4, 16),
  { x: VAULT.x, z: VAULT.z, r: 3.4 },
  { x: VAULT.x - VAULT_PILLAR_X, z: VAULT.z + 4.0, r: 0.7 },
  { x: VAULT.x + VAULT_PILLAR_X, z: VAULT.z + 4.0, r: 0.7 },
  { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r + 0.3 },
  { x: CHEST.x, z: CHEST.z, r: 0.9 },
  ...KIOSK_FOOT,
  KIOSK_PODIUM,
  ...BOOTH_FOOT,
  { x: ROBOT_POS_P.x, z: ROBOT_POS_P.z, r: 0.5 },
  ...BENCHES_P.map((b) => ({ x: b.x, z: b.z, r: 1.0 })),
  ...LAMPS_P.map(([x, z]) => ({ x, z, r: 0.35 })),
  ...BANNERS_P.map(([x, z]) => ({ x, z, r: 0.3 })),
  ...TREES_P.filter(([x, z]) => Math.abs(x) < 19.5 && z > -17 && z < 17).map(([x, z]) => ({ x, z, r: 0.45 })),
  ...BUSHES_P.filter(([x, z]) => Math.abs(x) < 18.5 && Math.abs(z) < 16.4).map(([x, z, s]) => ({ x, z, r: 0.7 * s })),
  ...HEDGES.filter((h) => !h.tall).flatMap((h) => line(h.pts, 0.5, 0.9)),
]

export const privacyWorld = rectWorld({
  spawn: { x: 0, z: 12.5, heading: Math.PI },
  walk: { x: 19.9, zMin: -17.0, zMax: 16.4 },
  ground: 0,
  cam: { x: 21.0, zMin: -18.0, zMax: 17.3 },
  obstacles: OBSTACLES_P,
})

// ---------------------------------------------------------------- scenery

/** Far village houses beyond the hedge, facing the park. */
export const HOUSES_FAR_P: HouseSpec[] = (
  [
    [-30, -4, 0],
    [-31, 12, 1],
    [31, -2, 1],
    [32, 14, 2],
    [-24, 28, 2],
    [26, 28, 0],
    [-14, -32, 1],
    [15, -33, 0],
    [-38, -22, 2],
    [38, -20, 1],
  ] as [number, number, number][]
).map(([x, z, v], i) => ({ x, z, rotY: Math.atan2(-x, -z) + (i % 2 ? 0.1 : -0.08), variant: v, scale: 1.05 + ((i * 37) % 10) / 40 }))

/** Forest ring so that no orbit angle shows an empty field. */
export const FOREST_P: TreeSpec[] = (() => {
  const rand = rng(1357)
  const avoid = [...HOUSES_FAR_P.map((h) => ({ x: h.x, z: h.z, d: 11 })), ...TREES_P.map(([x, z]) => ({ x, z, d: 5 }))]
  const out: TreeSpec[] = []
  let guard = 0
  while (out.length < 150 && guard++ < 9000) {
    const a = rand() * Math.PI * 2
    const r = 22 + Math.pow(rand(), 1.3) * 95
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (inPark(x, z, 4.5)) continue
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.d)) continue
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2)) continue
    out.push({ x, z, s: 1.5 + rand() * 1.4 + r * 0.012, kind: rand() < 0.35 ? 'pine' : 'round', rot: rand() * Math.PI * 2 })
  }
  return out
})()

export const GRASS_P: Tuft[] = (() => {
  const rand = rng(424)
  const out: Tuft[] = []
  let guard = 0
  while (out.length < 3000 && guard++ < 40000) {
    const a = rand() * Math.PI * 2
    const r = 16 + Math.pow(rand(), 1.8) * 55
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (inPark(x, z, 0.4)) continue
    out.push({ x, z, s: 0.8 + rand() * 0.9, rot: rand() * Math.PI * 2 })
  }
  let n = 0
  guard = 0
  while (n < 2600 && guard++ < 40000) {
    const x = PARK.x0 + 0.5 + rand() * (PARK.x1 - PARK.x0 - 1)
    const z = PARK.z0 + 0.6 + rand() * (PARK.z1 - PARK.z0 - 1.2)
    if (blocked(x, z, 0.3)) continue
    if (BENCHES_P.some((b) => Math.hypot(b.x - x, b.z - z) < 1.0)) continue
    out.push({ x, z, s: 0.7 + rand() * 0.8, rot: rand() * Math.PI * 2 })
    n++
  }
  return out
})()

/** Flower patches inside the beds (instanced patches of ~7 flowers each). */
const BED_FLOWERS: [number, number][] = BEDS.flatMap((b) => {
  const out: [number, number][] = []
  const step = 0.62
  for (let ix = -b.rx + 0.4; ix <= b.rx - 0.3; ix += step) {
    for (let iz = -b.rz + 0.4; iz <= b.rz - 0.3; iz += step) {
      if ((ix / (b.rx - 0.2)) ** 2 + (iz / (b.rz - 0.2)) ** 2 > 1) continue
      out.push([b.x + ix * Math.cos(b.rotY) + iz * Math.sin(b.rotY), b.z - ix * Math.sin(b.rotY) + iz * Math.cos(b.rotY)])
    }
  }
  return out
})

/** A few loose flower spots in the open grass. */
const LOOSE_FLOWERS: [number, number][] = (() => {
  const rand = rng(515)
  const out: [number, number][] = []
  let guard = 0
  while (out.length < 26 && guard++ < 4000) {
    const x = PARK.x0 + 1 + rand() * (PARK.x1 - PARK.x0 - 2)
    const z = PARK.z0 + 1.2 + rand() * (PARK.z1 - PARK.z0 - 2.4)
    if (blocked(x, z, 1.0)) continue
    out.push([x, z])
  }
  return out
})()

export const FLOWERS_P: [number, number][] = [...BED_FLOWERS, ...LOOSE_FLOWERS]

// ---------------------------------------------------------------- path flowers

/** Keeps path flowers off the fixed decor and planters. */
const DECOR_CLEAR = 0.9
const nearFixedDecor = (x: number, z: number) =>
  PRIVACY.decor.some((d) => Math.hypot(d.x - x, d.z - z) < DECOR_CLEAR) || PRIVACY.planters.some(([px, pz]) => Math.hypot(px - x, pz - z) < DECOR_CLEAR)

/** Flower and fern clumps along the first three paths (both sides, every ~4 m). */
export const PATH_FLOWERS: DecorItem[] = PATHS.slice(0, 3).flatMap(({ pts, w }, pi) => {
  const out: DecorItem[] = []
  const kinds: DecorItem['name'][] = ['ursinia', 'empodium', 'fern', 'gazania']
  for (let i = 4; i < pts.length - 4; i += 7) {
    const [x, z] = pts[i]
    const [ax, az] = pts[i - 1]
    const [bx, bz] = pts[i + 1]
    const len = Math.hypot(bx - ax, bz - az) || 1
    const nx = -(bz - az) / len
    const nz = (bx - ax) / len
    const off = w / 2 + 0.9
    const side = (i / 7) % 2 < 1 ? 1 : -1
    const fx = x + nx * off * side
    const fz = z + nz * off * side
    if (blocked(fx, fz, 0) || nearFixedDecor(fx, fz)) continue
    out.push({ name: kinds[(i + pi) % 4], x: fx, z: fz, rotY: i, s: 1.5 })
  }
  return out
})
