// Stage 4 "Панаирът" (scene "scams"): a ~44 x 36 m fairground. Spawn at the front (+Z), the merchant's tent at the
// back (-Z), the Ferris wheel far behind as a non-enterable backdrop. Shared by rendering, collision and the minimap.
// Spacing rule (REFINE_SPEC section 10): stations >= 9 m apart and >= 8 m from the spawn.
import { rng } from '../game/geo'
import { type Circle, rectWorld, type World } from './layout'
import { catmull, fwd, ringC } from './layoutKit'
import { SCAMS } from './phStages'
import type { HouseSpec, TreeSpec, Tuft } from './scenery'
import { type PrivacyStationDef, toWorld } from './stationDef'

export const ORANGE = '#ff8a1f'
export const FAIR = { x0: -22, x1: 22, z0: -18, z1: 18 }
export const WALK_S = { x: 21.2, zMin: -17.0, zMax: 17.0 }
export const SPAWN_S = { x: 0, z: 12.5, heading: Math.PI }
export const CAM_S = { x: 22.4, zMin: -18.4, zMax: 18.3 }

/** M11: arcade booth with the pop-up screen (left). Local +Z faces the ring. */
export const ARCADE = { x: -14.6, z: -5.4, rotY: 0.95, ringDist: 3.7, w: 5.2 }
/** M13: shop booth with two screens (right). */
export const SHOP = { x: 14.6, z: -5.4, rotY: -0.95, ringDist: 3.7, w: 6.6 }
/** M12: the merchant's tent (centre back). */
export const TENT = { x: 0, z: -10.8, rotY: 0, w: 6.6, d: 4.8 }
export const MERCHANT_POS = { x: 3.0, z: -6.4 }
export const MERCHANT_LOOK = { x: 0, z: 2 }

const af = fwd(ARCADE.rotY, ARCADE.ringDist)
const sf = fwd(SHOP.rotY, SHOP.ringDist)

export const SCAM_STATIONS: PrivacyStationDef[] = [
  { id: 11, num: 1, x: ARCADE.x + af.x, z: ARCADE.z + af.z, ringR: 1.35, color: '#ff8a1f', name: 'Изскачащите прозорци', label: 'Мисия 1: Изскачащите прозорци', signY: 6.2, signX: ARCADE.x, signZ: ARCADE.z },
  { id: 12, num: 2, x: 0, z: -5.2, ringR: 1.4, color: '#b45cff', name: 'Търговецът', label: 'Мисия 2: Търговецът', signY: 8.4, signX: TENT.x, signZ: TENT.z, signScale: 1.5 },
  { id: 13, num: 3, x: SHOP.x + sf.x, z: SHOP.z + sf.z, ringR: 1.35, color: '#ff6a3d', name: 'Истинският сайт', label: 'Мисия 3: Истинският сайт', signY: 6.2, signX: SHOP.x, signZ: SHOP.z },
]

export const ROBOT_POS_S = { x: -4.8, z: 8.2 }
/** Exit portal in the right fence; local +Z of the portal faces -X. */
export const EXIT_PORTAL_S = { x: 22.0, z: 7.5, rotY: -Math.PI / 2, talkX: 20.4 }
/** "Back to lobby" gate behind the spawn; local +Z faces -Z. */
export const LOBBY_GATE_S = { x: 0, z: 17.9, rotY: Math.PI, talkZ: 16.2 }
export const PLAZA = { x: 0, z: 1.6, r: 4.4 }
export const FERRIS = { x: 17.5, y: 13.4, z: -34, r: 11.2 }

// ---------------------------------------------------------------- paths + pads

const S11 = SCAM_STATIONS[0]
const S12 = SCAM_STATIONS[1]
const S13 = SCAM_STATIONS[2]

