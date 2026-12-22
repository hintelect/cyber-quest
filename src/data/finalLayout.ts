// Stage 6 "Цитаделата" (scene "final"): a ~44 x 36 m castle inner courtyard. Spawn at the front (+Z) on a red carpet,
// the big wall emblem and the arena (Glitch) ahead, the castle gate (M17) on the west wall, the hedge maze (M18) in the
// north-east, the victory portal in the east wall. Spacing rule (REFINE_SPEC section 10): stations >= 9 m apart and
// >= 8 m from the spawn.
import { type Circle, rectWorld, type World } from './layout'
import type { Progress } from '../state/progress'
import { type PrivacyStationDef, toWorld } from './stationDef'
import { FINAL } from './phStages'

export const GOLD_F = '#ffc83d'

/** Inner faces of the courtyard walls. */
export const COURT_F = { x: 22, zN: -18, zS: 18.2 }
export const WALK_F = { x: 20.9, zMin: -16.6, zMax: 17.0 }

export const SPAWN_F = { x: 0, z: 12.5 }
export const CAM_F = { x: 21.4, zMin: -17.4, zMax: 17.8 }

/** Central arena (Glitch hovers above its centre). */
export const ARENA = { x: 0, z: -5, r: 7.2 }
/** M17: big castle gate in the west wall. Local +Z faces +X (into the courtyard); origin on the wall face. */
export const GATE17 = { x: -22, z: -2.4, rotY: Math.PI / 2, ringDist: 6.6 }
/** M18: hedge maze in the north-east. Grid of COLS x ROWS cells; (x0, z0) is the north-west corner. */
export const MAZE = { x0: 11.0, z0: -16.4, cell: 2.4, cols: 4, rows: 5 }
/** Maze entrance (south side, column 1); the arch stands on the south edge. */
export const MAZE_ENTRANCE = { x: MAZE.x0 + 1.5 * MAZE.cell, z: MAZE.z0 + MAZE.rows * MAZE.cell }

const g17 = { x: GATE17.x + Math.sin(GATE17.rotY) * GATE17.ringDist, z: GATE17.z + Math.cos(GATE17.rotY) * GATE17.ringDist }

export type FinalStationId = 17 | 18 | 19

export const FINAL_STATIONS: PrivacyStationDef[] = [
  { id: 17, num: 1, x: g17.x, z: g17.z, ringR: 1.9, color: '#ffc83d', name: 'Портата с паролата', label: 'Мисия 1: Портата с паролата', signY: 7.8, signScale: 1.2, signX: GATE17.x + 1.2, signZ: GATE17.z },
  { id: 18, num: 2, x: MAZE_ENTRANCE.x, z: MAZE_ENTRANCE.z + 3.4, ringR: 1.9, color: '#3ddc9a', name: 'Лабиринтът на измамите', label: 'Мисия 2: Лабиринтът на измамите', signY: 5.4, signScale: 1.15, signX: MAZE_ENTRANCE.x, signZ: MAZE_ENTRANCE.z - 0.4 },
  { id: 19, num: 3, x: ARENA.x, z: ARENA.z, ringR: 3.0, color: '#c05bff', name: 'Битката с Глич', label: 'Мисия 3: Битката с Глич', signY: 6.6, signScale: 1.25 },
]

/** Sky behind the arena as seen from the spawn: centre of the victory fireworks. */
export const FIREWORKS_F = { x: 0, y: 16, z: -24 }
export const GLITCH_POS = { x: ARENA.x, z: ARENA.z, y: 2.9 }
export const ROBOT_POS_F = { x: -5.2, z: 8.6 }
/** "Back to lobby" gate behind the spawn; local +Z faces -Z. */
export const LOBBY_GATE_F = { x: 0, z: 17.6, rotY: Math.PI, talkZ: 15.9 }
/** Golden victory portal in the east wall; local +Z faces -X. */
export const VICTORY_PORTAL = { x: 21.2, z: 7.4, rotY: -Math.PI / 2, talkX: 19.4 }

