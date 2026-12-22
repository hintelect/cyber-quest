// Academy courtyard layout (scene "academy"): ~28 x 23 m paved yard, academy facade at the back (-Z).
// Shared by rendering, collision and the minimap. Heavy scatter lives in academyScatter.ts (scene only).
import type { Progress } from '../state/progress'
import type { Circle } from './layout'
import { ACADEMY_DECOR, ACADEMY_DECOR_OBSTACLES, ACADEMY_PLANTERS, type DecorItem } from './phDecor'
import type { Stage } from './stages'

export const COURT = { x0: -14, x1: 14, z0: -12, z1: 11 }
export const FENCE_X = 13.6
export const COURT_Y = 0.1

export type AcademyStationId = 1 | 2 | 3 | 10

export interface StationDef {
  /** internal mission id (the 4th station of the stage is mission 10) */
  id: AcademyStationId
  /** number shown to the kid on the sign / labels (1..4) */
  num: number
  x: number
  z: number
  color: string
  name: string
  symbol: 'padlock' | 'shield' | 'envelope' | 'phone'
}

/** Zig-zag arc in front of the facade: outer stations further back, inner ones nearer the spawn (0, 5.5). */
export const STATIONS: StationDef[] = [
  { id: 1, num: 1, x: -10.8, z: -9.0, color: '#2f8cff', name: 'Слабата парола', symbol: 'padlock' },
  { id: 2, num: 2, x: -4.2, z: -4.0, color: '#2fe27a', name: 'Създай защита', symbol: 'shield' },
  { id: 3, num: 3, x: 4.2, z: -4.0, color: '#ff9a2b', name: 'Тайната на акаунта', symbol: 'envelope' },
  { id: 10, num: 4, x: 10.8, z: -9.0, color: '#7c5cff', name: 'Двойна защита', symbol: 'phone' },
]

export const ROBOT_POS_ACADEMY = { x: -5.6, z: 2.6 }
export const ROBOT_LOOK_ACADEMY = { x: 0, z: 6 }
export const NPC_POS = { x: 8.8, z: -1.2 }
export const NPC_LOOK = { x: 3, z: 6 }
export const SIGNBOARD = { x: -10.6, z: -2.2, rotY: 0.9 }
/** Exit portal in the right fence; local +Z of the portal faces -X. */
export const EXIT_PORTAL = { x: 13.3, z: 3.2, rotY: -Math.PI / 2, talkX: 11.7 }
/** "Back to lobby" gate on the spawn side; local +Z faces -Z. */
export const LOBBY_GATE = { x: 0, z: 11.4, rotY: Math.PI, talkZ: 9.2 }

export const NEXT_STAGE_ACADEMY: Stage = {
  id: 2,
  name: 'Към: Свят на съобщенията',
  color: '#a855f7',
  symbol: 'padlock',
  locked: true,
  built: false,
}

export const BANNER_POLES_A: [number, number][] = [
  [-8.8, -10.6],
  [8.8, -10.6],
]
export const BENCHES_A = [
  { x: -11.8, z: 6.2, rotY: Math.PI / 2 },
  { x: 11.6, z: 7.2, rotY: -Math.PI / 2 },
]
export const LAMPS_A: [number, number][] = [
  [-12.2, -5.2],
  [12.2, -5.2],
  [-12.2, 9.6],
  [12.2, 9.8],
]
/** [x, z, scale] bushes inside / just outside the fence */
export const BUSHES_A: [number, number, number][] = [
  [-12.5, -9.8, 1.0],
  [12.5, -9.8, 1.1],
  [-12.6, 2.4, 0.9],
  [-12.6, 8.0, 0.8],
  [12.5, -1.4, 0.9],
  [-15.2, -2.5, 1.3],
  [-15.6, 8.5, 1.2],
  [15.8, -3.5, 1.3],
  [15.6, 8.0, 1.2],
  [-15.4, -11.5, 1.2],
  [15.4, -11.8, 1.2],
]
/** [x, z, scale, kind] near trees, just outside the fence */
export const TREES_A: [number, number, number, 'round' | 'pine'][] = [
  [-17.5, -7.5, 1.9, 'round'],
  [-17.0, 3.8, 2.0, 'pine'],
  [-18.6, 13.0, 1.8, 'round'],
  [17.8, -8.0, 2.0, 'round'],
  [17.4, 7.5, 1.9, 'pine'],
  [19.2, -15.5, 2.2, 'round'],
  [-19.2, -16.0, 2.2, 'pine'],
  [18.5, 14.5, 1.8, 'round'],
]
/** Near trees as the scene renders them (same list as TREES_A). */
export const NEAR_TREES_A = TREES_A