export const PATHS: { pts: [number, number][]; w: number }[] = [
  { w: 3.0, pts: catmull([[0, 16.4], [0.8, 12.6], [-0.7, 8.6], [0.3, 5.0]], 0.55) },
  { w: 2.8, pts: catmull([[0, -1.0], [0.3, -3.0], [0, S12.z]], 0.55) },
  { w: 2.6, pts: catmull([[-3.6, 0.6], [-6.8, -0.3], [-9.4, -1.8], [S11.x, S11.z]], 0.55) },
  { w: 2.6, pts: catmull([[3.6, 0.6], [6.8, -0.3], [9.4, -1.8], [S13.x, S13.z]], 0.55) },
  { w: 2.6, pts: catmull([[3.6, 2.8], [9.0, 3.8], [14.5, 5.6], [18.6, 7.2], [EXIT_PORTAL_S.talkX, EXIT_PORTAL_S.z]], 0.55) },
  // side stalls: popcorn + candy (west), balloons (east)
  { w: 2.2, pts: catmull([[-4.0, 3.4], [-9.5, 5.6], [-14.5, 6.8], [-17.0, 6.5]], 0.55) },
  { w: 2.2, pts: catmull([[-9.5, 5.6], [-12.8, 10.0], [-17.0, 12.5]], 0.55) },
  { w: 2.2, pts: catmull([[9.0, 3.8], [12.5, 9.0], [17.0, 14.5]], 0.55) },
  // ring-toss stalls
  { w: 2.0, pts: catmull([[-7.0, -0.2], [-11.5, 0.9], [-17.0, 0.5]], 0.55) },
  { w: 2.0, pts: catmull([[7.0, -0.2], [11.5, 0.9], [17.0, 0.5]], 0.55) },
]

export const PADS: { x: number; z: number; r: number; plaza?: boolean }[] = [
  { x: PLAZA.x, z: PLAZA.z, r: PLAZA.r, plaza: true },
  { x: S11.x, z: S11.z, r: 2.4 },
  { x: S12.x, z: S12.z, r: 2.4 },
  { x: S13.x, z: S13.z, r: 2.4 },
  { x: LOBBY_GATE_S.x, z: 16.4, r: 2.3 },
  { x: EXIT_PORTAL_S.talkX, z: EXIT_PORTAL_S.z, r: 2.2 },
]

// ---------------------------------------------------------------- decor tents and booths

export interface RoundTentSpec {
  x: number
  z: number
  r: number
  h: number
  rotY: number
  a: string
  b: string
}
export const ROUND_TENTS: RoundTentSpec[] = [
  { x: -17.6, z: -12.6, r: 2.9, h: 2.3, rotY: 0.3, a: '#ff8a1f', b: '#fff6e6' },
  { x: 17.4, z: -13.4, r: 2.9, h: 2.3, rotY: 0.8, a: '#e8344f', b: '#ffd23a' },
  { x: -8.2, z: -14.6, r: 2.4, h: 2.1, rotY: 1.5, a: '#ffd23a', b: '#fff6e6' },
  { x: 8.4, z: -14.8, r: 2.4, h: 2.1, rotY: 0.1, a: '#e8344f', b: '#fff6e6' },
]

export type BoothKind = 'popcorn' | 'candy' | 'balloons' | 'rings'
export interface BoothSpec {
  kind: BoothKind
  x: number
  z: number
  rotY: number
  a: string
  b: string
  w: number
  d: number
}
export const BOOTHS: BoothSpec[] = [
  { kind: 'popcorn', x: -19.4, z: 6.6, rotY: Math.PI / 2, a: '#e8344f', b: '#fff6e6', w: 4.2, d: 2.4 },
  { kind: 'candy', x: -19.4, z: 12.6, rotY: Math.PI / 2, a: '#ff6fb5', b: '#fff6e6', w: 4.2, d: 2.4 },
  { kind: 'rings', x: -19.4, z: 0.6, rotY: Math.PI / 2, a: '#ffd23a', b: '#ff8a1f', w: 4.2, d: 2.4 },
  { kind: 'rings', x: 19.6, z: 0.6, rotY: -Math.PI / 2, a: '#ff8a1f', b: '#fff6e6', w: 4.2, d: 2.4 },
  { kind: 'balloons', x: 19.6, z: 14.6, rotY: -Math.PI / 2, a: '#2aa8ff', b: '#fff6e6', w: 4.2, d: 2.4 },
]

