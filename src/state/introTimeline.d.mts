export const PORTAL_T: readonly number[]
export const PORTAL_NAMES: readonly ['Пароли', 'Съобщения', 'Измами', 'Сърфиране']
export const T: Readonly<{
  RUN_END: number
  FINALE_END: number
  arrive: number
  open: number
  rays: number
  badge: number
  badgeLand: number
  WHOOSH: number
  SCENE: number
  VORTEX: number
  ASSEMBLE: number
  END: number
}>
export const INTRO_MS: 9500
export const HERO_FINAL_X: number
export const DUST_SLOTS: number
export const CONFETTI_N: number

export interface Piece {
  id: string
  w: number
  h: number
  fx: number
  fy: number
  rot: number
  z: number
  pop: number
}
export const PIECES: readonly Piece[]

export interface World {
  portals: { i: number; t: number; x: number; name: string }[]
  shield: { t: number; x: number; y: number; stage: number }
  key: { t: number; x: number; y: number; stage: number }
  bugs: { i: number; t: number; x: number; stage: number; fate: 'bash' }[]
  chest: { x: number }
}
export const WORLD: Readonly<World>

export type IntroPhase = 'run' | 'finale' | 'credit' | 'hold'
export interface Metrics {
  cw: number
  ch: number
  view: number
  u: number
  sceneLeft: number
  sceneTop: number
  sceneH: number
}
export interface Theme {
  o: number[]
  idx: number
  start: number
}
export interface Hero {
  x: number
  y: number
  sx: number
  sy: number
  rot: number
  step: number
  pose: 'run' | 'bash' | 'brake' | 'idle' | 'cheer'
  face: 'side' | 'front'
  shield: boolean
  key: boolean
}
export interface Fx {
  lid: number
  rays: number
  raysRot: number
  badgeY: number
  badgeS: number
  badgeO: number
  flash: number
  flashK: number
  flashX: number
  portals: { x: number; lit: number; o: number }[]
}
export interface CreditPiece {
  id: string
  x: number
  y: number
  s: number
  rot: number
  o: number
  zi: number
  tf: string
}
export interface Credit {
  k: number
  cu: number
  hw: number
  hh: number
  whoosh: { o: number; k: number; x: number; y: number; R: number }
  pieces: CreditPiece[]
  vortex: { o: number; r: number; spin: number; pulse: number }
  flash: number
  glow: number
  lt: number
  iris: number
}
export interface Particle {
  id: number
  x: number
  y: number
  s: number
  rot: number
  o: number
  kind?: string
  size?: number
}
export interface Frame {
  t: number
  dt: number
  phase: IntroPhase
  reduced: boolean
  progress: number
  pct: number
  u: number
  view: number
  cam: number
  lcam: number
  stage: number
  theme: number[]
  shake: { x: number; y: number }
  hero: Hero
  fx: Fx
  credit: Credit
  scene: 'game' | 'credit'
  particles: { dust: Particle[]; confetti: Particle[]; sparkles: Particle[] }
}

export function clamp(v: number, a: number, b: number): number
export function ramp(t: number, a: number, b: number): number
export function mulberry32(seed: number): () => number
export function phaseAt(t: number): IntroPhase
export function progressAt(t: number): number
export function pulseAt(t: number, beatT: number, durS: number): number
export function camAt(t: number, view: number, reduced: boolean): number
export function themeState(t: number, reduced: boolean): Theme
export function heroState(t: number, reduced: boolean): Hero
export function fxState(t: number, cam: number, theme: Theme, view: number, reduced: boolean): Fx
export function shakeAt(t: number, reduced: boolean): { x: number; y: number }
export function badgeOnScreen(m: Metrics, cam: number): { x: number; y: number; R: number }
export function creditState(t: number, m: Metrics, cam: number, reduced: boolean): Credit
export function eyeFromRects(
  line: { left: number; top: number; width: number; height: number },
  root: { left: number; top: number },
): { x: number; y: number }
export function dustAt(t: number, reduced: boolean): Particle[]
export function confettiAt(t: number, reduced: boolean): Particle[]
export const SPARKLES: readonly { id: number; t: number; x: number; y: number; size: number; white: boolean; dir: number }[]
export function sparklesAt(t: number, reduced: boolean): Particle[]
export function buildFrame(t: number, dt: number, reduced: boolean, m: Metrics): Frame