/** Flat paved discs: [x, z, r]. */
export const PADS_F: { x: number; z: number; r: number }[] = [
  { x: FINAL_STATIONS[0].x, z: FINAL_STATIONS[0].z, r: 3.1 },
  { x: FINAL_STATIONS[1].x, z: FINAL_STATIONS[1].z, r: 3.1 },
  { x: ROBOT_POS_F.x, z: ROBOT_POS_F.z, r: 1.7 },
  { x: LOBBY_GATE_F.x, z: 16.3, r: 2.4 },
  { x: VICTORY_PORTAL.talkX, z: VICTORY_PORTAL.z, r: 2.3 },
]

/** Red carpet from the lobby gate to the arena. */
export const CARPET = { x: 0, w: 3.0, z0: 2.5, z1: 16.2 }

/** Lawns (rounded rectangles) inside the courtyard. */
export const LAWNS: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: -21.2, x1: -8.6, z0: -17.2, z1: -8.0 },
  { x0: -21.2, x1: -8.6, z0: 4.2, z1: 16.6 },
  { x0: 5.6, x1: 16.4, z0: 10.0, z1: 16.6 },
  { x0: MAZE.x0 - 0.9, x1: 21.3, z0: -17.2, z1: MAZE.z0 + MAZE.rows * MAZE.cell + 0.9 },
]

// ---------------------------------------------------------------- hedge maze

/** Open passages of the maze (a spanning tree of the 4 x 5 grid): [col, row, col, row]. */
export const MAZE_OPEN: [number, number, number, number][] = [
  [1, 4, 1, 3], [1, 3, 1, 2], [1, 2, 2, 2], [2, 2, 2, 1], [2, 1, 2, 0],
  [1, 3, 0, 3], [0, 3, 0, 4], [0, 3, 0, 2], [0, 2, 0, 1], [0, 1, 0, 0], [0, 1, 1, 1], [1, 1, 1, 0],
  [2, 2, 3, 2], [3, 2, 3, 3], [3, 3, 3, 4], [3, 3, 2, 3], [2, 3, 2, 4], [3, 2, 3, 1], [3, 1, 3, 0],
]
const isOpen = (c1: number, r1: number, c2: number, r2: number) =>
  MAZE_OPEN.some(([a, b, c, d]) => (a === c1 && b === r1 && c === c2 && d === r2) || (a === c2 && b === r2 && c === c1 && d === r1))

export interface HedgeSeg {
  x: number
  z: number
  rotY: number
  tall: boolean
}
/** Hedge pieces (one per grid edge, 2.4 m long). The outer ring is taller. */
export function mazeSegments(): HedgeSeg[] {
  const out: HedgeSeg[] = []
  const { x0, z0, cell, cols, rows } = MAZE
  // horizontal edges (along X) on grid lines i = 0..rows
  for (let i = 0; i <= rows; i++) {
    for (let c = 0; c < cols; c++) {
      const outer = i === 0 || i === rows
      if (i === rows && c === 1) continue // entrance
      if (!outer && isOpen(c, i - 1, c, i)) continue
      out.push({ x: x0 + (c + 0.5) * cell, z: z0 + i * cell, rotY: 0, tall: outer })
    }
  }
  // vertical edges (along Z) on grid lines j = 0..cols
  for (let j = 0; j <= cols; j++) {
    for (let r = 0; r < rows; r++) {
      const outer = j === 0 || j === cols
      if (!outer && isOpen(j - 1, r, j, r)) continue
      out.push({ x: x0 + j * cell, z: z0 + (r + 0.5) * cell, rotY: Math.PI / 2, tall: outer })
    }
  }
  return out
}
/** Goal of the maze (decor pedestal), cell (2, 0). */
export const MAZE_GOAL = { x: MAZE.x0 + 2.5 * MAZE.cell, z: MAZE.z0 + 0.5 * MAZE.cell }

// ---------------------------------------------------------------- scenery