/** [x, z, height] of the light poles. */
export const POLES: [number, number, number][] = (() => {
  const ring: [number, number, number][] = [-36, 36, -105, -145, 145].map((a) => {
    const rad = (a * Math.PI) / 180
    return [Math.sin(rad) * 7.2 + PLAZA.x, PLAZA.z - Math.cos(rad) * 7.2, 5.2]
  })
  ring.push([5.0, 5.2, 5.2]) // kept inside ~25 deg of the spawn view so it never crosses the M1/M3 signs
  ring[2] = [-4.6, 3.4, 5.2]
  return [
    ...ring, // 0..5
    [-9.5, 12.4, 4.8], // 6 F1
    [9.5, 12.4, 4.8], // 7 F2
    [-13.8, 6.2, 4.6], // 8 Q1
    [13.8, 6.2, 4.6], // 9 Q2
    [-9.2, -8.8, 4.8], // 10 Q3
    [9.2, -8.8, 4.8], // 11 Q4
    [-6.4, -16.2, 5.0], // 12
    [6.4, -16.2, 5.0], // 13
  ]
})()

/** Strands between poles: [poleA, poleB, sag, kind]. Ring order: 2(-105) 3(-145) 4(145) 5(88) 1(36) 0(-36). */
export const STRANDS: [number, number, number, 'lights' | 'flags'][] = [
  [2, 3, 0.5, 'lights'],
  [3, 4, 0.6, 'lights'],
  [4, 5, 0.5, 'lights'],
  [5, 1, 0.5, 'flags'],
  [1, 0, 0.5, 'lights'],
  [0, 2, 0.5, 'flags'],
  [3, 6, 0.55, 'lights'],
  [4, 7, 0.55, 'lights'],
  [2, 8, 0.55, 'lights'],
  [5, 9, 0.55, 'lights'],
  [0, 10, 0.55, 'lights'],
  [1, 11, 0.55, 'lights'],
  [10, 12, 0.5, 'flags'],
  [11, 13, 0.5, 'flags'],
  [12, 13, 0.8, 'lights'],
]

/** Balloon clusters: [x, z, count]. */
export const BALLOON_SPOTS: [number, number, number][] = [
  [17.6, 12.4, 6],
  [17.8, 16.4, 4],
  [-17.8, 10.0, 5],
  [-2.1, 1.6, 4],
  [2.1, 1.6, 4],
  [-12.4, 8.2, 3],
  [12.4, 11.4, 3],
  [-12.4, -9.6, 4],
  [12.2, -9.8, 4],
  [-5.6, 15.4, 4],
  [5.6, 15.4, 4],
]

