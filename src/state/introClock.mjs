// The ONE requestAnimationFrame loop of the loader. Time only advances while the tab is visible,
// each step is capped (a long gap never jumps the script) and the script never loops.
import { T, buildFrame } from './introTimeline.mjs'

const MAX_DT = 0.05
const BOUNDARIES = [
  [T.RUN_END, 'finale'],
  [T.FINALE_END, 'credit'],
  [T.END, 'end'],
]

function defaultDeps() {
  return {
    raf: (cb) => window.requestAnimationFrame(cb),
    caf: (id) => window.cancelAnimationFrame(id),
    now: () => performance.now(),
    doc: document,
  }
}

export function createIntroClock({ reduced, measure, onPhase, deps }) {
  const d = deps ?? defaultDeps()
  const subs = new Set()
  let t = 0
  let last = 0
  let raf = 0
  let stopped = false
  let started = false
  let nextBoundary = 0

  function emit(dt) {
    if (stopped) return
    const frame = buildFrame(t, dt, reduced, measure())
    for (const fn of [...subs]) fn(frame)
  }
  function schedule() {
    if (stopped || raf || d.doc.hidden || t >= T.END) return
    raf = d.raf(tick)
  }
  function tick(now) {
    raf = 0
    if (stopped) return
    const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000))
    last = now
    t = Math.min(T.END, t + dt)
    while (nextBoundary < BOUNDARIES.length && t >= BOUNDARIES[nextBoundary][0]) {
      onPhase(BOUNDARIES[nextBoundary][1])
      nextBoundary++
      if (stopped) return
    }
    emit(dt)
    schedule()
  }
  function onVisibility() {
    if (stopped) return
    if (d.doc.hidden) {
      if (raf) d.caf(raf)
      raf = 0
    } else {
      last = d.now()
      schedule()
    }
  }

  return {
    start() {
      if (started || stopped) return
      started = true
      t = 0
      last = d.now()
      d.doc.addEventListener('visibilitychange', onVisibility)
      emit(0)
      schedule()
    },
    stop() {
      stopped = true
      if (raf) d.caf(raf)
      raf = 0
      d.doc.removeEventListener('visibilitychange', onVisibility)
      subs.clear()
    },
    redraw() {
      emit(0)
    },
    subscribe(fn) {
      subs.add(fn)
      return () => subs.delete(fn)
    },
    get t() {
      return t
    },
  }
}
