// Stage 5 "Пристанището на компаса" (scene "browsing"): a sandy rounded-rectangle island in an animated sea. Spawn at the
// front (+Z); the sea lies to the north (-Z) with a pier, the lighthouse is a far backdrop on a rocky point (02b section 3).
import type { Progress } from '../state/progress'
import { missionsOfStage } from '../state/progress'
import type { Circle, World } from './layout'
import { catmull, fwd, ringC } from './layoutKit'
import { BROWSING } from './phStages'
import { type PrivacyStationDef, toWorld } from './stationDef'

export const SILVER = '#dfe8f5'
export const SEA_BLUE = '#2a8fd8'

/** Rounded-rectangle sand island (the sea fills everything else). */
export const ISLAND = { cx: 0, cz: 4, hx: 27, hz: 21, r: 6 }
/** Signed distance (m, negative inside) from the island outline. Mirrored in the water shader. */
export function islandSdf(x: number, z: number) {
  const qx = Math.abs(x - ISLAND.cx) - (ISLAND.hx - ISLAND.r)
  const qz = Math.abs(z - ISLAND.cz) - (ISLAND.hz - ISLAND.r)
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLAND.r
}
/** Sand height as a function of the island sdf: flat inside, sloping under the water outside. */
export const sandHeight = (sd: number) => (sd <= 0 ? 0 : -1.8 * (1 - Math.exp(-sd * 0.22)))
export const WATER_Y = -0.18
/** Lighthouse rock (sea foam is drawn around it too). */
export const LIGHTHOUSE = { x: -22, z: -29, moundR: 8 }

export const WALK_B = { x: 21.2, zMin: -14.4, zMax: 17.0 }
export const PIER = { x: 0, halfW: 1.7, walkHalf: 1.45, z0: -13.0, z1: -25.6 }

export const SPAWN_B = { x: 0, z: 12.5, heading: Math.PI }
export const CAM_B = { x0: -24, x1: 24, z0: -27, z1: 19 }

export type BrowseStationId = 14 | 15 | 16

/** M14: compass / map table. Centre of the ring = centre of the table. */
export const COMPASS = { x: 0, z: -5.6, r: 1.25 }
/** M16: newsstand kiosk (west). Local +Z faces the ring. */
export const KIOSK = { x: -14.6, z: 2.0, rotY: 1.15, ringDist: 3.6, w: 4.6, d: 2.6 }
/** M15: lifeguard tower (east). */
export const TOWER = { x: 14.8, z: 2.0, rotY: -1.15, ringDist: 3.4 }

const kf = fwd(KIOSK.rotY, KIOSK.ringDist)
const tf = fwd(TOWER.rotY, TOWER.ringDist)

export const BROWSING_STATIONS: PrivacyStationDef[] = [
  { id: 14, num: 1, x: COMPASS.x, z: COMPASS.z, ringR: 2.3, color: '#4fb4ff', name: 'Компасът на търсенето', label: 'Мисия 1: Компасът на търсенето', signY: 4.2, signScale: 1.15 },
  { id: 15, num: 2, x: TOWER.x + tf.x, z: TOWER.z + tf.z, ringR: 1.35, color: '#ff5a4d', name: 'Спасителят', label: 'Мисия 2: Спасителят', signY: 8.0, signX: TOWER.x, signZ: TOWER.z },
  { id: 16, num: 3, x: KIOSK.x + kf.x, z: KIOSK.z + kf.z, ringR: 1.35, color: '#ffd23a', name: 'Истина или измислица?', label: 'Мисия 3: Истина или измислица?', signY: 5.4, signX: KIOSK.x, signZ: KIOSK.z },
]

export const ROBOT_POS_B = { x: -4.8, z: 8.4 }
/** The lifeguard NPC "Спасителя", next to the tower ring. */
export const LIFEGUARD_POS = { x: 10.1, z: 6.1 }
export const LIFEGUARD_LOOK = { x: 0, z: 9 }
/** Exit portal in the east edge; local +Z of the portal faces -X. */
export const EXIT_PORTAL_B = { x: 22.0, z: 7.5, rotY: -Math.PI / 2, talkX: 20.4 }
/** "Back to lobby" gate behind the spawn; local +Z faces -Z. */
export const LOBBY_GATE_B = { x: 0, z: 17.9, rotY: Math.PI, talkZ: 16.2 }
export const PLAZA_B = { x: 0, z: 2.0, r: 3.9 }