/** Benches face the origin: rotY is spelled out (= atan2(-x, -z), the PhBench default) so renderers never guess. */
export const BENCHES_S: { x: number; z: number; rotY: number }[] = [
  [-6.6, 6.2],
  [6.6, 6.2],
  [-7.4, -7.2],
  [7.4, -7.2],
  [12.8, 11.0],
].map(([x, z]) => ({ x, z, rotY: Math.atan2(-x, -z) }))
export const LAMPS_S: [number, number][] = [
  [-2.2, 10.4],
  [2.2, 10.4],
  [-2.7, 6.6],
  [2.7, 6.6],
  [-8.4, -4.4],
  [8.4, -4.4],
  [-3.4, -6.4],
  [5.2, -8.4],
  [17.4, 4.0],
  [17.4, 11.0],
  [-16.0, 9.4],
  [-12.4, 3.4],
  [12.4, 3.4],
]
/** Orange banner poles: [x, z, height] */
export const BANNERS_S: [number, number, number][] = [
  [-7.6, 16.2, 6.4],
  [7.6, 16.2, 6.4],
  [-12.6, -16.4, 7.0],
  [12.6, -16.4, 7.0],
  [-21.0, -7.0, 6.2],
  [21.0, -7.0, 6.2],
]
export const BUSHES_S: [number, number, number][] = [
  [-21.0, 16.6, 1.0],
  [21.0, 16.6, 1.0],
  [-21.0, -16.6, 1.1],
  [21.0, -16.6, 1.1],
  [-9.8, 15.6, 0.9],
  [9.8, 15.6, 0.9],
  [-20.6, 9.6, 0.8],
  [-20.6, 3.8, 0.8],
  [20.8, -3.6, 0.9],
  [20.8, 17.0, 0.9],
  [-4.4, -17.0, 0.9],
  [4.4, -17.0, 0.9],
  [-19.8, -8.4, 0.9],
  [19.8, -8.8, 0.9],
  [-22.6, 0, 1.3],
  [22.6, -2, 1.3],
]
export const TREES_S: [number, number, number, 'round' | 'pine'][] = [
  [-20.0, 15.6, 1.3, 'round'],
  [20.2, -16.0, 1.3, 'pine'],
  [-20.6, -17.0, 1.4, 'round'],
  [-25.0, 8.0, 1.8, 'round'],
  [-25.5, -6.0, 1.9, 'pine'],
  [25.0, 3.0, 1.8, 'round'],
  [25.4, -9.0, 1.9, 'pine'],
  [25.0, 15.0, 1.7, 'round'],
  [-24.5, 20.0, 1.7, 'pine'],
  [-14.0, -21.0, 1.9, 'round'],
  [-2.0, -22.0, 1.7, 'pine'],
  [4.0, -21.5, 1.8, 'round'],
  [16.0, -21.5, 1.9, 'pine'],
  [-22.0, -19.0, 2.0, 'round'],
  [23.0, -19.5, 2.0, 'round'],
  [-14.0, 22.0, 1.8, 'pine'],
  [14.0, 22.0, 1.8, 'round'],
]

// ---------------------------------------------------------------- robot helper lines

const TIP_1 = 'Ако нещо изглежда прекалено хубаво, за да е истина, вероятно е измама!'
const TIP_2 = 'Преди да натиснеш или да платиш, попитай възрастен, на когото вярваш!'
const HINTS: Record<number, string> = {
  11: 'Аркадата отляво е за Мисия 1: Изскачащите прозорци. Не натискай нищо там!',
  12: 'Шатрата с търговеца отпред е за Мисия 2: Търговецът. Внимавай с офертите му!',
  13: 'Магазинът вдясно е за Мисия 3: Истинският сайт. Кой от двата е истински?',
}
const IDS = [11, 12, 13]

