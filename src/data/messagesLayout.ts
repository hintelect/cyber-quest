// Stage 2 town square (scene "messages"): ~40 x 34 m grassy square, stepping-stone path from the spawn
// (front, +Z) to the castle gate (back, -Z). Shared by rendering, collision and the minimap.
// Spacing rule (REFINE_SPEC section 10): stations >= 9 m apart and >= 8 m from the spawn, ~6 m between major props.
import type { Placement } from '../game/props'
import type { Progress } from '../state/progress'
import type { Circle } from './layout'
import type { HouseSpec } from './scenery'
import type { Stage } from './stages'

export const FENCE_X = 20.0
export const FENCE_Z0 = -18.4
export const FENCE_Z1 = 15.6
export const WALK = { x: 19.4, zMin: -16.9, zMax: 14.4 }
export const PURPLE = '#a855f7'

export type MsgStationId = 4 | 5 | 6
export interface MsgStationDef {
  id: MsgStationId
  /** centre of the glowing ground ring */
  x: number
  z: number
  ringR: number
  color: string
  /** number shown to the kid (Мисия 1..3 within the stage) */
  num: number
  name: string
  label: string
  signY: number
}

// sign heights differ so the three floating signs never overlap on screen from the spawn camera
export const MSG_STATIONS: MsgStationDef[] = [
  { id: 4, num: 1, x: -7.0, z: -2.0, ringR: 1.25, color: '#a855f7', name: 'Открий измамното съобщение', label: 'Мисия 1: Измамното съобщение', signY: 3.3 },
  { id: 5, num: 2, x: 11.6, z: -5.5, ringR: 1.55, color: '#5a8bff', name: 'Пощенската кутия', label: 'Мисия 2: Пощенската кутия', signY: 4.6 },
  { id: 6, num: 3, x: -14.3, z: -9.5, ringR: 1.3, color: '#d05bff', name: 'Непознат в чата', label: 'Мисия 3: Непознат в чата', signY: 6.0 },
]

export const NOTICE_BOARD = { x: -9.1, z: -2.0, rotY: Math.PI / 2, scale: 1.25 }
export const MAILBOX = { x: 11.6, z: -5.5, rotY: -Math.PI / 2 }
export const POST_OFFICE = { x: 16.2, z: -5.5, rotY: -Math.PI / 2, w: 7, d: 5 }
export const STALL = { x: -17.5, z: -9.5, rotY: Math.PI / 2, w: 4.4, d: 2.4 }
export const GAMER_POS = { x: -14.9, z: -7.3 }
export const GAMER_LOOK = { x: 0, z: 4 }
export const ROBOT_POS_MSG = { x: -3.2, z: 8.8 }
export const ROBOT_LOOK_MSG = { x: 0, z: -6 }
export const CASTLE_GATE = { x: 0, z: -18.3 }
export const CASTLE_POS: [number, number, number] = [0, 0, -64]
/** Exit portal in the right fence; local +Z of the portal faces -X. */
export const EXIT_PORTAL_M = { x: 19.7, z: 7.0, rotY: -Math.PI / 2, talkX: 18.1 }
/** "Back to lobby" gate on the spawn side; local +Z faces -Z. */
export const LOBBY_GATE_M = { x: 0, z: 15.4, rotY: Math.PI, talkZ: 13.6 }
export const SQUARE = { x: 0, z: -4.0, r: 3.6 }

export const NEXT_STAGE_MESSAGES: Stage = { id: 3, name: 'Към: Свят на личните данни', color: '#3ddc4a', symbol: 'padlock', locked: true, built: false }
export const SAFE_INTERNET: Stage = { id: 90, name: 'Безопасна мрежа', color: '#2b8cff', symbol: 'shield', locked: false, built: true }

/** Purple banner poles: [x, z, height] */
export const BANNERS_M: [number, number, number][] = [
  [-4.8, -15.4, 6.6],
  [4.8, -15.4, 6.6],
  [-4.8, 13.2, 5.6],
  [4.8, 13.2, 5.6],
]

/** Hidden message scrolls for mission 4, spread over the four corners of the town. */
export const SCROLLS: { x: number; z: number }[] = [
  { x: -17.4, z: -14.8 }, // behind the market stall, back-left corner
  { x: 5.3, z: -11.4 }, // by the corner of the back-right house
  { x: -15.6, z: 9.2 }, // between the front-left houses
  { x: 15.2, z: 1.0 }, // behind a bush by the right fence
]

