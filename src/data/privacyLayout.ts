// Stage 3 "Градината на тайните" (scene "privacy"): a ~42 x 36 m park. Spawn at the front (+Z), the round
// stone vault at the back (-Z). Layout shared by rendering, collision and the minimap drawer. The generated
// scatter (forest, grass, flowers, collision) lives in privacyScatter.ts so the minimap never pulls it in.
import * as THREE from 'three'
import type { Progress } from '../state/progress'
import { missionsOfStage } from '../state/progress'
import { type PrivacyStationDef, toWorld } from './stationDef'
import type { Stage } from './stages'

export const GREEN = '#3ddc4a'
/** Park rectangle (hedge line). */
export const PARK = { x0: -20.6, x1: 20.6, z0: -17.8, z1: 17.0 }

const fwd = (rotY: number) => ({ x: Math.sin(rotY), z: Math.cos(rotY) })

export const VAULT = { x: 0, z: -13.2, r: 4.8, h: 5.6 }
/** Local x of the two pillars in front of the vault door (the collision circles follow it). */
export const VAULT_PILLAR_X = 3.5
export const VAULT_PLAZA = { x: 0, z: -6.4, r: 3.3 }
export const FOUNTAIN = { x: -5.4, z: 4.6, r: 2.5, plazaR: 4.0 }
export const CHEST = { x: 0, z: -5.4, rotY: 0 }
export const KIOSK = { x: -13.2, z: -3.6, rotY: 0.97, ringDist: 3.2 }
export const BOOTH = { x: 13.2, z: -2.2, rotY: -1.07, ringDist: 3.2 }
const kf = fwd(KIOSK.rotY)
const bf = fwd(BOOTH.rotY)

export const PRIV_STATIONS: PrivacyStationDef[] = [
  { id: 7, num: 1, x: CHEST.x, z: CHEST.z, ringR: 1.7, color: '#3ddc4a', name: 'Кое е лично?', label: 'Мисия 1: Кое е лично?', signY: 1.9, signZ: CHEST.z + 2.4 },
  { id: 8, num: 2, x: KIOSK.x + kf.x * KIOSK.ringDist, z: KIOSK.z + kf.z * KIOSK.ringDist, ringR: 1.35, color: '#22d3a0', name: 'Безопасният профил', label: 'Мисия 2: Безопасният профил', signY: 5.7, signX: KIOSK.x, signZ: KIOSK.z },
  { id: 9, num: 3, x: BOOTH.x + bf.x * BOOTH.ringDist, z: BOOTH.z + bf.z * BOOTH.ringDist, ringR: 1.35, color: '#9be63a', name: 'Снимката издава', label: 'Мисия 3: Снимката издава', signY: 6.3, signX: BOOTH.x, signZ: BOOTH.z },
]

export const ROBOT_POS_P = { x: -3.7, z: 9.3 }
export const ROBOT_LOOK_P = { x: 0, z: 14 }
/** Exit portal in the right hedge; local +Z of the portal faces -X. */
export const EXIT_PORTAL_P = { x: 20.8, z: 7.0, rotY: -Math.PI / 2, talkX: 19.2 }
/** "Back to lobby" gate behind the spawn; local +Z faces -Z. */
export const LOBBY_GATE_P = { x: 0, z: 17.9, rotY: Math.PI, talkZ: 16.2 }
export const NEXT_STAGE_PRIVACY: Stage = { id: 4, name: 'Към: Свят на измамите', color: '#ff8a1f', symbol: 'padlock', locked: true, built: false }

/** Paved discs (fountain plaza, vault plaza, small pads under the stations and gates). */
export const PADS: { x: number; z: number; r: number }[] = [
  { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.plazaR },
  { x: VAULT_PLAZA.x, z: VAULT_PLAZA.z, r: VAULT_PLAZA.r },
  { x: PRIV_STATIONS[1].x, z: PRIV_STATIONS[1].z, r: 2.3 },
  { x: PRIV_STATIONS[2].x, z: PRIV_STATIONS[2].z, r: 2.3 },
  { x: LOBBY_GATE_P.x, z: 16.4, r: 2.3 },
  { x: EXIT_PORTAL_P.talkX, z: EXIT_PORTAL_P.z, r: 2.2 },
]

// ---------------------------------------------------------------- winding paths

function sample(pts: [number, number][], step = 0.55): [number, number][] {
  const c = new THREE.CatmullRomCurve3(
    pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'centripetal',
  )
  const n = Math.max(2, Math.ceil(c.getLength() / step))
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = c.getPoint(i / n)
    return [p.x, p.z] as [number, number]
  })
}