/** Trees: [x, z, scale, kind]. */
export const TREES_F: [number, number, number, 'round' | 'pine'][] = [
  [-19.6, -15.2, 1.3, 'round'],
  [-10.6, -15.6, 1.1, 'pine'],
  [-19.8, 6.2, 1.2, 'pine'],
  [-19.4, 14.6, 1.35, 'round'],
  [-10.2, 14.8, 1.1, 'round'],
  [15.0, 14.8, 1.2, 'pine'],
  [7.2, 15.2, 1.0, 'round'],
]
export const BUSHES_F: [number, number, number][] = [
  [-15.0, -15.4, 1.0],
  [-20.4, -10.0, 0.9],
  [-9.4, -9.2, 0.9],
  [-14.8, 15.6, 1.0],
  [-20.4, 10.4, 0.9],
  [-9.8, 6.0, 0.8],
  [11.6, 15.6, 0.95],
  [6.6, 11.2, 0.8],
  [16.0, 11.2, 0.8],
  [20.4, -6.0, 0.8],
]
export const FLOWER_SPOTS_F: [number, number][] = [
  [-17.2, -12.6],
  [-13.0, -10.2],
  [-12.4, 8.4],
  [-17.0, 10.6],
  [-16.4, 13.2],
  [9.6, 13.0],
  [13.2, 12.0],
  [20.2, -2.2],
]
/** Flower pots: [x, z, variant]. */
export const POTS_F: [number, number, number][] = [
  [-4.4, 16.6, 0],
  [4.4, 16.6, 1],
  [-3.6, -16.6, 2],
  [3.6, -16.6, 0],
  [-16.0, 1.4, 1],
  [-16.0, -7.0, 2],
  [9.0, 4.0, 0],
  [-9.0, 2.0, 1],
  [9.4, -9.4, 2],
  [20.4, 15.8, 1],
  [-21.0, 17.0, 0],
  [-8.0, -16.6, 1],
  [8.0, -16.6, 2],
]
export const BENCHES_F: { x: number; z: number; rotY: number }[] = [
  { x: -11.4, z: 3.6, rotY: Math.PI },
  { x: 11.4, z: 3.6, rotY: Math.PI },
  { x: -10.0, z: -13.6, rotY: Math.PI / 2 },
  { x: -14.4, z: 12.0, rotY: 0 },
  { x: 10.4, z: 12.6, rotY: 0 },
]
/** Braziers: [x, z]. Four around the arena. */
export const BRAZIERS_F: [number, number][] = [
  [-9.4, -10.2],
  [9.4, -10.2],
  [-6.4, 2.2],
  [6.4, 2.2],
]
/** Wall torches: [x, y, z, rotY]; (x, z) is on the wall face, rotY points into the courtyard. */
export const TORCHES_F: [number, number, number, number][] = [
  [-16.0, 3.6, COURT_F.zN, 0],
  [-8.0, 3.6, COURT_F.zN, 0],
  [8.0, 3.6, COURT_F.zN, 0],
  [16.0, 3.6, COURT_F.zN, 0],
  [-COURT_F.x, 3.6, 9.0, Math.PI / 2],
  [-COURT_F.x, 3.6, -12.6, Math.PI / 2],
  [COURT_F.x, 3.6, -2.0, -Math.PI / 2],
  [COURT_F.x, 3.6, -11.0, -Math.PI / 2],
  [COURT_F.x, 3.6, 15.2, -Math.PI / 2],
  [-6.4, 3.4, COURT_F.zS, Math.PI],
  [6.4, 3.4, COURT_F.zS, Math.PI],
]
/** Golden wall banners: [x, y, z, rotY, scale]; (x, z) is on the wall face, y = top of the cloth. */
export const BANNERS_F: [number, number, number, number, number][] = [
  [-12.0, 8.2, COURT_F.zN, 0, 1.15],
  [-4.6, 8.2, COURT_F.zN, 0, 1.15],
  [4.6, 8.2, COURT_F.zN, 0, 1.15],
  [12.0, 8.2, COURT_F.zN, 0, 1.15],
  [-COURT_F.x, 6.4, 12.4, Math.PI / 2, 1.0],
  [-COURT_F.x, 6.4, -15.4, Math.PI / 2, 1.0],
  [COURT_F.x, 6.4, -6.4, -Math.PI / 2, 1.0],
  [COURT_F.x, 6.4, -14.6, -Math.PI / 2, 1.0],
  [-12.0, 5.6, COURT_F.zS, Math.PI, 0.9],
  [12.0, 5.6, COURT_F.zS, Math.PI, 0.9],
]
/** Free-standing banner poles: [x, z, height]. */
export const POLES_F: [number, number, number][] = [
  [-3.2, 1.4, 6.0],
  [3.2, 1.4, 6.0],
  [-2.6, 15.0, 5.4],
  [2.6, 15.0, 5.4],
]

