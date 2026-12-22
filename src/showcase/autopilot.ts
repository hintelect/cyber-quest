/**
 * Showcase runner and public control API (`window.__showcase`). Loaded as a lazy chunk by main.tsx, only when
 * boot.ts enabled showcase mode (storage isolated).
 */
import './showcase.css'
import { runtime } from '../game/runtime'
import { resetJoystick } from '../state/input'
import { useLoading } from '../state/loading'
import { abortError, throwIfAborted, waitFor } from './dom'
import type { ShowcaseParams } from './params'
import { resolveStep, STEP_DEFS, STEP_NAMES, type StepName } from './steps'
import { TOUR, type StepCtx } from './tour'

export type ShowcaseStatus = 'booting' | 'preparing' | 'ready' | 'running' | 'paused' | 'done' | 'error'

export interface ShowcaseState {
  index: number
  name: StepName
  status: ShowcaseStatus
  playing: boolean
  warnings: string[]
  error: string | null
}

export interface ShowcaseApi {
  readonly steps: readonly StepName[]
  /** Lands on the step's start state and sets data-showcase-step; keeps playing if it was playing. */
  goto(ref: number | StepName): Promise<ShowcaseState>
  /** Runs from the current step to the end; resumes if paused. */
  play(): void
  /** Halts at the next await point and releases the joystick. */
  pause(): void
  /** goto(index + 1); at the last step resolves with the state unchanged. */
  next(): Promise<ShowcaseState>
  /** A fresh copy of the state. */
  state(): ShowcaseState
  /** Capture-script helpers (showcase only). */
  readonly debug: { player(): { x: number; z: number } }
}

declare global {
  interface Window {
    __showcase?: ShowcaseApi
  }
}

const LAST = STEP_DEFS.length - 1
const root = () => document.documentElement

const state: ShowcaseState = { index: 0, name: STEP_NAMES[0], status: 'booting', playing: false, warnings: [], error: null }
let ctrl: AbortController | null = null
let loopRunning = false
let paused = false
let waiters: (() => void)[] = []

const snapshot = (): ShowcaseState => ({ ...state, warnings: [...state.warnings] })

function update(patch: Partial<ShowcaseState>) {
  Object.assign(state, patch)
  const d = root().dataset
  d.showcaseStatus = state.status
  d.showcaseIndex = String(state.index)
}

/** Marks a step's start state as on screen. */
function land(i: number) {
  update({ index: i, name: STEP_NAMES[i] })
  root().dataset.showcaseStep = STEP_NAMES[i]
}

