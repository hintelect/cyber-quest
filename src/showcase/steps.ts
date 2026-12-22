/** The showcase step table (pure). Implementations live in tour.ts; see SHOWCASE.md for what each step shows. */
import type { Featured } from './seed'

export interface StepDef {
  name: string
  /** has its own prepare (can be jumped to directly); otherwise `goto` fast-forwards from the previous step */
  hasPrepare: boolean
  /** its run walks the hero (never fast-forwarded) */
  walks: boolean
  /** featured missions completed before this step's start state */
  done: readonly Featured[]
}

const D0: readonly Featured[] = []
const D1: readonly Featured[] = [5]
const D2: readonly Featured[] = [5, 7]
const D3: readonly Featured[] = [5, 7, 12]
const D4: readonly Featured[] = [5, 7, 12, 19]

export const STEP_DEFS = [
  { name: 'start', hasPrepare: true, walks: false, done: D0 },
  { name: 'lobby', hasPrepare: true, walks: true, done: D0 },
  { name: 'messages', hasPrepare: true, walks: true, done: D0 },
  { name: 'phishing-mistake', hasPrepare: true, walks: false, done: D0 },
  { name: 'mission-phishing', hasPrepare: true, walks: false, done: D0 },
  { name: 'phishing-complete', hasPrepare: false, walks: false, done: D0 },
  { name: 'portal-privacy', hasPrepare: true, walks: true, done: D1 },
  { name: 'privacy', hasPrepare: true, walks: true, done: D1 },
  { name: 'mission-privacy', hasPrepare: true, walks: false, done: D1 },
  { name: 'privacy-complete', hasPrepare: false, walks: false, done: D1 },
  { name: 'portal-scams', hasPrepare: true, walks: true, done: D2 },
  { name: 'scams', hasPrepare: true, walks: true, done: D2 },
  { name: 'scams-mistake', hasPrepare: true, walks: false, done: D2 },
  { name: 'mission-scams', hasPrepare: true, walks: false, done: D2 },
  { name: 'scams-complete', hasPrepare: false, walks: false, done: D2 },
  { name: 'final', hasPrepare: true, walks: true, done: D3 },
  { name: 'mission-final', hasPrepare: true, walks: false, done: D3 },
  { name: 'final-complete', hasPrepare: false, walks: false, done: D3 },
  { name: 'certificate', hasPrepare: false, walks: false, done: D4 },
] as const satisfies readonly StepDef[]

export type StepName = (typeof STEP_DEFS)[number]['name']

export const STEP_NAMES: readonly StepName[] = STEP_DEFS.map((s) => s.name)

/** Step index for an index or a name; -1 when out of range or unknown. */
export function resolveStep(ref: number | string): number {
  if (typeof ref === 'number') return Number.isInteger(ref) && ref >= 0 && ref < STEP_DEFS.length ? ref : -1
  return STEP_NAMES.indexOf(ref as StepName)
}
