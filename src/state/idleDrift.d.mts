export const FPS: number
export const FRAME_MS: number
export const MAX_DT: number
export const SKIP_EPS_MS: number
export const CARD_CYCLE_S: number

export type SymbolId =
  | 'robot' | 'shield' | 'key' | 'lock' | 'server' | 'browser' | 'fakesite' | 'rosette' | 'chest' | 'chat' | 'glitch' | 'portal'
export type PieceSize = 's' | 'm' | 'l' | 'xl'
export type LayerName = 'far' | 'mid' | 'near'
export interface Piece {
  sym: SymbolId
  x: number
  y: number
  size: PieceSize
  color?: string
}
export const LAYERS: Readonly<Record<LayerName, readonly Piece[]>>
export const LAYER_OPACITY: Readonly<Record<LayerName, number>>
export const RSPOTS: ReadonlyArray<readonly [number, number]>

export function mulberry32(seed: number): () => number
export interface Star {
  x: number
  y: number
  o: number
  size: number
  sparkle: boolean
  group: 0 | 1 | 2 | 3
}
export function makeStars(seed?: number): Star[]
export function twinkle(group: number, t: number): number

export function pieceOffset(
  layer: LayerName, i: number, piece: Piece, t: number, W: number, H: number, w: number,
): { x: number; y: number; rot: number }

export interface Bounds { mx: number; my: number }
export interface Bounce { ox: number; oy: number; vx: number; vy: number }
export function bounceBounds(W: number, H: number, w: number, h: number): Bounds
export function initialBounce(rand: () => number, b: Bounds): Bounce
export function bounceStep(st: Bounce, dt: number, W: number, H: number, b: Bounds): Bounce
export function clampBounce(st: Bounce, b: Bounds): Bounce

export function reducedCardStep(s: number, spot: number): { spot: number; hidden: boolean }
export function spotOffset(spot: number, W: number, H: number, b: Bounds): { ox: number; oy: number }

export interface FrameDeps {
  raf(cb: (now: number) => void): number
  caf(id: number): void
  now(): number
  doc: {
    readonly hidden: boolean
    addEventListener(t: 'visibilitychange', h: () => void): void
    removeEventListener(t: 'visibilitychange', h: () => void): void
  }
}
export function createFrameClock(o: { onFrame: (t: number, dt: number) => void; deps?: FrameDeps }): {
  start(): void
  stop(): void
  readonly t: number
}
