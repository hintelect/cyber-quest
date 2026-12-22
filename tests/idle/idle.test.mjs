import test from 'node:test'
import assert from 'node:assert/strict'
import {
  IDLE_MS, FADE_IN_MS, FADE_OUT_MS, MOVE_PX, MOVE_GRACE_MS, SWALLOW_MS, IDLE_STRINGS,
  initialIdle, idleReducer, idleAction, nextIdleDeadline, isSaverShown, isSaverCovering, createIdleRunner,
} from '../../src/state/idle.mjs'

const input = (s, i, now) => idleReducer(s, { type: 'input', input: i, now })
const tick = (s, now) => idleReducer(s, { type: 'tick', now })
const key = (code, extra = {}) => ({ kind: 'keydown', code, repeat: false, passthrough: false, ...extra })
const toIn = (t0 = 0) => tick(initialIdle(t0), t0 + IDLE_MS)
const toOn = () => tick(toIn(), IDLE_MS + FADE_IN_MS)

test('initialIdle: off, nothing held, deadline at now + IDLE_MS', () => {
  const s = initialIdle(500)
  assert.equal(s.phase, 'off')
  assert.deepEqual(s.keys, [])
  assert.deepEqual(s.pointers, [])
  assert.equal(nextIdleDeadline(s), 500 + IDLE_MS)
  assert.equal(IDLE_MS, 60_000)
  assert.equal(isSaverShown(s), false)
})

test('enters in exactly at IDLE_MS of visible idle time, not 1 ms before', () => {
  const s = initialIdle(0)
  assert.equal(tick(s, IDLE_MS - 1), s)
  const n = tick(s, IDLE_MS)
  assert.equal(n.phase, 'in')
  assert.equal(n.at, IDLE_MS)
  assert.equal(isSaverShown(n), true)
})

test('any input while off resets the idle clock', () => {
  const inputs = [
    { kind: 'move', x: 1, y: 1 }, key('KeyA'), { kind: 'pointerdown', id: 1 }, { kind: 'touchstart' }, { kind: 'wheel' },
  ]
  for (const i of inputs) {
    const s = input(initialIdle(0), i, 30_000)
    assert.equal(s.since, 30_000)
    assert.equal(s.acc, 0)
  }
})

test('held key / pointer gives no deadline; release restarts; blur clears held', () => {
  let s = input(initialIdle(0), key('KeyW'), 1000)
  assert.equal(nextIdleDeadline(s), null)
  s = input(s, { kind: 'keyup', code: 'KeyW' }, 5000)
  assert.equal(nextIdleDeadline(s), 5000 + IDLE_MS)
  s = input(s, { kind: 'pointerdown', id: 3 }, 6000)
  assert.equal(nextIdleDeadline(s), null)
  s = input(s, { kind: 'blur' }, 7000)
  assert.deepEqual(s.pointers, [])
  assert.equal(nextIdleDeadline(s), 7000 + IDLE_MS)
  s = input(s, key('KeyW'), 8000)
  s = input(s, { kind: 'pointerup', id: 9 }, 8100)
  assert.equal(nextIdleDeadline(s), null)
})

test('hidden pauses accumulation: 30 s + 10 min hidden + 30 s = in', () => {
  let s = initialIdle(0)
  s = idleReducer(s, { type: 'visibility', hidden: true, now: 30_000 })
  assert.equal(nextIdleDeadline(s), null)
  s = idleReducer(s, { type: 'visibility', hidden: false, now: 30_000 + 600_000 })
  const d = nextIdleDeadline(s)
  assert.equal(d, 630_000 + 30_000)
  assert.equal(tick(s, d - 1), s)
  assert.equal(tick(s, d).phase, 'in')
})

test('blocked: no deadline, unblock restarts from 0, blocked while shown goes out without a tail', () => {
  let s = idleReducer(initialIdle(0), { type: 'blocked', blocked: true, now: 10_000 })
  assert.equal(nextIdleDeadline(s), null)
  s = idleReducer(s, { type: 'blocked', blocked: false, now: 50_000 })
  assert.equal(nextIdleDeadline(s), 50_000 + IDLE_MS)
  const on = toOn()
  const out = idleReducer(on, { type: 'blocked', blocked: true, now: 70_000 })
  assert.equal(out.phase, 'out')
  assert.equal(out.at, 70_000)
  assert.equal(out.pointerTail, false)
  assert.equal(isSaverCovering(on), true)
})

test('in becomes on after FADE_IN_MS', () => {
  const s = toIn()
  assert.equal(tick(s, IDLE_MS + FADE_IN_MS - 1), s)
  assert.equal(tick(s, IDLE_MS + FADE_IN_MS).phase, 'on')
})