// ---------------------------------------------------------------- boardwalk paths + pads

const S14 = BROWSING_STATIONS[0]
const S15 = BROWSING_STATIONS[1]
const S16 = BROWSING_STATIONS[2]

export const PATHS_B: { pts: [number, number][]; w: number }[] = [
  { w: 3.2, pts: catmull([[0, 16.6], [0.7, 12.8], [-0.5, 8.8], [0.1, 5.4]], 0.55) },
  { w: 2.8, pts: catmull([[0, -1.2], [0, -3.0], [0, -4.4]], 0.55) },
  { w: 3.0, pts: catmull([[0, -8.0], [0, -11.0], [0, -14.0]], 0.55) },
  { w: 2.6, pts: catmull([[-3.4, 2.3], [-6.6, 2.9], [-9.6, 3.3], [S16.x, S16.z]], 0.55) },
  { w: 2.6, pts: catmull([[3.4, 2.3], [6.6, 2.9], [9.6, 3.1], [S15.x, S15.z]], 0.55) },
  { w: 2.6, pts: catmull([[0.4, 9.4], [5.0, 10.4], [10.5, 10.0], [16.0, 9.2], [EXIT_PORTAL_B.talkX, EXIT_PORTAL_B.z]], 0.55) },
]

export const PADS_B: { x: number; z: number; r: number; plaza?: boolean }[] = [
  { x: PLAZA_B.x, z: PLAZA_B.z, r: PLAZA_B.r, plaza: true },
  { x: S14.x, z: S14.z, r: 3.1 },
  { x: S15.x, z: S15.z, r: 2.4 },
  { x: S16.x, z: S16.z, r: 2.4 },
  { x: LOBBY_GATE_B.x, z: 16.4, r: 2.3 },
  { x: EXIT_PORTAL_B.talkX, z: EXIT_PORTAL_B.z, r: 2.2 },
]

// ---------------------------------------------------------------- beach huts, umbrellas, chairs

export interface HutSpec {
  x: number
  z: number
  rotY: number
  wall: string
  roof: string
}
const PI = Math.PI
export const HUTS: HutSpec[] = [
  { x: -19.0, z: 10.6, rotY: PI / 2, wall: '#ff7a6b', roof: '#fff3df' },
  { x: -19.6, z: -6.4, rotY: PI / 2, wall: '#5ed0c0', roof: '#ff7a6b' },
  { x: 19.4, z: -6.6, rotY: -PI / 2, wall: '#ffd23a', roof: '#2a8fd8' },
  { x: -12.5, z: -11.8, rotY: 0.15, wall: '#6db6ff', roof: '#fff3df' },
  { x: 12.8, z: -11.6, rotY: -0.15, wall: '#ff9fc4', roof: '#2aa7a0' },
  { x: 19.2, z: 15.0, rotY: -PI / 2, wall: '#9be66a', roof: '#e8344f' },
]

/** Umbrella + deck-chair clusters: [x, z, variant 0..2]. */
export const BEACH_SPOTS: [number, number, number][] = [
  [-5.6, -10.2, 0],
  [5.6, -10.4, 1],
  [-9.0, 13.6, 2],
  [9.4, 14.6, 0],
]

// ---------------------------------------------------------------- palms, banners, lamps, benches