const S8 = PRIV_STATIONS[1]
const S9 = PRIV_STATIONS[2]
export const PATHS: { pts: [number, number][]; w: number }[] = [
  // lobby gate -> vault plaza (main winding avenue, past the fountain)
  { w: 2.8, pts: sample([[0, 16.4], [1.0, 14.0], [-1.0, 11.2], [0.9, 7.8], [-0.8, 4.4], [0.7, 0.8], [-0.7, -2.2], [0, -3.8]]) },
  // fountain plaza -> profile kiosk (M8)
  { w: 2.4, pts: sample([[-6.0, 1.2], [-8.2, 0.1], [-10.2, -0.8], [S8.x, S8.z]]) },
  // main avenue -> photo booth (M9)
  { w: 2.4, pts: sample([[0.7, 0.9], [4.2, 2.2], [7.4, 2.4], [9.0, 0.6], [S9.x, S9.z]]) },
  // east branch -> exit portal
  { w: 2.4, pts: sample([[7.0, 2.6], [10.6, 5.2], [15.0, 6.6], [EXIT_PORTAL_P.talkX, EXIT_PORTAL_P.z]]) },
  // back loops: vault plaza -> west / east gardens
  { w: 2.2, pts: sample([[-2.6, -7.6], [-6.4, -8.8], [-10.0, -8.2], [-13.2, -10.6]]) },
  { w: 2.2, pts: sample([[2.6, -7.6], [6.4, -8.8], [10.0, -8.4], [13.4, -10.8]]) },
]

// ---------------------------------------------------------------- hedges, beds, props

/** Hedge polylines: [points, tall] */
export const HEDGES: { pts: [number, number][]; tall: boolean }[] = [
  // park boundary (tall)
  { pts: [[-20.6, -17.8], [-20.6, 17.0]], tall: true },
  { pts: [[20.6, -17.8], [20.6, 2.6]], tall: true },
  { pts: [[20.6, 11.4], [20.6, 17.0]], tall: true },
  { pts: [[-20.6, 17.0], [-5.2, 17.0]], tall: true },
  { pts: [[5.2, 17.0], [20.6, 17.0]], tall: true },
  { pts: [[-20.6, -17.8], [-5.8, -17.8]], tall: true },
  { pts: [[5.8, -17.8], [20.6, -17.8]], tall: true },
  // low garden hedges
  { pts: [[-4.6, 11.0], [-4.6, 15.8]], tall: false },
  { pts: [[4.6, 11.0], [4.6, 15.8]], tall: false },
  { pts: [[-5.6, -3.0], [-8.8, -3.0], [-8.8, -5.2]], tall: false },
  { pts: [[5.6, -3.0], [8.8, -3.0], [8.8, -5.2]], tall: false },
]
export const HEDGE_STEP = 1.9

/** Hedge segments (centre, rotation) sampled along the polylines. */
export const HEDGE_ITEMS: { x: number; z: number; rotY: number; tall: boolean }[] = HEDGES.flatMap(({ pts, tall }) => {
  const out: { x: number; z: number; rotY: number; tall: boolean }[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]
    const [bx, bz] = pts[i + 1]
    const len = Math.hypot(bx - ax, bz - az)
    const n = Math.max(1, Math.round(len / HEDGE_STEP))
    const rotY = Math.atan2(bx - ax, bz - az) - Math.PI / 2
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, rotY, tall })
    }
  }
  return out
})

export interface BedSpec {
  x: number
  z: number
  rx: number
  rz: number
  rotY: number
}
export const BEDS: BedSpec[] = [
  { x: -13.0, z: 10.8, rx: 2.3, rz: 1.2, rotY: 0.15 },
  { x: 9.6, z: 10.2, rx: 2.3, rz: 1.2, rotY: 0 },
  { x: -17.2, z: 4.8, rx: 1.7, rz: 1.5, rotY: 0.4 },
  { x: 16.8, z: 14.0, rx: 1.9, rz: 1.5, rotY: -0.3 },
  { x: 4.6, z: -1.8, rx: 1.4, rz: 1.0, rotY: -0.2 },
  { x: 16.6, z: 3.0, rx: 1.4, rz: 1.1, rotY: 0.1 },
  { x: -15.4, z: -12.6, rx: 2.4, rz: 1.4, rotY: 0.3 },
  { x: 16.0, z: -11.4, rx: 2.4, rz: 1.4, rotY: -0.3 },
]

