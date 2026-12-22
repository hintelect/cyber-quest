// Hand-placed Poly Haven decoration for the lobby and the academy (metres; keeps clear of stations, portals and paths).
import type { ModelKey } from '../game/models'
import type { Circle } from './layout'

export interface DecorItem {
  name: ModelKey
  x: number
  z: number
  y?: number
  rotY?: number
  s?: number
}

const rad = (d: number) => (d * Math.PI) / 180
const pol = (aDeg: number, r: number): [number, number] => [Math.sin(rad(aDeg)) * r, -Math.cos(rad(aDeg)) * r]

/** A planter box with a plant on top: [x, z, rotY, plant]. */
export type PlanterPlant = 'fern' | 'gazania' | 'ursinia' | 'empodium'
export type Planter = [number, number, number, PlanterPlant]

// ---------------------------------------------------------------- lobby

/** Planters on the grass ring at the front edge of the plaza (tangent to the circle). */
export const LOBBY_PLANTERS: Planter[] = [118, 140, 162, -118, -140, -162].map((a, i) => {
  const [x, z] = pol(a, 11.4)
  return [x, z, -rad(a), i % 2 ? 'gazania' : 'fern']
})

export const LOBBY_DECOR: DecorItem[] = [
  // potted plants + lanterns beside the benches
  { name: 'pottedPlant', x: -9.2, z: 0.4 },
  { name: 'pottedPlant', x: 9.2, z: 0.4, s: 1.1 },
  { name: 'clayPot', x: -9.4, z: 4.6, s: 1 },
  { name: 'clayPot', x: 9.4, z: 4.6, s: 1 },
  { name: 'lantern', x: -10.6, z: 4.4, rotY: 0.5 },
  { name: 'lantern', x: 10.6, z: 4.4, rotY: -0.4 },
  // barrel + crate stacks just outside the walkable plaza
  { name: 'barrel', x: -17.4, z: 6.8, s: 1 },
  { name: 'barrel', x: -18.5, z: 7.9, s: 0.95, rotY: 1 },
  { name: 'crateA', x: -16.8, z: 8.4, rotY: 0.4 },
  { name: 'crateB', x: -18.3, z: 5.4, rotY: 1.9 },
  { name: 'crateA', x: 17.2, z: 7.2, rotY: -0.3 },
  { name: 'crateB', x: 18.5, z: 8.4, rotY: 0.6, s: 0.9 },
  { name: 'barrel', x: 16.6, z: 8.8, s: 1.05 },
  // mossy rocks in the field
  { name: 'rocksA', x: -19.5, z: 7.0, rotY: 0.3 },
  { name: 'rocksB', x: 20.5, z: 6.5, rotY: 2.0 },
  { name: 'rocksB', x: -9.5, z: 18.8, rotY: 0.8 },
  { name: 'rocksA', x: 10.0, z: 19.0, rotY: 3.0 },
  { name: 'rocksA', x: -24.5, z: -3.0, rotY: 1.2, s: 1.2 },
  { name: 'rocksB', x: 25.0, z: -3.5, rotY: 0.2, s: 1.2 },
]

/** Small collision circles for decor inside the walkable plaza. */
export const LOBBY_DECOR_OBSTACLES: Circle[] = [
  ...LOBBY_PLANTERS.map(([x, z]) => ({ x, z, r: 0.9 })),
  { x: -9.2, z: 0.4, r: 0.55 },
  { x: 9.2, z: 0.4, r: 0.55 },
  { x: -9.4, z: 4.6, r: 0.4 },
  { x: 9.4, z: 4.6, r: 0.4 },
  { x: -10.6, z: 4.4, r: 0.3 },
  { x: 10.6, z: 4.4, r: 0.3 },
]

// ---------------------------------------------------------------- academy

export const ACADEMY_PLANTERS: Planter[] = [
  [-3.5, -11.0, 0, 'gazania'],
  [3.5, -11.0, 0, 'fern'],
  [-12.8, -0.4, Math.PI / 2, 'fern'],
  [12.8, -5.2, Math.PI / 2, 'gazania'],
]

export const ACADEMY_DECOR: DecorItem[] = [
  // lanterns flanking the entrance path
  { name: 'lantern', x: -2.3, z: -11.1, rotY: 0.3 },
  { name: 'lantern', x: 2.3, z: -11.1, rotY: -0.3 },
  // supplies near the outer stations
  { name: 'barrel', x: -12.6, z: -7.4 },
  { name: 'crateA', x: -12.4, z: -5.7, rotY: 1.4, s: 0.9 },
  { name: 'chest', x: 12.4, z: -7.0, rotY: -2.1 },
  { name: 'barrel', x: 12.8, z: -3.0, s: 0.95 },
  { name: 'crateB', x: -12.5, z: -3.2, rotY: 0.2, s: 0.9 },
  // potted plants by the lobby gate
  { name: 'pottedPlant', x: -3.0, z: 10.2 },
  { name: 'pottedPlant', x: 3.0, z: 10.2, s: 1.1 },
  // mossy rocks outside the fence
  { name: 'rocksA', x: -18.8, z: -2.5, s: 0.8, rotY: 0.6 },
  { name: 'rocksB', x: 18.8, z: -2.0, s: 0.8, rotY: 2.2 },
  { name: 'rocksB', x: -14.6, z: 16.6, s: 0.8, rotY: 1.0 },
  { name: 'rocksA', x: 14.6, z: 17.4, s: 0.8, rotY: 2.8 },
]

export const ACADEMY_DECOR_OBSTACLES: Circle[] = [
  { x: -12.6, z: -7.4, r: 0.5 },
  { x: -12.4, z: -5.7, r: 0.5 },
  { x: 12.4, z: -7.0, r: 0.7 },
  { x: 12.8, z: -3.0, r: 0.5 },
  { x: -12.5, z: -3.2, r: 0.5 },
  { x: -3.0, z: 10.2, r: 0.5 },
  { x: 3.0, z: 10.2, r: 0.5 },
  { x: -3.5, z: -11.0, r: 0.9 },
  { x: 3.5, z: -11.0, r: 0.9 },
]

/** Circles where the generated academy forest must stay clear of the rocks. */
export const ACADEMY_ROCK_CLEAR: Circle[] = ACADEMY_DECOR.filter((d) => d.name.startsWith('rocks')).map((d) => ({ x: d.x, z: d.z, r: 3.2 }))

/** Models to preload per scene. */
export const LOBBY_MODELS: ModelKey[] = ['streetLamp', 'bench', 'planterBox', 'fern', 'gazania', 'pottedPlant', 'clayPot', 'lantern', 'barrel', 'crateA', 'crateB', 'rocksA', 'rocksB']
export const ACADEMY_MODELS: ModelKey[] = [...LOBBY_MODELS, 'chest']