/** Palm trees: [x, z, scale]. */
export const PALMS: [number, number, number][] = [
  [-20.6, -12.0, 1.2],
  [20.6, -12.4, 1.1],
  [-21.0, 16.0, 1.15],
  [21.0, 16.8, 1.2],
  [-9.0, 16.4, 1.0],
  [9.0, 16.6, 1.05],
  [-10.0, -2.0, 1.1],
  [10.2, -2.2, 1.0],
  [-4.6, -12.8, 1.15],
  [4.6, -12.8, 1.1],
  [-17.0, -14.0, 1.2],
  [17.0, -14.2, 1.15],
  [-16.5, -3.8, 1.0],
  [-23.6, -4.0, 1.3],
  [23.8, -3.0, 1.35],
  [-24.0, 12.0, 1.3],
  [24.0, 14.0, 1.25],
  [-23.0, -12.0, 1.4],
  [23.0, -11.0, 1.3],
]
/** Banner poles: [x, z, height, 's' silver | 'b' blue]. */
export const BANNERS_B: [number, number, number, 's' | 'b'][] = [
  [-7.6, 15.6, 6.4, 's'],
  [7.6, 15.6, 6.4, 'b'],
  [-21.0, -1.0, 6.2, 'b'],
  [21.0, -1.0, 6.2, 's'],
  [-6.2, -14.0, 6.8, 's'],
  [6.2, -14.0, 6.8, 'b'],
]
export const LAMPS_B: [number, number][] = [
  [-5.6, 11.0],
  [5.6, 11.0],
  [-6.2, 2.0],
  [6.2, 2.0],
  [-2.6, -8.4],
  [2.6, -8.4],
  [-10.0, 6.6],
  [10.0, 14.0],
]
export const BENCHES_B: { x: number; z: number; rotY?: number }[] = [
  { x: -8.6, z: -0.8 },
  { x: 8.6, z: -0.8 },
  { x: -16.6, z: -12.8, rotY: PI },
  { x: 16.6, z: -12.8, rotY: PI },
]
/** Decor buoys on the sand: [x, z]. */
export const SAND_BUOYS: [number, number][] = [
  [-17.2, -9.6],
  [14.8, -10.2],
  [-16.8, 12.0],
]
export const ROCKS_SAND: [number, number, number][] = [
  [-24.6, -14.0, 1.1],
  [-25.8, -6.0, 0.8],
  [24.2, -14.6, 1.3],
  [25.4, -8.0, 0.9],
  [-25.0, 18.0, 1.0],
  [25.6, 20.0, 1.1],
]

// ---------------------------------------------------------------- water decor

export interface BoatSpec {
  x: number
  z: number
  rotY: number
  hull: string
  sail: string
  s: number
  moored: boolean
  ph: number
}
export const BOATS: BoatSpec[] = [
  { x: 3.4, z: -21.2, rotY: 0.05, hull: '#e8344f', sail: '#ffffff', s: 1, moored: true, ph: 0 },
  { x: -3.5, z: -23.4, rotY: -0.06, hull: '#ffffff', sail: '#2a8fd8', s: 1.05, moored: true, ph: 1.7 },
  { x: 3.6, z: -26.4, rotY: 0.08, hull: '#ffd23a', sail: '#ff7a6b', s: 0.95, moored: true, ph: 3.1 },
  { x: -15, z: -31, rotY: 0.7, hull: '#2a8fd8', sail: '#ffffff', s: 1.5, moored: false, ph: 0.6 },
  { x: 17, z: -34, rotY: -0.9, hull: '#ffffff', sail: '#e8344f', s: 1.6, moored: false, ph: 2.3 },
  { x: 36, z: -9, rotY: 1.9, hull: '#2aa7a0', sail: '#fff3df', s: 1.4, moored: false, ph: 4.2 },
]
/** Floating buoys: [x, z]. The last five are the swim-line along the north shore. */
export const SEA_BUOYS: [number, number][] = [
  [-8, -22],
  [8.6, -21.5],
  [12, -27],
  [-3, -30],
  [20, -24],
  [31, -4],
  [-31, 14],
  [-30, -12],
  [-19, -21],
  [-16.4, -21.4],
  [-13.8, -21.8],
  [-11.2, -22],
  [-8.6, -22.3],
]

// ---------------------------------------------------------------- collision

const kioskRow = (dz: number): Circle[] => {
  const n = Math.max(2, Math.round(KIOSK.w / (0.85 * 1.5)))
  return Array.from({ length: n + 1 }, (_, i) => {
    const dx = -KIOSK.w / 2 + 0.85 * 0.6 + ((KIOSK.w - 0.85 * 1.2) * i) / n
    return { ...toWorld(KIOSK.x, KIOSK.z, KIOSK.rotY, dx, dz), r: 0.85 }
  })
}

const inWalk = (x: number, z: number) => Math.abs(x) < 21.8 && z > -15 && z < 18.5

