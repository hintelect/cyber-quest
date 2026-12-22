// Shared lobby layout constants (used by both rendering and collision).
import { LOBBY_DECOR_OBSTACLES } from './phDecor'

export const PLAZA_RADIUS = 12
export const TERRACE_RADIUS = 17.9
export const PORTAL_RADIUS = 17 // distance of portal centres from plaza centre
export const WALL_RADIUS = 18.4
/** Portals are spread over [-PORTAL_SPAN, +PORTAL_SPAN] degrees, 0 = straight ahead (-Z). */
export const PORTAL_SPAN_DEG = 40
/** Player centre may not go further than this from the plaza centre. */
export const WALK_RADIUS = 15.6

/** Angle (deg, 0 = straight ahead) of each of the 6 portals. */
export const PORTAL_ANGLES = Array.from({ length: 6 }, (_, i) => -PORTAL_SPAN_DEG + (i * 2 * PORTAL_SPAN_DEG) / 5)

/** The player may walk onto the terrace steps in front of a doorway up to this distance (m) from the portal centre. */
export const PORTAL_POCKET_MIN_Z = 1.2
export const PORTAL_POCKET_HALF_W = 1.0
/** Height of the portal terrace (keep in sync with structures.tsx). */
export const TERRACE_Y = 0.28

export interface Circle {
  x: number
  z: number
  r: number
}

/** Position on the back arc for a given angle (deg). rotY makes local +Z face the plaza centre. */
export function arcPoint(angleDeg: number, radius: number) {
  const a = (angleDeg * Math.PI) / 180
  return { x: Math.sin(a) * radius, z: -Math.cos(a) * radius, rotY: -a }
}

export const BENCHES: Circle[] = [
  { x: -9.2, z: 2.5, r: 1.2 },
  { x: 9.2, z: 2.5, r: 1.2 },
]

/** Trees: [x, z, scale, kind] */
export const TREES: [number, number, number, 'round' | 'pine'][] = [
  [-24, -8, 1.3, 'round'],
  [-22, 2, 1.5, 'pine'],
  [-18, 12, 1.2, 'round'],
  [-14, 20, 1.4, 'pine'],
  [-6, 24, 1.3, 'round'],
  [6, 25, 1.5, 'pine'],
  [14, 21, 1.2, 'round'],
  [19, 11, 1.4, 'pine'],
  [22, 1, 1.3, 'round'],
  [24, -9, 1.5, 'pine'],
  [-26, -16, 1.8, 'round'],
  [27, -14, 1.7, 'pine'],
  [-11, -27, 1.6, 'round'],
  [12, -27, 1.6, 'round'],
  [0, -30, 1.8, 'pine'],
]

/** Trees behind the wall (between wall and castle): [x, z, scale, kind] */
export const BACK_TREES: [number, number, number, 'round' | 'pine'][] = [
  [-38, -27, 2.2, 'round'],
  [-28, -31, 2.0, 'pine'],
  [-20, -27, 2.3, 'round'],
  [-10, -31, 2.0, 'pine'],
  [-3, -27, 2.4, 'round'],
  [6, -32, 2.1, 'round'],
  [15, -27, 2.2, 'pine'],
  [25, -31, 2.3, 'round'],
  [35, -27, 2.0, 'pine'],
  [-46, -38, 2.6, 'pine'],
  [46, -37, 2.6, 'round'],
  [-16, -40, 2.7, 'round'],
  [14, -42, 2.7, 'pine'],
  [-30, -46, 2.8, 'round'],
  [28, -48, 2.8, 'pine'],
  [0, -50, 3.0, 'round'],
  [-8, -58, 3.0, 'pine'],
  [9, -60, 3.0, 'round'],
]

/** Bushes: [x, z, scale] */
export const BUSHES: [number, number, number][] = [
  [-12.6, 7, 0.9],
  [12.8, 7.5, 1.0],
  [-13.4, -3, 0.8],
  [13.6, -2, 0.9],
  [-8.5, -13.2, 0.7],
  [8.8, -13.4, 0.7],
  [-15.5, 10, 1.1],
  [16, 8, 1.0],
]

