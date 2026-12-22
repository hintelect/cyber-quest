// Poly Haven decoration for stages 2-6 (metres). Props stay low and to the sides so the floating mission signs stay readable
// from the spawn camera. Collision circles are derived from the items that lie inside each stage's walkable area.
import type { ModelKey } from '../game/models'
import type { Circle } from './layout'
import type { DecorItem, Planter } from './phDecor'

export interface StageDecor {
  decor: DecorItem[]
  planters: Planter[]
  obstacles: Circle[]
  /** model keys to preload for the scene */
  models: ModelKey[]
}

const R: Partial<Record<ModelKey, number>> = { barrel: 0.5, crateA: 0.6, crateB: 0.6, chest: 0.75, pottedPlant: 0.55, clayPot: 0.4, lantern: 0.3, firePit: 0.85 }

function build(decor: DecorItem[], planters: Planter[], walk: { x: number; zMin: number; zMax: number }, extra: ModelKey[] = []): StageDecor {
  const inside = (x: number, z: number) => Math.abs(x) < walk.x + 0.2 && z > walk.zMin - 0.2 && z < walk.zMax + 0.2
  const obstacles: Circle[] = [
    ...decor.filter((d) => R[d.name] && inside(d.x, d.z)).map((d) => ({ x: d.x, z: d.z, r: (R[d.name] as number) * (d.s ?? 1) })),
    ...planters.filter(([x, z]) => inside(x, z)).map(([x, z]) => ({ x, z, r: 0.9 })),
  ]
  const models = [...new Set<ModelKey>([...decor.map((d) => d.name), ...(planters.length ? (['planterBox', ...planters.map((p) => p[3])] as ModelKey[]) : []), 'streetLamp', 'bench', ...extra])]
  return { decor, planters, obstacles, models }
}

// ---------------------------------------------------------------- stage 2: town

export const MESSAGES = build(
  [
    // market stall (left): supplies on the open side
    { name: 'barrel', x: -17.6, z: -5.6 },
    { name: 'crateA', x: -18.7, z: -4.6, rotY: 0.5, s: 0.9 },
    { name: 'crateB', x: -16.5, z: -4.4, rotY: 1.2, s: 0.8 },
    // post office (right)
    { name: 'barrel', x: 14.8, z: -10.8, s: 1.05 },
    { name: 'crateA', x: 16.4, z: -11.2, rotY: -0.3 },
    { name: 'crateB', x: 13.2, z: -10.4, rotY: 0.4, s: 0.8 },
    // lanterns by the benches and the post office door
    { name: 'lantern', x: 8.9, z: 5.6, rotY: 0.4 },
    { name: 'lantern', x: 6.7, z: -6.2, rotY: -0.5 },
    { name: 'lantern', x: -6.4, z: -12.6, rotY: 0.8 },
    { name: 'lantern', x: 12.7, z: -3.3 },
    // pots at the lobby gate and house fronts
    { name: 'pottedPlant', x: -2.9, z: 13.2 },
    { name: 'pottedPlant', x: 2.9, z: 13.2, s: 1.1 },
    { name: 'clayPot', x: -13.4, z: 12.2 },
    { name: 'clayPot', x: -13.4, z: 3.0 },
    // flower clumps along the path
    { name: 'ursinia', x: -2.6, z: 3.4, s: 1.4 },
    { name: 'empodium', x: 3.4, z: 1.6, s: 1.4 },
    { name: 'ursinia', x: 3.0, z: -8.2, s: 1.4 },
    { name: 'empodium', x: -3.2, z: -7.0, s: 1.4 },
    { name: 'gazania', x: 4.2, z: 9.0, s: 1.4 },
    // mossy rocks outside the fence
    { name: 'rocksA', x: -23.4, z: 1.5, s: 0.9, rotY: 0.6 },
    { name: 'rocksB', x: 23.6, z: -3.5, s: 0.9, rotY: 2.2 },
    { name: 'rocksB', x: -23.0, z: 15.0, s: 0.9, rotY: 1.0 },
    { name: 'rocksA', x: 24.0, z: 11.0, s: 0.9, rotY: 2.8 },
  ],
  [
    [-3.9, 8.0, Math.PI / 2, 'gazania'],
    [3.9, 8.0, Math.PI / 2, 'ursinia'],
    [-13.8, 7.2, Math.PI / 2, 'fern'],
    [13.6, 5.0, Math.PI / 2, 'empodium'],
  ],
  { x: 19.4, zMin: -16.9, zMax: 14.4 },
)

// ---------------------------------------------------------------- stage 3: garden