/** Planters re-exported for the scene next to the rest of the layout. */
export { ACADEMY_PLANTERS }

/** ACADEMY_DECOR with the y rule applied: rocks sit on the ground, the rest on the courtyard. */
export const DECOR_A: DecorItem[] = ACADEMY_DECOR.map((d) => ({ ...d, y: d.name.startsWith('rocks') ? 0 : COURT_Y }))

/** Collision circles: decor, stations, NPC, benches, lamps, signboard, bushes, plus the collision fixes. */
export const OBSTACLES_A: Circle[] = [
  ...ACADEMY_DECOR_OBSTACLES,
  ...STATIONS.map((s) => ({ x: s.x, z: s.z, r: 1.7 })),
  { x: NPC_POS.x, z: NPC_POS.z, r: 0.5 },
  ...BENCHES_A.map((b) => ({ x: b.x, z: b.z, r: 1.1 })),
  ...LAMPS_A.map(([x, z]) => ({ x, z, r: 0.35 })),
  { x: SIGNBOARD.x, z: SIGNBOARD.z, r: 0.9 },
  ...BUSHES_A.filter(([x]) => Math.abs(x) < FENCE_X).map(([x, z, s]) => ({ x, z, r: 0.85 * s })),
  // collision fixes: the proto let the player walk through these
  ...BANNER_POLES_A.map(([x, z]) => ({ x, z, r: 0.3 })),
  { x: -2.3, z: -11.1, r: 0.3 },
  { x: 2.3, z: -11.1, r: 0.3 },
  { x: -12.8, z: -0.4, r: 0.9 },
  { x: 12.8, z: -5.2, r: 0.9 },
  { x: ROBOT_POS_ACADEMY.x, z: ROBOT_POS_ACADEMY.z, r: 0.5 },
]

const STAGE1 = [1, 2, 3, 10] as const
const MISSION_NAME: Record<number, string> = Object.fromEntries(STATIONS.map((s) => [s.id, s.name]))
const TIP_1 = 'Силната парола е дълга и смесва думи, цифри и символи!'
const TIP_2 = 'Никога не споделяй паролата си с никого, дори с приятел!'

/** Robot script for the academy (02a 2.8); recompute on `missions` or gender change. */
export function academyRobotLines(missions: Progress['missions'], g: (m: string, f: string) => string): string[] {
  const done = STAGE1.filter((id) => missions[id]).length
  if (done === 4) return ['Браво! Завърши Академията! Порталът е отворен!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
  const next = STAGE1.find((id) => !missions[id]) ?? 1
  const hints: Record<number, string> = {
    1: 'Започни с Мисия 1: ' + MISSION_NAME[1] + '. Застани до синия светещ стълб и натисни E!',
    2: 'Отлично! Сега опитай Мисия 2: ' + MISSION_NAME[2] + '. Зелената колона те чака!',
    3: 'Остана Мисия 3: ' + MISSION_NAME[3] + '. Внимавай с човека в качулката!',
    10: 'Научи как кодът от телефона пази акаунта ти — Мисия 4: ' + MISSION_NAME[10] + '!',
  }
  const hint = done === 0 ? hints[1] : next === 1 ? 'Върни се към Мисия 1: ' + MISSION_NAME[1] + '!' : hints[next]
  const greet = g('Здравей! Готов ли си да научиш как да създаваш силни пароли?', 'Здравей! Готова ли си да научиш как да създаваш силни пароли?')
  return done === 0 ? [greet, hint, TIP_1] : [hint, TIP_1, TIP_2]
}
