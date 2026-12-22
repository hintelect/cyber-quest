// Academy scenery scatter and world (scene only; the minimap imports academyLayout.ts alone).
import { rng } from '../game/geo'
import { COURT, COURT_Y, OBSTACLES_A, TREES_A } from './academyLayout'
import { rectWorld, type World } from './layout'
import { ACADEMY_ROCK_CLEAR } from './phDecor'
import type { HouseSpec, TreeSpec, Tuft } from './scenery'

const inYardOrBuilding = (x: number, z: number, pad = 0) =>
  x > COURT.x0 - pad && x < COURT.x1 + pad && z > -26 - pad && z < COURT.z1 + 1.6 + pad

export const academyWorld: World = rectWorld({
  spawn: { x: 0, z: 5.5, heading: Math.PI },
  walk: { x: 13.0, zMin: -11.4, zMax: 10.2 },
  ground: COURT_Y,
  cam: { x: 13.2, zMin: -11.8, zMax: 10.4 },
  obstacles: OBSTACLES_A,
})

export { OBSTACLES_A }

/** Village houses seen beyond the fences, facing the courtyard. */
export const HOUSES_A: HouseSpec[] = (
  [
    [-30, -14, 0],
    [-34, 0, 1],
    [-31, 14, 2],
    [-42, -26, 1],
    [31, -12, 1],
    [34, 2, 0],
    [30, 15, 2],
    [42, -24, 0],
    [-24, 30, 0],
    [24, 32, 1],
  ] as [number, number, number][]
).map(([x, z, v], i) => ({ x, z, rotY: Math.atan2(-x, -6 - z) + (i % 2 ? 0.1 : -0.08), variant: v, scale: 1.05 + ((i * 37) % 10) / 40 }))

/** Forest ring so that no orbit angle shows an empty field (rock-clear filter applied once, here). */
export const FOREST_A: TreeSpec[] = (() => {
  const rand = rng(4321)
  const avoid = [...HOUSES_A.map((h) => ({ x: h.x, z: h.z, d: 11 })), ...TREES_A.map(([x, z]) => ({ x, z, d: 5 }))]
  const out: TreeSpec[] = []
  let guard = 0
  while (out.length < 150 && guard++ < 8000) {
    const a = rand() * Math.PI * 2
    const r = 24 + Math.pow(rand(), 1.3) * 95
    const x = Math.sin(a) * r
    const z = -6 - Math.cos(a) * r
    if (inYardOrBuilding(x, z, 5)) continue
    if (Math.abs(x) < 30 && z < -26 && z > -52) continue // keep the castle readable
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.d)) continue
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2)) continue
    out.push({ x, z, s: 1.5 + rand() * 1.4 + r * 0.012, kind: rand() < 0.35 ? 'pine' : 'round', rot: rand() * Math.PI * 2 })
  }
  return out
})().filter((t) => !ACADEMY_ROCK_CLEAR.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < c.r))

export const GRASS_A: Tuft[] = (() => {
  const rand = rng(555)
  const out: Tuft[] = []
  let guard = 0
  while (out.length < 3200 && guard++ < 40000) {
    const a = rand() * Math.PI * 2
    const r = 8 + Math.pow(rand(), 1.8) * 55
    const x = Math.sin(a) * r
    const z = -6 - Math.cos(a) * r
    if (inYardOrBuilding(x, z, 0.4)) continue
    if (Math.abs(x) < 30 && z < -26 && z > -52 && rand() < 0.3) continue
    out.push({ x, z, s: 0.8 + rand() * 0.9, rot: rand() * Math.PI * 2 })
  }
  return out
})()

export const FLOWERS_A: [number, number][] = (() => {
  const rand = rng(61)
  const out: [number, number][] = []
  let guard = 0
  while (out.length < 40 && guard++ < 4000) {
    const x = (rand() * 2 - 1) * 21
    const z = -14 + rand() * 30
    if (inYardOrBuilding(x, z, 0.8) || Math.abs(x) < 14.8) continue
    if (z < -12 && Math.abs(x) < 17) continue
    out.push([x, z])
  }
  return out
})()