export const BENCHES_M = [
  { x: 7.6, z: 5.0, rotY: Math.PI },
  { x: 6.6, z: -4.0, rotY: -Math.PI / 2 },
  { x: -6.4, z: -11.0, rotY: Math.PI / 2 },
]
export const LAMPS_M: [number, number][] = [
  [-1.4, 6.2],
  [2.5, 6.2],
  [-4.6, -9.0],
  [4.6, -9.0],
  [10.0, 5.5],
  [-18.2, 0.0],
  [-12.0, -2.0],
  [14.0, -14.2],
]

const HOUSE_DIMS: [number, number][] = [
  [6.4, 5.4],
  [7.2, 5.6],
  [5.6, 5.0],
]
export const HOUSES_M: HouseSpec[] = [
  { x: -17.2, z: 3.8, rotY: Math.PI / 2, variant: 0, scale: 1 },
  { x: -10.0, z: 12.3, rotY: Math.PI, variant: 2, scale: 1 },
  { x: -10.0, z: -15.0, rotY: 0, variant: 2, scale: 1 },
  { x: 9.8, z: -15.1, rotY: 0, variant: 1, scale: 1 },
]
/** [x, z, scale] bushes (inside / near the fence, some hiding the scrolls) */
export const BUSHES_M: [number, number, number][] = [
  [-19.0, -12.4, 0.8],
  [-19.2, -17.0, 0.9],
  [-15.9, -16.8, 0.8],
  [19.0, -17.0, 1.0],
  [6.4, -10.2, 0.8],
  [16.4, 2.2, 0.9],
  [14.2, 0.0, 0.8],
  [-16.4, 10.4, 0.9],
  [-14.0, 8.4, 0.8],
  [-19.0, 13.4, 0.9],
  [18.6, 12.8, 0.9],
  [13.4, 13.8, 0.8],
  [-6.2, 8.6, 0.7],
  [-21.6, -4.0, 1.3],
  [-21.8, 10.0, 1.2],
  [21.8, -8.0, 1.3],
  [21.6, 15.5, 1.2],
  [-21.4, -17.5, 1.2],
  [21.4, -18.0, 1.2],
]
/** [x, z, scale, kind] trees: two inside the front corners, the rest just outside the fence */
export const TREES_M: [number, number, number, 'round' | 'pine'][] = [
  [-17.6, 13.0, 1.3, 'round'],
  [16.4, 12.6, 1.3, 'round'],
  [-24.0, -13, 1.9, 'round'],
  [-24.5, 4.5, 2.0, 'pine'],
  [-23.5, 19.5, 1.8, 'round'],
  [24.0, -14, 2.0, 'round'],
  [24.5, 16, 1.9, 'pine'],
  [-12, 22.5, 1.8, 'round'],
  [12, 23.5, 1.9, 'pine'],
  [-26, -22, 2.2, 'round'],
  [26, -21, 2.2, 'pine'],
  [-22.5, -22, 2.0, 'pine'],
]

// ---------------------------------------------------------------- stepping-stone path

export const pathX = (z: number) => 1.3 * Math.sin(z * 0.2)
export const PATH_Z0 = 8.2
export const PATH_Z1 = -16.0
export const PATH_STONES: { x: number; z: number; rotY: number; s: number }[] = (() => {
  const rand = rng(88)
  const out: { x: number; z: number; rotY: number; s: number }[] = []
  for (let z = PATH_Z0; z >= PATH_Z1; z -= 1.1) {
    if (Math.hypot(pathX(z) - SQUARE.x, z - SQUARE.z) < SQUARE.r - 0.2) continue
    out.push({ x: pathX(z) + (rand() - 0.5) * 0.5, z: z + (rand() - 0.5) * 0.18, rotY: (rand() - 0.5) * 0.7, s: 0.92 + rand() * 0.28 })
  }
  return out
})()

// ---------------------------------------------------------------- collision

interface Foot {
  x: number
  z: number
  w: number
  d: number
  rotY: number
}
const feet: Foot[] = [
  ...HOUSES_M.map((h) => ({ x: h.x, z: h.z, w: HOUSE_DIMS[h.variant][0] * h.scale, d: HOUSE_DIMS[h.variant][1] * h.scale, rotY: h.rotY })),
  POST_OFFICE,
  STALL,
]
const FOOT_PAD = 0.2

/** Axis-aligned bounding box of a footprint (all rotations here are multiples of 90 degrees). */
function bbox(f: Foot) {
  const swap = Math.abs(Math.sin(f.rotY)) > 0.5
  const hx = (swap ? f.d : f.w) / 2
  const hz = (swap ? f.w : f.d) / 2
  return { x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz }
}
export const BOXES = feet.map(bbox)

/** Half-height of the fence gap in front of the exit portal. */
const EXIT_GAP = 3.95
/** Half-width of the gate openings in the back and front fence rows. */
const GATE_HALF_BACK = 5.2
const GATE_HALF_FRONT = 4.8