test('each wake input goes out; out becomes off after FADE_OUT_MS', () => {
  const wakes = [{ kind: 'pointerdown', id: 1 }, { kind: 'touchstart' }, { kind: 'mousedown' }, { kind: 'click' }, key('KeyA'), { kind: 'wheel' }]
  for (const w of wakes) {
    for (const base of [toIn(), toOn()]) {
      const t = IDLE_MS + 5000
      const out = input(base, w, t)
      assert.equal(out.phase, 'out', w.kind)
      assert.equal(tick(out, t + FADE_OUT_MS - 1), out)
      const off = tick(out, t + FADE_OUT_MS)
      assert.equal(off.phase, 'off')
      assert.equal(nextIdleDeadline(off), t + FADE_OUT_MS + IDLE_MS)
    }
  }
})

test('moves: ignored in grace, under MOVE_PX ignored, MOVE_PX wakes', () => {
  const s = toIn()
  assert.equal(input(s, { kind: 'move', x: 0, y: 0 }, IDLE_MS + MOVE_GRACE_MS - 1), s)
  const armed = input(s, { kind: 'move', x: 100, y: 100 }, IDLE_MS + MOVE_GRACE_MS)
  assert.deepEqual(armed.origin, { x: 100, y: 100 })
  assert.equal(armed.phase, 'in')
  const small = input(armed, { kind: 'move', x: 100 + MOVE_PX - 1, y: 100 }, IDLE_MS + 2000)
  assert.equal(small.phase, 'in')
  assert.equal(input(armed, { kind: 'move', x: 100 + MOVE_PX, y: 100 }, IDLE_MS + 2000).phase, 'out')
})

test('Escape wakes and is swallowed; waking keydown keyup/keypress swallowed after off, other keyup passes', () => {
  const on = toOn()
  const t = IDLE_MS + 3000
  assert.equal(idleAction(on, key('Escape'), t), 'swallow')
  let s = input(on, key('Escape'), t)
  assert.equal(s.phase, 'out')
  s = tick(s, t + FADE_OUT_MS)
  assert.equal(idleAction(s, { kind: 'keypress', code: 'Escape' }, t + 300), 'swallow')
  assert.equal(idleAction(s, { kind: 'keydown', code: 'Escape', repeat: true, passthrough: false }, t + 300), 'swallow')
  assert.equal(idleAction(s, { kind: 'keyup', code: 'KeyA' }, t + 300), 'pass')
  assert.equal(idleAction(s, { kind: 'keyup', code: 'Escape' }, t + 300), 'swallow')
  const after = input(s, { kind: 'keyup', code: 'Escape' }, t + 300)
  assert.equal(after.wakeKey, null)
  assert.equal(idleAction(after, { kind: 'keyup', code: 'Escape' }, t + 400), 'pass')
})

test('pointer tail: pointerup + click swallowed until SWALLOW_MS after release; later click passes; new pointerdown clears', () => {
  const on = toOn()
  const t = IDLE_MS + 3000
  let s = input(on, { kind: 'pointerdown', id: 1 }, t)
  assert.equal(s.pointerTail, true)
  s = tick(s, t + FADE_OUT_MS)
  assert.equal(s.phase, 'off')
  assert.equal(idleAction(s, { kind: 'pointerup', id: 1 }, t + 2000), 'swallow')
  s = input(s, { kind: 'pointerup', id: 1 }, t + 2000)
  assert.equal(s.pointerTail, false)
  assert.equal(idleAction(s, { kind: 'click' }, t + 2000 + SWALLOW_MS - 1), 'swallow')
  assert.equal(idleAction(s, { kind: 'click' }, t + 2000 + SWALLOW_MS), 'pass')
  s = input(s, { kind: 'pointerdown', id: 2 }, t + 2100)
  assert.equal(idleAction(s, { kind: 'pointerup', id: 2 }, t + 2150), 'pass')
})

test('passthrough keys get stop, not swallow; wheel and moves get stop while shown', () => {
  const on = toOn()
  assert.equal(idleAction(on, key('KeyR', { passthrough: true }), 70_000), 'stop')
  assert.equal(idleAction(on, { kind: 'wheel' }, 70_000), 'stop')
  assert.equal(idleAction(on, { kind: 'move', x: 1, y: 1 }, 70_000), 'stop')
  assert.equal(idleAction(on, { kind: 'click' }, 70_000), 'swallow')
  const out = input(on, key('KeyA'), 70_000)
  assert.equal(idleAction(out, { kind: 'move', x: 1, y: 1 }, 70_050), 'pass')
  assert.equal(idleAction(out, key('F5', { passthrough: true }), 70_050), 'stop')
  assert.equal(idleAction(out, { kind: 'mouseup' }, 70_050), 'swallow')
})