/** Robot speech list (02b 2.3): hint for the first unfinished mission; `gf(m, f)` picks the gendered form. */
export function robotLinesS(done: (id: number) => boolean, gf: (m: string, f: string) => string): string[] {
  const next = IDS.find((i) => !done(i))
  if (next === undefined) return ['Браво! Никоя измама не може да те подведе!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
  const greet = gf('Добре дошъл на панаира! Тук ще се научим да разпознаваме измамите!', 'Добре дошла на панаира! Тук ще се научим да разпознаваме измамите!')
  return IDS.some(done) ? [HINTS[next], TIP_1, TIP_2] : [greet, HINTS[next], TIP_1]
}

// ---------------------------------------------------------------- collision

/** Circles along a booth front: n+1 circles spread over local X from -w/2+0.6r to w/2-0.6r at local depth dz. */
const boothRow = (x: number, z: number, rotY: number, w: number, dz: number, r: number): Circle[] => {
  const n = Math.max(2, Math.round(w / (r * 1.5)))
  return Array.from({ length: n + 1 }, (_, i) => {
    const dx = -w / 2 + r * 0.6 + ((w - r * 1.2) * i) / n
    return { ...toWorld(x, z, rotY, dx, dz), r }
  })
}

export const OBSTACLES_S: Circle[] = [
  ...SCAMS.obstacles,
  ...boothRow(ARCADE.x, ARCADE.z, ARCADE.rotY, ARCADE.w, 0, 0.85),
  ...boothRow(SHOP.x, SHOP.z, SHOP.rotY, SHOP.w, 0, 0.85),
  ...boothRow(TENT.x, TENT.z, TENT.rotY, TENT.w, 1.4, 1.1),
  ...boothRow(TENT.x, TENT.z, TENT.rotY, TENT.w, -1.2, 1.1),
  { x: MERCHANT_POS.x, z: MERCHANT_POS.z, r: 0.5 },
  { x: PLAZA.x, z: PLAZA.z, r: 1.0 },
  ...ROUND_TENTS.flatMap((t) => [{ x: t.x, z: t.z, r: t.r * 0.62 }, ...ringC(t.x, t.z, t.r * 0.85, 8, 0.7)]),
  ...BOOTHS.flatMap((b) => boothRow(b.x, b.z, b.rotY, b.w, 0.2, 0.9)),
  ...BENCHES_S.map((b) => ({ x: b.x, z: b.z, r: 1.0 })),
  ...LAMPS_S.map(([x, z]) => ({ x, z, r: 0.35 })),
  ...POLES.filter(([x, z]) => Math.abs(x) < 21 && Math.abs(z) < 17).map(([x, z]) => ({ x, z, r: 0.3 })),
  ...BANNERS_S.filter(([x]) => Math.abs(x) < 20.6).map(([x, z]) => ({ x, z, r: 0.3 })),
  ...TREES_S.filter(([x, z]) => Math.abs(x) < 21.5 && Math.abs(z) < 17.4).map(([x, z]) => ({ x, z, r: 0.45 })),
  ...BUSHES_S.filter(([x, z]) => Math.abs(x) < 21.2 && Math.abs(z) < 17.2).map(([x, z, s]) => ({ x, z, r: 0.7 * s })),
]

export const scamsWorld: World = rectWorld({
  spawn: SPAWN_S,
  walk: WALK_S,
  ground: 0,
  cam: CAM_S,
  obstacles: OBSTACLES_S,
})

// ---------------------------------------------------------------- scenery

const inFair = (x: number, z: number, pad = 0) => x > FAIR.x0 - pad && x < FAIR.x1 + pad && z > FAIR.z0 - pad && z < FAIR.z1 + pad + 1.4

export const HOUSES_FAR_S: HouseSpec[] = (
  [
    [-34, 6, 0],
    [-35, 24, 1],
    [35, 8, 1],
    [34, 26, 2],
    [-40, -14, 2],
    [41, -12, 0],
    [-20, 36, 2],
    [22, 37, 0],
  ] as [number, number, number][]
).map(([x, z, v], i) => ({ x, z, rotY: Math.atan2(-x, -z) + (i % 2 ? 0.1 : -0.08), variant: v, scale: 1.05 + ((i * 37) % 10) / 40 }))

/** Forest ring so that no orbit angle shows an empty field (keeps the Ferris wheel clear). */
export const FOREST_S: TreeSpec[] = (() => {
  const rand = rng(8642)
  const avoid = [...HOUSES_FAR_S.map((h) => ({ x: h.x, z: h.z, d: 11 })), ...TREES_S.map(([x, z]) => ({ x, z, d: 5 }))]
  const out: TreeSpec[] = []
  let guard = 0
  while (out.length < 140 && guard++ < 9000) {
    const a = rand() * Math.PI * 2
    const r = 24 + Math.pow(rand(), 1.3) * 95
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (inFair(x, z, 4.5)) continue
    if (Math.hypot(x - FERRIS.x, z - FERRIS.z) < 10) continue
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.d)) continue
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2)) continue
    out.push({ x, z, s: 1.5 + rand() * 1.4 + r * 0.012, kind: rand() < 0.35 ? 'pine' : 'round', rot: rand() * Math.PI * 2 })
  }
  return out
})()

export const GRASS_S: Tuft[] = (() => {
  const rand = rng(777)
  const out: Tuft[] = []
  let guard = 0
  while (out.length < 3000 && guard++ < 40000) {
    const a = rand() * Math.PI * 2
    const r = 17 + Math.pow(rand(), 1.8) * 58
    const x = Math.sin(a) * r
    const z = -Math.cos(a) * r
    if (inFair(x, z, 0.6)) continue
    out.push({ x, z, s: 0.8 + rand() * 0.9, rot: rand() * Math.PI * 2 })
  }
  return out
})()
