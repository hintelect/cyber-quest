export const STALL_MS: 20000
export const FADE_MS: 400
export const CREDIT_HOLD_MS: 3000
export const STRINGS: {
  loading: 'Зареждане…'
  status: 'Зареждане'
  ready: 'Играта е готова'
  credit: 'Създадено с Worca'
  creditUrl: 'www.worca.dev'
  creditHref: 'https://worca.dev/'
  errorTitle: string
  errorFailed: string
  errorStalled: string
  retry: 'Опитай отново'
}
export type Phase = 'run' | 'finale' | 'credit' | 'hold' | 'fade' | 'hidden' | 'loading' | 'error'
export type FailKind = 'failed' | 'stalled'
export interface StartupState {
  phase: Phase
  /** last value of (!started || pending > 0) */
  isLoading: boolean
  /** the intro has played once in this page load */
  introPlayed: boolean
  /** ms timestamp of the last progress change / session start */
  lastProgressAt: number
  fadeEndsAt: number | null
  fail: FailKind | null
  /** ms of the credit hold still to count, as of holdSince; null before script end; 0 = hold count complete */
  holdLeftMs: number | null
  /** timestamp the hold count last (re)started; null while paused (tab hidden) or not counting */
  holdSince: number | null
}
export type StartupEvent =
  | { type: 'loading'; loading: boolean; now: number }
  | { type: 'progress'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'visibility'; hidden: boolean; now: number }
  | { type: 'fail'; kind: FailKind; now: number }
  | { type: 'script'; phase: 'finale' | 'credit' | 'end'; now: number }
export function initialStartup(now: number): StartupState
export function startupReducer(s: StartupState, e: StartupEvent): StartupState
export function nextDeadline(s: StartupState): number | null
export function statusText(s: StartupState): string
export function isStartupCovering(s: StartupState): boolean
export type KeyAction = 'pass' | 'stop' | 'swallow'
export function keyAction(
  s: StartupState,
  k: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; inLoader: boolean },
): KeyAction
export interface ProgressSnap {
  loaded: number
  total: number
}
export function sessionPct(cur: ProgressSnap, base: ProgressSnap, prevBest: number): number
