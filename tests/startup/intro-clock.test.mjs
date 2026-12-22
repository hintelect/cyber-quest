import test from 'node:test'
import assert from 'node:assert/strict'
import { createIntroClock } from '../../src/state/introClock.mjs'

const M = { cw: 1000, ch: 600, view: 100, u: 10, sceneLeft: 0, sceneTop: 0, sceneH: 400 }

function rig() {
  const q = new Map()
  let id = 0
  let clock = 0
  const listeners = new Set()
  const doc = {
    hidden: false,
    addEventListener: (_t, h) => listeners.add(h),
    removeEventListener: (_t, h) => listeners.delete(h),
  }
  const deps = {
    raf: (cb) => { q.set(++id, cb); return id },
    caf: (i) => { q.delete(i) },
    now: () => clock,
    doc,
  }
  const phases = []
  const c = createIntroClock({ reduced: false, measure: () => M, onPhase: (p) => phases.push(p), deps })
  const frames = []
  c.subscribe((f) => frames.push(f))
  /** advance wall clock by ms and run the pending frame */
  const step = (ms) => {
    clock += ms
    const [i, cb] = [...q][0] ?? []
    if (!cb) return false
    q.delete(i)
    cb(clock)
    return true
  }
  const setHidden = (h) => { doc.hidden = h; for (const l of [...listeners]) l() }
  return { c, q, step, phases, frames, doc, listeners, setHidden, tickTo: (ms) => { for (let i = 0; i < ms / 16 + 5; i++) step(16) } }
}

test('start emits frame 0 and schedules; dt is capped at 0.05', () => {
  const r = rig()
  r.c.start()
  assert.equal(r.frames.length, 1)
  assert.equal(r.frames[0].t, 0)
  r.step(1000)
  assert.equal(r.c.t, 0.05)
  assert.equal(r.frames.at(-1).dt, 0.05)
})

test('onPhase fires finale, credit, end once each; no raf after end; t stays 9.5', () => {
  const r = rig()
  r.c.start()
  while (r.step(16)) { /* run to the end */ }
  assert.deepEqual(r.phases, ['finale', 'credit', 'end'])
  assert.equal(r.c.t, 9.5)
  assert.equal(r.q.size, 0)
  assert.equal(r.frames.at(-1).phase, 'hold')
  assert.ok(r.frames.every((f) => f.t <= 9.5))
  const n = r.frames.length
  assert.equal(r.step(16), false)
  assert.equal(r.frames.length, n)
})

test('hidden cancels the pending raf; visible resumes without a t jump', () => {
  const r = rig()
  r.c.start()
  r.step(16)
  const t0 = r.c.t
  r.setHidden(true)
  assert.equal(r.q.size, 0)
  r.step(60000)
  assert.equal(r.c.t, t0)
  r.setHidden(false)
  assert.equal(r.q.size, 1)
  r.step(16)
  assert.ok(Math.abs(r.c.t - t0 - 0.016) < 1e-9)
})

test('stop() cancels, removes the listener and silences later callbacks', () => {
  const r = rig()
  r.c.start()
  r.step(16)
  const n = r.frames.length
  r.c.stop()
  assert.equal(r.q.size, 0)
  assert.equal(r.listeners.size, 0)
  r.c.redraw()
  assert.equal(r.frames.length, n)
  assert.deepEqual(r.phases, [])
})

test('redraw emits at the same t; unsubscribe works', () => {
  const r = rig()
  const extra = []
  const off = r.c.subscribe((f) => extra.push(f.t))
  r.c.start()
  r.step(16)
  const t = r.c.t
  r.c.redraw()
  assert.equal(r.frames.at(-1).t, t)
  assert.equal(r.c.t, t)
  off()
  const n = extra.length
  r.c.redraw()
  assert.equal(extra.length, n)
})
