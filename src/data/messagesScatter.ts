// Stage 2 town square scatter: far houses, forest, grass, flowers and the collision world. Split from messagesLayout.ts so the
// minimap drawer (which imports only the layout) does not pull the generators in; only the scene imports this file.
import { rectWorld, type Circle } from './layout'
import {
  BANNERS_M, BENCHES_M, BOXES, BUSHES_M, FENCE_X, FENCE_Z0, FENCE_Z1, GAMER_POS, LAMPS_M, MAILBOX, NOTICE_BOARD,
  ROBOT_POS_MSG, SCROLLS, TREES_M, WALK, blocked, boxCircles, inTown, rng,
} from './messagesLayout'
import { MESSAGES } from './phStages'
import type { HouseSpec, TreeSpec, Tuft } from './scenery'

/** Village houses seen beyond the fence, facing the square. */
export const HOUSES_FAR: HouseSpec[] = (
  [
    [-31, -10, 0],
    [-33, 9, 1],
    [-29, 24, 2],
    [31, -8, 1],
    [33, 11, 0],
    [29, 26, 2],
    [-18, 31, 1],
    [18, 32, 0],
    [-44, -26, 2],
    [44, -24, 1],
  ] as [number, number, number][]
).map(([x, z, v], i) => ({ x, z, rotY: Math.atan2(-x, -z) + (i % 2 ? 0.1 : -0.08), variant: v, scale: 1.05 + ((i * 37) % 10) / 40 }))

export const OBSTACLES_M: Circle[] = [
  ...MESSAGES.obstacles,
  ...BOXES.flatMap((b) => boxCircles(b)),
  { x: MAILBOX.x, z: MAILBOX.z, r: 0.75 },
  { x: GAMER_POS.x, z: GAMER_POS.z, r: 0.5 },
  { x: ROBOT_POS_MSG.x, z: ROBOT_POS_MSG.z, r: 0.5 },
  { x: NOTICE_BOARD.x, z: NOTICE_BOARD.z, r: 0.9 },
  { x: NOTICE_BOARD.x, z: NOTICE_BOARD.z - 0.9, r: 0.7 },
  { x: NOTICE_BOARD.x, z: NOTICE_BOARD.z + 0.9, r: 0.7 },
  ...BENCHES_M.map((b) => ({ x: b.x, z: b.z, r: 1.0 })),
  ...LAMPS_M.map(([x, z]) => ({ x, z, r: 0.35 })),
  ...BANNERS_M.map(([x, z]) => ({ x, z, r: 0.3 })),
  ...BUSHES_M.filter(([x, z]) => Math.abs(x) < WALK.x + 0.2 && z > WALK.zMin - 0.4 && z < WALK.zMax + 0.4).map(([x, z, s]) => ({ x, z, r: 0.75 * s })),
  ...TREES_M.filter(([x, z]) => Math.abs(x) < WALK.x + 0.2 && z > WALK.zMin - 0.4 && z < WALK.zMax + 0.4).map(([x, z]) => ({ x, z, r: 0.45 })),
]

export const messagesWorld = rectWorld({
  spawn: { x: 0, z: 10.2, heading: Math.PI },
  walk: WALK,
  ground: 0,
  cam: { x: 20.6, zMin: -17.6, zMax: 14.9 },
  obstacles: OBSTACLES_M,
})

/** Forest ring so that no orbit angle shows an empty field. */
export const FOREST_M: TreeSpec[] = (() => {
  const rand = rng(2468)
  const avoid = [...HOUSES_FAR.map((h) => ({ x: h.x, z: h.z, d: 11 })), ...TREES_M.map(([x, z]) => ({ x, z, d: 5 }))]
  const out: TreeSpec[] = []
  let guard = 0
  while (out.length < 150 && guard++ < 8000) {
    const a = rand() * Math.PI * 2
    const r = 26 + Math.pow(rand(), 1.3) * 92
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (inTown(x, z, 4.5)) continue
    if (Math.abs(x) < 30 && z < -22 && z > -72) continue // keep the castle readable
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.d)) continue
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2)) continue
    out.push({ x, z, s: 1.5 + rand() * 1.4 + r * 0.012, kind: rand() < 0.35 ? 'pine' : 'round', rot: rand() * Math.PI * 2 })
  }
  return out
})()

export const GRASS_M: Tuft[] = (() => {
  const rand = rng(909)
  const out: Tuft[] = []
  let guard = 0
  // outside the fence: a wide field
  while (out.length < 3000 && guard++ < 40000) {
    const a = rand() * Math.PI * 2
    const r = 18 + Math.pow(rand(), 1.8) * 58
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (inTown(x, z, 0.4)) continue
    if (Math.abs(x) < 30 && z < -30 && z > -58 && rand() < 0.3) continue
    out.push({ x, z, s: 0.8 + rand() * 0.9, rot: rand() * Math.PI * 2 })
  }
  // inside the square: grass between the paths and buildings
  let n = 0
  guard = 0
  while (n < 1500 && guard++ < 20000) {
    const x = (rand() * 2 - 1) * (FENCE_X - 0.3)
    const z = FENCE_Z0 + 0.4 + rand() * (FENCE_Z1 - FENCE_Z0 - 0.8)
    if (blocked(x, z, 0.3)) continue
    out.push({ x, z, s: 0.7 + rand() * 0.8, rot: rand() * Math.PI * 2 })
    n++
  }
  return out
})()

export const FLOWERS_M: [number, number][] = (() => {
  const rand = rng(71)
  const out: [number, number][] = []
  let guard = 0
  while (out.length < 34 && guard++ < 4000) {
    const x = (rand() * 2 - 1) * (FENCE_X - 0.8)
    const z = FENCE_Z0 + 0.8 + rand() * (FENCE_Z1 - FENCE_Z0 - 1.6)
    if (blocked(x, z, 0.8)) continue
    if (BENCHES_M.some((b) => Math.hypot(b.x - x, b.z - z) < 1.8)) continue
    if (SCROLLS.some((s) => Math.hypot(s.x - x, s.z - z) < 1.6)) continue
    out.push([x, z])
  }
  // a purple-ish ring just outside the fence
  while (out.length < 56 && guard++ < 8000) {
    const x = (rand() * 2 - 1) * 28
    const z = -21 + rand() * 40
    if (inTown(x, z, 0.8) || Math.abs(x) < FENCE_X + 0.8) continue
    out.push([x, z])
  }
  return out
})()