/** Obstacles the player cannot walk through. */
export const OBSTACLES: Circle[] = [
  ...LOBBY_DECOR_OBSTACLES,
  ...BENCHES,
  { x: -13.2, z: 4, r: 0.35 },
  { x: 13.2, z: 4, r: 0.35 },
  ...BUSHES.map(([x, z, s]) => ({ x, z, r: 0.9 * s })).filter((c) => Math.hypot(c.x, c.z) < WALK_RADIUS + 2),
]

/**
 * Keeps a player position inside the walkable area: the plaza disc, plus a small pocket in front of each portal
 * doorway (arches and wall stay blocked). Mutates and returns p.
 */
export function clampWalkable(p: { x: number; z: number }, margin: number) {
  const maxR = WALK_RADIUS - margin
  const d = Math.hypot(p.x, p.z)
  if (d <= maxR) return p
  for (const deg of PORTAL_ANGLES) {
    const c = arcPoint(deg, PORTAL_RADIUS)
    const dx = p.x - c.x
    const dz = p.z - c.z
    // portal-local coords: +lz points to the plaza centre, lx across the doorway
    const lz = (-c.x * dx - c.z * dz) / PORTAL_RADIUS
    const lx = (c.z * dx - c.x * dz) / PORTAL_RADIUS
    if (Math.abs(lx) <= PORTAL_POCKET_HALF_W && lz > 0 && lz < 4) {
      const nlz = Math.max(lz, PORTAL_POCKET_MIN_Z)
      const dl = nlz - lz
      p.x += (-c.x / PORTAL_RADIUS) * dl
      p.z += (-c.z / PORTAL_RADIUS) * dl
      return p
    }
  }
  p.x *= maxR / d
  p.z *= maxR / d
  return p
}

/** Ground height under (x, z): plaza 0.1, steps 0.19 beyond the plaza edge. Keep in sync with structures.tsx. */
export function groundHeight(x: number, z: number) {
  const r = Math.hypot(x, z)
  if (r < 15.6) return 0.1
  const ang = Math.abs(Math.atan2(x, -z)) * (180 / Math.PI)
  return ang <= 86 ? (r < 16.15 ? 0.19 : TERRACE_Y) : 0.1
}

/** Per-scene walking rules, used by Player and CameraController. */
export interface World {
  spawn: { x: number; z: number; heading: number }
  obstacles: Circle[]
  /** keep a player position walkable (mutates and returns p) */
  clamp: (p: { x: number; z: number }, margin: number) => { x: number; z: number }
  groundHeight: (x: number, z: number) => number
  /** keep the camera inside the scene (mutates v) */
  clampCamera: (v: { x: number; z: number }) => void
}

const CAMERA_MAX_R = WALL_RADIUS - 1.2

export const lobbyWorld: World = {
  spawn: { x: 0, z: 0, heading: Math.PI },
  obstacles: OBSTACLES,
  clamp: clampWalkable,
  groundHeight,
  clampCamera: (v) => {
    const r = Math.hypot(v.x, v.z)
    if (r > CAMERA_MAX_R) {
      v.x *= CAMERA_MAX_R / r
      v.z *= CAMERA_MAX_R / r
    }
  },
}

/** A plain axis-aligned rectangle world (01 section 9.5): constant ground height, clamped camera box. */
export function rectWorld(o: {
  spawn: { x: number; z: number; heading: number }
  walk: { x: number; zMin: number; zMax: number }
  ground: number
  cam: { x: number; zMin: number; zMax: number }
  obstacles: Circle[]
}): World {
  const { walk, cam } = o
  return {
    spawn: o.spawn,
    obstacles: o.obstacles,
    clamp: (p, margin) => {
      p.x = Math.min(Math.max(p.x, -walk.x + margin), walk.x - margin)
      p.z = Math.min(Math.max(p.z, walk.zMin + margin), walk.zMax - margin)
      return p
    },
    groundHeight: () => o.ground,
    clampCamera: (v) => {
      v.x = Math.min(Math.max(v.x, -cam.x), cam.x)
      v.z = Math.min(Math.max(v.z, cam.zMin), cam.zMax)
    },
  }
}