/** Wooden fence sections around the square, skipping footprints, the exit-portal gap and the two gate openings. */
export const FENCE_ITEMS_M: Placement[] = (() => {
  const out: Placement[] = []
  const inside = (x: number, z: number) => BOXES.some((b) => x > b.x0 - FOOT_PAD && x < b.x1 + FOOT_PAD && z > b.z0 - FOOT_PAD && z < b.z1 + FOOT_PAD)
  for (let z = FENCE_Z0 + 0.6; z <= FENCE_Z1 - 0.4; z += 2) {
    if (!inside(-FENCE_X, z)) out.push({ x: -FENCE_X, z, rotY: Math.PI / 2 })
    const exitGap = Math.abs(z - EXIT_PORTAL_M.z) < EXIT_GAP
    if (!inside(FENCE_X, z) && !exitGap) out.push({ x: FENCE_X, z, rotY: Math.PI / 2 })
  }
  for (let x = -FENCE_X + 1; x <= FENCE_X - 1; x += 2) {
    if (Math.abs(x - CASTLE_GATE.x) > GATE_HALF_BACK && !inside(x, FENCE_Z0)) out.push({ x, z: FENCE_Z0, rotY: 0 })
    if (Math.abs(x - LOBBY_GATE_M.x) > GATE_HALF_FRONT && !inside(x, FENCE_Z1)) out.push({ x, z: FENCE_Z1, rotY: 0 })
  }
  return out
})()

export function boxCircles(b: { x0: number; x1: number; z0: number; z1: number }, r = 0.85): Circle[] {
  const out: Circle[] = []
  const nx = Math.max(1, Math.ceil((b.x1 - b.x0 - r) / (r * 1.3)))
  const nz = Math.max(1, Math.ceil((b.z1 - b.z0 - r) / (r * 1.3)))
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= nz; j++) {
      const x = nx ? b.x0 + r * 0.55 + ((b.x1 - b.x0 - r * 1.1) * i) / nx : (b.x0 + b.x1) / 2
      const z = nz ? b.z0 + r * 0.55 + ((b.z1 - b.z0 - r * 1.1) * j) / nz : (b.z0 + b.z1) / 2
      out.push({ x, z, r })
    }
  }
  return out
}

// ---------------------------------------------------------------- scenery

export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export const inTown = (x: number, z: number, pad = 0) => x > -FENCE_X - pad && x < FENCE_X + pad && z > FENCE_Z0 - pad && z < FENCE_Z1 + pad

export function blocked(x: number, z: number, pad: number) {
  if (BOXES.some((b) => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad)) return true
  if (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + pad) return true
  if (MSG_STATIONS.some((s) => Math.hypot(x - s.x, z - s.z) < s.ringR + 0.5 + pad)) return true
  if (PATH_STONES.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 + pad)) return true
  if (x > 16 && Math.abs(z - EXIT_PORTAL_M.z) < 3.5) return true // exit portal mouth
  if (Math.abs(x - LOBBY_GATE_M.x) < 4.5 && z > LOBBY_GATE_M.z - 2.8) return true // lobby gate
  if (Math.abs(x - CASTLE_GATE.x) < 4.5 && z < CASTLE_GATE.z + 2.8) return true // castle gate
  return false
}

const STAGE2 = [4, 5, 6]
const TIP_1 = 'Не отваряй съобщения от непознати и никога не натискай странни връзки!'
const TIP_2 = 'Ако нещо те притеснява, веднага кажи на възрастен, на когото вярваш!'
const GREET = 'Здравей! Днес ще научим как да разпознаваме измамите в съобщенията!'

/** Robot script for the Messages scene (02a section 3.7). `found` = scrolls collected so far. */
export function messagesRobotLines(missions: Progress['missions'], found: number): string[] {
  const next = STAGE2.find((id) => !missions[id])
  if (next === undefined) return ['Супер! Вече знаеш как да пазиш съобщенията си!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
  const left = Math.max(0, 4 - found)
  const hints: Record<number, string> = {
    4: left > 0 ? `Намери 4 скрити съобщения в града! Остават ${left}.` : 'Намерих всичките! Върни се при дъската за обяви и започни Мисия 1!',
    5: 'Отиди до голямата пощенска кутия пред пощата за Мисия 2: Пощенската кутия!',
    6: 'Поговори с Геймъра до магазина за игри за Мисия 3. Внимавай какво му отговаряш!',
  }
  const started = STAGE2.some((id) => missions[id]) || found > 0
  return started ? [hints[next], TIP_1, TIP_2] : [GREET, hints[next], TIP_1]
}

export { HOUSE_DIMS, BOXES as FOOTPRINTS }