function warn(msg: string) {
  state.warnings.push(msg)
  console.warn(`[showcase] ${msg}`)
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

function releaseWaiters() {
  const w = waiters
  waiters = []
  for (const f of w) f()
}

/** Blocks while paused; rejects on abort. */
async function gate(signal: AbortSignal) {
  while (paused) {
    throwIfAborted(signal)
    await new Promise<void>((resolve) => {
      const release = () => {
        signal.removeEventListener('abort', release)
        resolve()
      }
      waiters.push(release)
      signal.addEventListener('abort', release, { once: true })
    })
  }
  throwIfAborted(signal)
}

function makeCtx(signal: AbortSignal, turbo: boolean): StepCtx {
  return {
    signal,
    turbo,
    warn,
    sleep: async (ms) => {
      throwIfAborted(signal)
      if (ms > 0) {
        await new Promise<void>((resolve, reject) => {
          const onAbort = () => {
            clearTimeout(t)
            reject(abortError())
          }
          const t = setTimeout(() => {
            signal.removeEventListener('abort', onAbort)
            resolve()
          }, ms)
          signal.addEventListener('abort', onAbort, { once: true })
        })
      }
      await gate(signal)
    },
  }
}

function fail(e: unknown) {
  resetJoystick()
  releaseWaiters()
  const msg = e instanceof Error ? e.message : String(e)
  update({ status: 'error', error: `${state.name}: ${msg}`, playing: false })
  console.error('[showcase]', e)
}

async function runLoop(c: AbortController) {
  loopRunning = true
  const ctx = makeCtx(c.signal, false)
  try {
    while (state.index < LAST) {
      await gate(c.signal)
      await TOUR[STEP_NAMES[state.index]].run(ctx)
      throwIfAborted(c.signal)
      land(state.index + 1)
    }
    await TOUR[STEP_NAMES[LAST]].run(ctx)
    throwIfAborted(c.signal)
    update({ status: 'done', playing: false })
  } catch (e) {
    if (!c.signal.aborted && !isAbort(e)) fail(e)
  } finally {
    if (ctrl === c) loopRunning = false
    resetJoystick()
  }
}

async function goto(ref: number | StepName): Promise<ShowcaseState> {
  const i = resolveStep(ref)
  if (i < 0) throw new Error(`showcase: unknown step "${String(ref)}"`)
  ctrl?.abort()
  const c = new AbortController()
  ctrl = c
  loopRunning = false
  paused = false
  releaseWaiters()
  resetJoystick()
  update({ status: 'preparing', error: null, index: i, name: STEP_NAMES[i] })
  const ctx = makeCtx(c.signal, false)
  try {
    let j = i
    while (!STEP_DEFS[j].hasPrepare) j--
    await TOUR[STEP_NAMES[j]].prepare!(ctx)
    const turbo = { ...ctx, turbo: true }
    for (let k = j; k < i; k++) await TOUR[STEP_NAMES[k]].run(turbo)
    throwIfAborted(c.signal)
  } catch (e) {
    if (c.signal.aborted || isAbort(e)) throw abortError()
    fail(e)
    throw e
  }
  land(i)
  update({ status: state.playing ? 'running' : 'ready' })
  if (state.playing) void runLoop(c)
  return snapshot()
}

function play() {
  if (loopRunning && paused) {
    paused = false
    update({ status: 'running', playing: true })
    releaseWaiters()
    return
  }
  if (loopRunning) return
  update({ playing: true })
  // a goto in flight starts the loop itself when it lands
  if (state.status === 'preparing') return
  if (state.status === 'error') {
    // the failed step's start state was never reached: rebuild it, then the loop starts on landing
    goto(state.index).catch(() => {})
    return
  }
  update({ status: 'running', error: null })
  void runLoop(ctrl ?? (ctrl = new AbortController()))
}

function pause() {
  // a goto in flight that would start playing on landing: park on ready instead
  if (!loopRunning && state.status === 'preparing' && state.playing) update({ playing: false })
  if (!loopRunning || paused) return
  paused = true
  resetJoystick()
  update({ status: 'paused', playing: false })
}

function next(): Promise<ShowcaseState> {
  return state.index >= LAST ? Promise.resolve(snapshot()) : goto(state.index + 1)
}

let started = false

export function startShowcase(p: ShowcaseParams): void {
  if (started) return
  started = true
  window.__showcase = {
    steps: STEP_NAMES,
    goto,
    play,
    pause,
    next,
    state: snapshot,
    debug: { player: () => ({ x: runtime.player.x, z: runtime.player.z }) },
  }
  update({ status: 'booting' })
  const bad = STEP_DEFS.find((d) => !!TOUR[d.name].prepare !== d.hasPrepare)
  if (bad) {
    update({ status: 'error', error: `showcase: step table mismatch at "${bad.name}"` })
    return
  }
  void (async () => {
    try {
      const boot = new AbortController()
      await waitFor(() => useLoading.getState().started && useLoading.getState().pending === 0, {
        signal: boot.signal,
        timeoutMs: 60000,
        label: 'first scene',
      })
    } catch (e) {
      fail(e)
      return
    }
    let start = 0
    if (p.step !== null) {
      const i = resolveStep(p.step)
      if (i < 0) warn(`unknown-step:${p.step}`)
      else start = i
    }
    try {
      await goto(start)
    } catch {
      return // goto already recorded the error (or a newer goto superseded it)
    }
    if (p.autoplay) play()
  })()
}