test('while off and outside a tail every action is pass', () => {
  const s = initialIdle(0)
  const all = [
    { kind: 'move', x: 0, y: 0 }, { kind: 'pointerdown', id: 1 }, { kind: 'pointerup', id: 1 }, { kind: 'touchstart' },
    { kind: 'touchend' }, { kind: 'mousedown' }, { kind: 'mouseup' }, { kind: 'click' }, key('KeyE'),
    { kind: 'keyup', code: 'KeyE' }, { kind: 'keypress', code: 'KeyE' }, { kind: 'wheel' }, { kind: 'blur' },
  ]
  for (const i of all) assert.equal(idleAction(s, i, 100), 'pass', i.kind)
})

test('reducer returns the same object for no-op events', () => {
  const s = initialIdle(0)
  assert.equal(tick(s, 10), s)
  assert.equal(idleReducer(s, { type: 'visibility', hidden: false, now: 5 }), s)
  assert.equal(idleReducer(s, { type: 'blocked', blocked: false, now: 5 }), s)
  assert.equal(input(s, { kind: 'blur' }, 5), s)
  const on = toOn()
  assert.equal(tick(on, 99_999), on)
  assert.equal(input(on, { kind: 'keyup', code: 'KeyA' }, 70_000), on)
  assert.equal(IDLE_STRINGS.on, 'Скрийнсейвърът е включен')
  assert.equal(IDLE_STRINGS.off, 'Скрийнсейвърът е изключен')
})

// ---- runner ----
function rig({ early = 1 } = {}) {
  const r = { t: 0, timers: [], setCalls: 0, clearCalls: 0, changes: [] }
  r.now = () => r.t
  r.setTimer = (fn, ms) => {
    r.setCalls++
    const h = { fn, at: r.t + ms, ms, live: true }
    r.timers.push(h)
    return h
  }
  r.clearTimer = (h) => {
    r.clearCalls++
    h.live = false
  }
  /** fires the earliest live timer `early` ms before its time */
  r.fireNext = () => {
    const live = r.timers.filter((h) => h.live).sort((a, b) => a.at - b.at)
    const h = live[0]
    if (!h) return false
    h.live = false
    r.t = Math.max(r.t, h.ms > 1 ? h.at - early : h.at)
    h.fn()
    return true
  }
  r.runner = createIdleRunner({ now: r.now, setTimer: r.setTimer, clearTimer: r.clearTimer, onChange: (s) => r.changes.push(s.phase) })
  return r
}

test('runner: a timer firing 1 ms early still reaches in', () => {
  const r = rig()
  for (let i = 0; i < 5 && r.runner.getState().phase === 'off'; i++) r.fireNext()
  assert.equal(r.runner.getState().phase, 'in')
  assert.ok(r.t >= IDLE_MS)
})

test('runner: early fire during in/out still completes the fade', () => {
  const r = rig()
  while (r.runner.getState().phase !== 'in') r.fireNext()
  while (r.runner.getState().phase === 'in') r.fireNext()
  assert.equal(r.runner.getState().phase, 'on')
  assert.equal(r.runner.input({ kind: 'keydown', code: 'KeyA', repeat: false, passthrough: false }), 'swallow')
  assert.equal(r.runner.getState().phase, 'out')
  let n = 0
  while (r.runner.getState().phase === 'out' && n++ < 5) r.fireNext()
  assert.equal(r.runner.getState().phase, 'off')
})

test('runner: inputs while off do not re-arm; the stale fire re-arms for the later deadline', () => {
  const r = rig({ early: 0 })
  assert.equal(r.setCalls, 1)
  r.t = 30_000
  for (let i = 0; i < 20; i++) r.runner.input({ kind: 'move', x: i, y: i })
  assert.equal(r.setCalls, 1)
  assert.equal(r.clearCalls, 0)
  r.fireNext()
  assert.equal(r.runner.getState().phase, 'off')
  assert.equal(r.setCalls, 2)
  r.fireNext()
  assert.equal(r.runner.getState().phase, 'in')
  assert.equal(r.t, 30_000 + IDLE_MS)
})

test('runner: visible after hidden re-arms; stop clears the timer and later fires are ignored', () => {
  const r = rig({ early: 0 })
  r.runner.dispatch({ type: 'visibility', hidden: true, now: 1000 })
  r.t = 600_000
  const before = r.setCalls
  r.fireNext()
  assert.equal(r.runner.getState().phase, 'off')
  r.runner.dispatch({ type: 'visibility', hidden: false, now: r.t })
  assert.ok(r.setCalls > before)
  const h = r.timers.filter((x) => x.live)[0]
  r.runner.stop()
  assert.equal(h.live, false)
  h.fn()
  assert.equal(r.runner.getState().phase, 'off')
})

test('runner: onChange only when the state object changes', () => {
  const r = rig({ early: 0 })
  const n0 = r.changes.length
  r.runner.dispatch({ type: 'tick', now: 10 })
  assert.equal(r.changes.length, n0)
  r.runner.input({ kind: 'move', x: 1, y: 1 })
  assert.equal(r.changes.length, n0 + 1)
})