export const BENCHES_P = [
  { x: -5.4, z: 9.6, rotY: Math.PI },
  { x: -10.4, z: 4.6, rotY: Math.PI / 2 },
  { x: 3.4, z: 6.4, rotY: -Math.PI / 2 },
  { x: -5.6, z: -6.4, rotY: Math.PI / 2 },
  { x: 5.6, z: -6.4, rotY: -Math.PI / 2 },
  { x: 11.6, z: -8.6, rotY: -Math.PI / 2 },
  { x: -10.8, z: -10.2, rotY: 0.6 },
]
export const LAMPS_P: [number, number][] = [
  [3.8, 8.6],
  [2.8, 3.0],
  [2.9, -0.6],
  [-3.9, -9.6],
  [3.9, -9.6],
  [-9.8, -6.4],
  [9.6, -6.0],
  [18.3, 4.4],
  [18.3, 9.6],
  [-11.6, 1.2],
  [-10.8, 9.6],
  [5.2, 4.6],
]
export const BANNERS_P: [number, number, number][] = [
  [-8.0, 15.6, 6.4],
  [8.0, 15.6, 6.4],
  [-9.0, -10.4, 6.8],
  [9.0, -10.4, 6.8],
]
export const BUSHES_P: [number, number, number][] = [
  [-19.4, 15.8, 1.0],
  [19.4, 15.8, 1.0],
  [-19.2, -16.4, 1.1],
  [19.2, -16.4, 1.1],
  [8.0, 8.8, 0.8],
  [-11.6, 12.4, 0.9],
  [12.4, 12.6, 0.9],
  [-18.4, -2.0, 1.0],
  [18.8, -5.2, 1.0],
  [-16.6, 3.8, 0.9],
  [-7.6, -12.8, 0.9],
  [7.8, -13.6, 0.9],
  [-12.2, -15.6, 1.0],
  [12.4, -15.4, 1.0],
]
export const TREES_P: [number, number, number, 'round' | 'pine'][] = [
  [-17.2, 13.6, 1.5, 'round'],
  [17.4, 9.6, 1.4, 'pine'],
  [-17.8, -7.0, 1.6, 'round'],
  [18.4, -6.6, 1.6, 'pine'],
  [-10.4, -14.8, 1.5, 'round'],
  [10.8, -14.6, 1.5, 'pine'],
  [-17.6, 3.2, 1.5, 'round'],
  [13.4, 16.0, 1.4, 'round'],
  [-13.4, 15.8, 1.4, 'pine'],
  [19.0, -14.4, 1.7, 'round'],
  [-19.0, -13.6, 1.7, 'pine'],
]

/** Tripod camera beside the photo booth. */
export const BOOTH_CAM = { ...toWorld(BOOTH.x, BOOTH.z, BOOTH.rotY, -2.9, 2.5), rotY: BOOTH.rotY + 1.85 }

// ---------------------------------------------------------------- scatter helpers

export const inPark = (x: number, z: number, pad = 0) => x > PARK.x0 - pad && x < PARK.x1 + pad && z > PARK.z0 - pad && z < PARK.z1 + pad + 1.4

const pathNear = (x: number, z: number, d: number) => PATHS.some((p) => p.pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < p.w / 2 + d))

/** True when (x, z) is on something that grass, flowers or trees must keep clear of. */
export function blocked(x: number, z: number, pad: number) {
  if (Math.hypot(x - VAULT.x, z - VAULT.z) < VAULT.r + pad + 0.4) return true
  if (PADS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + pad)) return true
  if (PRIV_STATIONS.some((s) => Math.hypot(x - s.x, z - s.z) < s.ringR + 1.3 + pad)) return true
  if (BEDS.some((b) => Math.hypot((x - b.x) / (b.rx + 0.4), (z - b.z) / (b.rz + 0.4)) < 1 + pad * 0.3)) return true
  if (Math.hypot(x - KIOSK.x, z - KIOSK.z) < 3.2 + pad || Math.hypot(x - BOOTH.x, z - BOOTH.z) < 2.6 + pad) return true
  if (pathNear(x, z, pad)) return true
  if (x > 17 && z > 3 && z < 11) return true
  if (Math.abs(x) < 4.5 && (z > 16 || z < -17)) return true
  return false
}

// ---------------------------------------------------------------- robot script

const STAGE3 = missionsOfStage(3)
const TIP_1 = 'Личните данни са като тайни: не ги казвай на непознати!'
const TIP_2 = 'Преди да споделиш нещо онлайн, попитай възрастен, на когото вярваш!'

export function privacyRobotLines(missions: Progress['missions']): string[] {
  const greet = 'Здравей! Тук ще научим кои данни са лични и как да ги пазим!'
  const next = STAGE3.find((i) => !missions[i])
  if (next === undefined) return ['Страхотно! Твоите тайни са в безопасност!', 'Порталът вдясно те чака. Натисни E до него!', TIP_2]
  const hints: Record<number, string> = {
    7: 'Отиди до сандъка пред Трезора за Мисия 1: Кое е лично?',
    8: 'Големият екран отляво е за Мисия 2: Безопасният профил!',
    9: 'Фотобудката вдясно те чака за Мисия 3: Снимката издава!',
  }
  const started = STAGE3.some((i) => missions[i])
  return started ? [hints[next], TIP_1, TIP_2] : [greet, hints[next], TIP_1]
}