// ---------------------------------------------------------------- collision

const hedgeC = (x: number, z: number, rotY: number, len: number, r: number): Circle[] => {
  const n = Math.max(2, Math.round(len / (r * 1.7)))
  return Array.from({ length: n + 1 }, (_, i) => ({ ...toWorld(x, z, rotY, -len / 2 + (len * i) / n, 0), r }))
}

export const OBSTACLES_F: Circle[] = [
  ...FINAL.obstacles,
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ x: sx * 20.4, z: sz * 17.0, r: 2.1 }))),
  ...BRAZIERS_F.map(([x, z]) => ({ x, z, r: 0.6 })),
  ...BENCHES_F.map((b) => ({ x: b.x, z: b.z, r: 1.0 })),
  ...TREES_F.map(([x, z]) => ({ x, z, r: 0.45 })),
  ...BUSHES_F.map(([x, z, s]) => ({ x, z, r: 0.5 * s })),
  ...POTS_F.map(([x, z]) => ({ x, z, r: 0.42 })),
  ...POLES_F.map(([x, z]) => ({ x, z, r: 0.3 })),
  { x: MAZE_GOAL.x, z: MAZE_GOAL.z, r: 0.7 },
  { x: MAZE_ENTRANCE.x - 1.35, z: MAZE_ENTRANCE.z, r: 0.45 },
  { x: MAZE_ENTRANCE.x + 1.35, z: MAZE_ENTRANCE.z, r: 0.45 },
  ...mazeSegments().flatMap((h) => hedgeC(h.x, h.z, h.rotY, MAZE.cell, 0.55)),
]

export const finalWorld: World = rectWorld({
  spawn: { x: SPAWN_F.x, z: SPAWN_F.z, heading: Math.PI },
  walk: WALK_F,
  ground: 0,
  cam: CAM_F,
  obstacles: OBSTACLES_F,
})

// ---------------------------------------------------------------- robot script

const STAGE6: (17 | 18 | 19)[] = [17, 18, 19]
const HINTS_F: Record<number, string> = {
  17: 'Голямата порта с катинара отляво е за Мисия 1: Портата с паролата. Покажи какво знаеш за паролите!',
  18: 'Лабиринтът от храсти вдясно е за Мисия 2: Лабиринтът на измамите. Внимавай, всичко изглежда еднакво!',
  19: 'Арената в средата е за Мисия 3: Битката с Глич. Използвай всичко, което научи!',
}

/** Why mission 19 (Glitch) is still closed, or null when it may open. Missions 17 and 18 are never locked. */
export function finalMissionLock(id: number, done: Progress['missions']): string | null {
  if (id !== 19 || done[19]) return null
  const m17 = !done[17]
  const m18 = !done[18]
  if (m17 && m18) return 'Първо мини Мисия 1 и Мисия 2!'
  if (m17) return 'Първо мини Мисия 1!'
  if (m18) return 'Първо мини Мисия 2!'
  return null
}

/** Robot script for the Citadel (02b section 4.3). `gf` = the player is a girl (feminine forms). */
export function robotLinesF(done: Progress['missions'], gf: boolean, phase: 'play' | 'ending' | 'won'): string[] {
  if (phase === 'won') {
    return [
      gf ? 'Ти си истинска Кибер героиня! 🏆' : 'Ти си истински Кибер герой! 🏆',
      'Глич се разпиля на безобидни пикселчета — мрежата е в безопасност!',
      'Златният портал вдясно те връща в лобито. Натисни E до него!',
    ]
  }
  if (phase === 'ending') return ['Браво! Глич губи сили — гледай!']
  const next = STAGE6.find((i) => !done[i]) ?? 19
  const greet = gf
    ? 'Това е последното предизвикателство! Глич е събрал всички трикове. Готова ли си?'
    : 'Това е последното предизвикателство! Глич е събрал всички трикове. Готов ли си?'
  const started = STAGE6.some((i) => done[i])
  if (!started) return [greet, HINTS_F[next]]
  return [HINTS_F[next], done[19] ? 'Глич е победен, но още не е изчезнал! Довърши последните изпитания!' : 'Глич обича да обърква. Спокойно, ти знаеш какво да правиш!']
}