export const OBSTACLES_B: Circle[] = [
  // Poly Haven beach barrels/crates (the pier props lie beyond the walk box and are listed explicitly below)
  ...BROWSING.obstacles,
  // centres at x = ±1.45 keep push-out pointing inward; radii grow by the shift from the prop centre (x = ±1.1, 1.0)
  { x: 1.45, z: -17.6, r: 0.5 * 1.05 + 0.35 },
  { x: -1.45, z: -19.6, r: 0.6 + 0.35 },
  { x: -1.45, z: -22.2, r: 0.5 + 0.35 },
  { x: 1.45, z: -23.4, r: 0.6 * 0.85 + 0.45 },
  { x: COMPASS.x, z: COMPASS.z, r: COMPASS.r + 0.1 },
  { x: -2.9, z: COMPASS.z - 1.2, r: 0.35 }, // ship wheel post
  ...kioskRow(0),
  ...kioskRow(-0.6),
  ...ringC(TOWER.x, TOWER.z, 0.95, 4, 0.42),
  { x: LIFEGUARD_POS.x, z: LIFEGUARD_POS.z, r: 0.5 },
  ...HUTS.map((h) => ({ x: h.x, z: h.z, r: 1.45 })),
  ...BEACH_SPOTS.flatMap(([x, z]) => [
    { x, z, r: 0.35 },
    { x: x - 1.0, z: z + 1.0, r: 0.5 },
    { x: x + 1.0, z: z + 1.0, r: 0.5 },
  ]),
  ...PALMS.filter(([x, z]) => inWalk(x, z)).map(([x, z]) => ({ x, z, r: 0.4 })),
  ...BANNERS_B.filter(([x, z]) => inWalk(x, z)).map(([x, z]) => ({ x, z, r: 0.3 })),
  ...LAMPS_B.map(([x, z]) => ({ x, z, r: 0.35 })),
  ...BENCHES_B.map((b) => ({ x: b.x, z: b.z, r: 1.0 })),
  ...SAND_BUOYS.map(([x, z]) => ({ x, z, r: 0.38 })),
]

export const browsingWorld: World = {
  spawn: SPAWN_B,
  obstacles: OBSTACLES_B,
  clamp: (p, margin) => {
    p.x = Math.max(-WALK_B.x + margin, Math.min(WALK_B.x - margin, p.x))
    p.z = Math.min(WALK_B.zMax - margin, p.z)
    const edge = WALK_B.zMin + margin
    if (p.z < edge) {
      if (Math.abs(p.x) <= PIER.walkHalf) {
        // on the pier: stay on the planks, stop at its end
        p.z = Math.max(p.z, PIER.z1 + 0.4 + margin)
      } else if (p.z < edge - 0.5) {
        p.x = Math.max(-PIER.walkHalf, Math.min(PIER.walkHalf, p.x))
      } else {
        p.z = edge
      }
    }
    return p
  },
  groundHeight: () => 0,
  clampCamera: (v) => {
    v.x = Math.max(CAM_B.x0, Math.min(CAM_B.x1, v.x))
    v.z = Math.max(CAM_B.z0, Math.min(CAM_B.z1, v.z))
  },
}

// ---------------------------------------------------------------- robot script

const STAGE5 = missionsOfStage(5)
const TIP_1 = 'Ако нещо те разстрои онлайн, затвори го и кажи на възрастен!'
const TIP_2 = 'Преди да повярваш на нещо, провери го на втори сайт!'

/** Robot script for the Harbour (02b section 3.3). `gf` picks the masculine/feminine form. */
export function robotLinesB(done: Progress['missions'], gf: (m: string, f: string) => string): string[] {
  const greet = gf(
    'Добре дошъл на пристанището! Тук ще се научим да сърфираме безопасно в интернет!',
    'Добре дошла на пристанището! Тук ще се научим да сърфираме безопасно в интернет!',
  )
  const next = STAGE5.find((i) => !done[i])
  if (next === undefined) return ['Супер! Вече си капитан на безопасния интернет!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
  const hints: Record<number, string> = {
    14: 'Голямата маса с компас отзад е за Мисия 1: Компасът на търсенето. Научи се да търсиш безопасно!',
    15: 'Спасителната кула вдясно е за Мисия 2: Спасителят. Той знае какво да правиш, когато нещо те разстрои!',
    16: 'Павилионът с вестници вляво е за Мисия 3: Истина или измислица? Кое е вярно?',
  }
  const started = STAGE5.some((i) => done[i])
  return started ? [hints[next], TIP_1, TIP_2] : [greet, hints[next], TIP_1]
}
