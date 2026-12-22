export const IDLE_MS: number
export const FADE_IN_MS: number
export const FADE_OUT_MS: number
export const MOVE_PX: number
export const MOVE_GRACE_MS: number
export const SWALLOW_MS: number
export const IDLE_STRINGS: { readonly on: string; readonly off: string }

export type IdlePhase = 'off' | 'in' | 'on' | 'out'
export type IdleInput =
  | { kind: 'move'; x: number; y: number }
  | { kind: 'pointerdown'; id: number }
  | { kind: 'pointerup'; id: number }
  | { kind: 'touchstart' }
  | { kind: 'touchend' }
  | { kind: 'mousedown' }
  | { kind: 'mouseup' }
  | { kind: 'click' }
  | { kind: 'keydown'; code: string; repeat: boolean; passthrough: boolean }
  | { kind: 'keyup'; code: string }
  | { kind: 'keypress'; code: string }
  | { kind: 'wheel' }
  | { kind: 'blur' }
export type IdleAction = 'pass' | 'stop' | 'swallow'
export interface IdleState {
  phase: IdlePhase
  at: number
  since: number
  acc: number
  hidden: boolean
  blocked: boolean
  keys: string[]
  pointers: number[]
  wakeKey: string | null
  pointerTail: boolean
  tailUntil: number
  origin: { x: number; y: number } | null
}
export type IdleEvent =
  | { type: 'tick'; now: number }
  | { type: 'visibility'; hidden: boolean; now: number }
  | { type: 'blocked'; blocked: boolean; now: number }
  | { type: 'input'; input: IdleInput; now: number }

export function initialIdle(now: number, opts?: { hidden?: boolean; blocked?: boolean }): IdleState
export function idleReducer(s: IdleState, e: IdleEvent): IdleState
export function idleAction(s: IdleState, input: IdleInput, now: number): IdleAction
export function nextIdleDeadline(s: IdleState): number | null
export function isSaverShown(s: IdleState): boolean
export function isSaverCovering(s: IdleState): boolean
export function createIdleRunner(opts: {
  now: () => number
  setTimer: (fn: () => void, ms: number) => unknown
  clearTimer: (h: unknown) => void
  onChange: (s: IdleState, prev: IdleState) => void
  initial?: IdleState
}): {
  dispatch(e: IdleEvent): void
  input(i: IdleInput): IdleAction
  getState(): IdleState
  stop(): void
}