export const PRIVACY = build(
  [
    // potted plants + lanterns by the benches
    { name: 'pottedPlant', x: -7.3, z: 9.2 },
    { name: 'pottedPlant', x: 5.4, z: -8.6, s: 1.1 },
    { name: 'clayPot', x: -12.0, z: 4.6 },
    { name: 'clayPot', x: 3.4, z: 8.1 },
    { name: 'lantern', x: -3.2, z: -8.4, rotY: 0.4 },
    { name: 'lantern', x: 3.2, z: -8.0, rotY: -0.4 },
    { name: 'lantern', x: -4.0, z: 9.4 },
    { name: 'lantern', x: 12.4, z: -8.4 },
    // mossy rocks
    { name: 'rocksA', x: -18.8, z: 9.2, s: 0.7, rotY: 0.4 },
    { name: 'rocksB', x: 18.8, z: -8.4, s: 0.7, rotY: 2.1 },
    { name: 'rocksB', x: -23.5, z: -6.0, s: 0.9, rotY: 1.0 },
    { name: 'rocksA', x: 23.6, z: 6.0, s: 0.9, rotY: 2.6 },
    { name: 'rocksA', x: 23.0, z: -14.0, s: 0.9, rotY: 0.2 },
    { name: 'rocksB', x: -23.0, z: 13.0, s: 0.9, rotY: 1.8 },
  ],
  [
    [-3.4, 13.4, Math.PI / 2, 'gazania'],
    [3.9, 12.6, Math.PI / 2, 'ursinia'],
    [-9.2, 7.8, 0.3, 'fern'],
    [-1.8, 7.4, 0.2, 'empodium'],
    [8.2, 5.8, -0.3, 'gazania'],
    [-9.0, -1.0, 0.2, 'ursinia'],
    [10.4, -4.8, 0, 'fern'],
  ],
  { x: 19.9, zMin: -17.0, zMax: 17.2 },
  ['ursinia', 'empodium', 'fern', 'gazania'],
)

// ---------------------------------------------------------------- stage 4: fair

export const SCAMS = build(
  [
    // barrels + crates behind the tents and booths
    { name: 'barrel', x: -14.2, z: -14.6 },
    { name: 'crateA', x: -13.0, z: -14.2, rotY: 0.5 },
    { name: 'barrel', x: -13.6, z: -13.2, s: 0.95 },
    { name: 'barrel', x: 13.8, z: -10.6 },
    { name: 'crateB', x: 14.9, z: -10.0, rotY: -0.5, s: 0.85 },
    { name: 'barrel', x: -4.8, z: -12.2 },
    { name: 'crateA', x: 4.8, z: -12.4, rotY: 0.2 },
    { name: 'barrel', x: 5.9, z: -11.6, s: 0.95 },
    { name: 'crateB', x: -17.4, z: 15.2, rotY: 1.4, s: 0.9 },
    { name: 'barrel', x: -16.4, z: 15.8 },
    { name: 'crateA', x: 16.4, z: 3.8, rotY: 0.3, s: 0.85 },
    // lanterns
    { name: 'lantern', x: -8.1, z: 6.2, rotY: 0.2 },
    { name: 'lantern', x: 8.1, z: 6.2, rotY: -0.2 },
    { name: 'lantern', x: -9.2, z: -7.2 },
    { name: 'lantern', x: 9.2, z: -7.2 },
    // rocks beyond the fence
    { name: 'rocksA', x: -24.0, z: 12.0, s: 0.9, rotY: 0.5 },
    { name: 'rocksB', x: 24.2, z: -12.0, s: 0.9, rotY: 2.0 },
    { name: 'rocksA', x: 24.0, z: 12.5, s: 0.9, rotY: 1.4 },
  ],
  [
    [-17.4, 3.6, Math.PI / 2, 'gazania'],
    [17.2, -2.4, Math.PI / 2, 'ursinia'],
    [16.6, 13.4, Math.PI / 2, 'empodium'],
    [-17.2, -2.8, Math.PI / 2, 'fern'],
    [-9.8, 13.0, 0, 'gazania'],
    [9.8, 13.0, 0, 'ursinia'],
  ],
  { x: 21.2, zMin: -17.0, zMax: 17.0 },
)

// ---------------------------------------------------------------- stage 5: harbour (sand island; barrels/crates replace the procedural cargo)

