import type { Frame, Metrics } from './introTimeline.mjs'

export interface ClockDeps {
  raf(cb: (now: number) => void): number
  caf(id: number): void
  now(): number
  doc: {
    readonly hidden: boolean
    addEventListener(t: 'visibilitychange', h: () => void): void
    removeEventListener(t: 'visibilitychange', h: () => void): void
  }
}
export interface IntroClock {
  /** t=0, emits frame 0, schedules */
  start(): void
  /** cancels rAF and the listener; afterwards no callback ever fires */
  stop(): void
  /** re-emits a frame at the current t (resize / font load); never advances t */
  redraw(): void
  subscribe(fn: (f: Frame) => void): () => void
  readonly t: number
}
export function createIntroClock(o: {
  reduced: boolean
  measure: () => Metrics
  onPhase: (p: 'finale' | 'credit' | 'end') => void
  deps?: ClockDeps
}): IntroClock