export const BROWSING = build(
  [
    { name: 'barrel', x: 4.2, z: -9.6 },
    { name: 'barrel', x: 5.0, z: -8.9, s: 0.95, rotY: 1 },
    { name: 'barrel', x: -4.3, z: -9.8 },
    { name: 'barrel', x: -5.1, z: -9.1, s: 0.95, rotY: 2 },
    { name: 'barrel', x: -3.6, z: -10.4, s: 1.05, rotY: 3 },
    { name: 'crateA', x: 4.9, z: -10.2, rotY: 0.3 },
    { name: 'crateA', x: -4.4, z: -10.6, rotY: -0.2 },
    { name: 'crateB', x: 3.8, z: -8.6, rotY: 0.9, s: 0.85 },
    // on the pier
    { name: 'barrel', x: 1.1, y: 0.05, z: -17.6, s: 1.05 },
    { name: 'crateA', x: -1.1, y: 0.05, z: -19.6, rotY: 1.6 },
    { name: 'barrel', x: -1.1, y: 0.05, z: -22.2 },
    { name: 'crateB', x: 1.0, y: 0.05, z: -23.4, rotY: 0.1, s: 0.85 },
    // lanterns on the boardwalk
    { name: 'lantern', x: -9.8, z: -0.8, rotY: 0.3 },
    { name: 'lantern', x: 9.8, z: -0.8, rotY: -0.3 },
    { name: 'lantern', x: -2.0, z: 8.2 },
    { name: 'lantern', x: 2.0, z: 8.2 },
    // pebble patches along the shore
    { name: 'pebbles', x: -9.0, y: 0.03, z: -15.2, s: 1.0, rotY: 0.4 },
    { name: 'pebbles', x: 9.0, y: 0.03, z: -15.4, s: 1.0, rotY: 2.4 },
    { name: 'pebbles', x: -23.0, y: 0.03, z: 4.0, s: 1.1, rotY: 1.1 },
    { name: 'pebbles', x: 23.2, y: 0.03, z: 2.0, s: 1.1, rotY: 2.0 },
    { name: 'pebbles', x: -12.0, y: 0.03, z: 20.4, s: 1.0, rotY: 0.2 },
    { name: 'pebbles', x: 12.4, y: 0.03, z: 20.8, s: 1.0, rotY: 3.0 },
    { name: 'pebbles', x: -22.4, y: 0.03, z: 14.0, s: 0.9, rotY: 0.9 },
    // beach flowers
    { name: 'empodium', x: -8.0, z: 10.0, s: 1.4 },
    { name: 'empodium', x: 8.4, z: 9.6, s: 1.4 },
  ],
  [
    [-13.8, 8.4, 0, 'gazania'],
    [13.4, 10.2, 0, 'empodium'],
    [-8.0, 15.6, 0, 'ursinia'],
    [8.0, 15.8, 0, 'fern'],
  ],
  { x: 21.2, zMin: -14.4, zMax: 17.0 },
)

// ---------------------------------------------------------------- stage 6: citadel

export const FINAL = build(
  [
    // fire pits beside the braziers
    { name: 'firePit', x: -14.2, z: 7.0, rotY: 0.4 },
    { name: 'firePit', x: 14.2, z: 6.6, rotY: 1.2 },
    // supplies in the corners
    { name: 'barrel', x: 17.8, z: 12.2 },
    { name: 'crateA', x: 19.0, z: 13.2, rotY: 0.4 },
    { name: 'crateB', x: 16.6, z: 13.6, rotY: 1.3, s: 0.85 },
    { name: 'barrel', x: -17.6, z: -14.6 },
    { name: 'barrel', x: -16.4, z: -15.4, s: 0.95 },
    { name: 'chest', x: -18.4, z: -11.8, rotY: 0.6 },
    { name: 'crateA', x: -15.0, z: -14.2, rotY: 0.3, s: 0.85 },
    // lanterns
    { name: 'lantern', x: -12.9, z: 4.8, rotY: 0.2 },
    { name: 'lantern', x: 12.9, z: 4.8, rotY: -0.2 },
    { name: 'lantern', x: 19.6, z: 10.6 },
    { name: 'lantern', x: 19.6, z: 4.2 },
    // mossy rocks on the lawns
    { name: 'rocksA', x: -18.0, z: 9.8, s: 0.6, rotY: 0.8 },
    { name: 'rocksB', x: 9.6, z: 15.2, s: 0.6, rotY: 2.2 },
    { name: 'rocksA', x: -15.6, z: 15.0, s: 0.6, rotY: 1.4 },
  ],
  [
    [-4.4, -14.2, 0, 'gazania'],
    [4.4, -14.2, 0, 'empodium'],
    [-13.2, 14.0, 0.3, 'fern'],
  ],
  { x: 20.9, zMin: -16.6, zMax: 17.0 },
)
