import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STALL_MS, FADE_MS, CREDIT_HOLD_MS, STRINGS, initialStartup, startupReducer as r, nextDeadline,
  statusText, isStartupCovering, keyAction, sessionPct,
} from '../../src/state/startup.mjs'

const key = (k, m = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, inLoader: false, ...m })
const sc = (phase, now = 0) => ({ type: 'script', phase, now })
const ld = (loading, now) => ({ type: 'loading', loading, now })
const atCredit = () => r(r(initialStartup(0), sc('finale')), sc('credit'))
const atHold = (now = 9500) => r(atCredit(), sc('end', now))
const vis = (hidden, now) => ({ type: 'visibility', hidden, now })
const tk = (now) => ({ type: 'tick', now })
const atFade = (now = 9500) => r(r(r(atCredit(), ld(false, 100)), sc('end', now)), tk(now + CREDIT_HOLD_MS))
const PHASES = ['run', 'finale', 'credit', 'hold', 'fade', 'hidden', 'loading']
const state = (phase, extra = {}) => ({ ...initialStartup(0), phase, ...extra })

test('initial state shape', () => {
  assert.deepEqual(initialStartup(5), { phase: 'run', isLoading: true, introPlayed: false, lastProgressAt: 5, fadeEndsAt: null, fail: null, holdLeftMs: null, holdSince: null })
})

test('script events go forward; out-of-order ones return the same object', () => {
  const s0 = initialStartup(0)
  assert.equal(r(s0, sc('credit')), s0)
  const f = r(s0, sc('finale'))
  assert.equal(f.phase, 'finale')
  assert.equal(r(f, sc('finale')), f)
  assert.equal(r(f, sc('credit')).phase, 'credit')
  for (const p of ['hold', 'fade', 'hidden', 'loading']) {
    const s = state(p, { fadeEndsAt: 1 })
    for (const ph of ['finale', 'credit', 'end']) assert.equal(r(s, sc(ph, 5)), s)
  }
})

test('the intro is never cut short: loading(false), progress, tick (below stall) keep the phase', () => {
  for (const p of ['run', 'finale', 'credit']) {
    const s = state(p)
    for (const e of [ld(false, 10), ld(true, 10), { type: 'progress', now: 10 }, { type: 'tick', now: 10 }]) {
      assert.equal(r(s, e).phase, p)
    }
  }
})

test('CREDIT_HOLD_MS is 3000', () => {
  assert.equal(CREDIT_HOLD_MS, 3000)
})

test('script end starts the hold whether loading or not', () => {
  for (const ready of [false, true]) {
    const s = r(ready ? r(atCredit(), ld(false, 100)) : atCredit(), sc('end', 9500))
    assert.deepEqual([s.phase, s.holdLeftMs, s.holdSince, s.isLoading], ['hold', CREDIT_HOLD_MS, 9500, !ready])
  }
})

test('ready early: fade only at end+CREDIT_HOLD_MS', () => {
  const h = r(r(atCredit(), ld(false, 100)), sc('end', 9500))
  assert.equal(r(h, tk(9500 + CREDIT_HOLD_MS - 1)), h)
  const f = r(h, tk(9500 + CREDIT_HOLD_MS))
  assert.deepEqual([f.phase, f.fadeEndsAt], ['fade', 9500 + CREDIT_HOLD_MS + FADE_MS])
})

test('ready exactly at the end of the hold → fade at that moment, both orders', () => {
  const h = atHold(9500)
  const end = 9500 + CREDIT_HOLD_MS
  const a = r(r(h, tk(end)), ld(false, end))
  const b = r(r(h, ld(false, end)), tk(end))
  for (const f of [a, b]) assert.deepEqual([f.phase, f.fadeEndsAt], ['fade', end + FADE_MS])
})

test('ready late: hold persists until loading(false), then fades immediately', () => {
  const h = atHold(9500)
  const end = 9500 + CREDIT_HOLD_MS
  const d = r(h, tk(end))
  assert.deepEqual([d.phase, d.holdLeftMs, d.holdSince], ['hold', 0, null])
  assert.equal(nextDeadline(d), d.lastProgressAt + STALL_MS)
  const f = r(d, ld(false, end + 5000))
  assert.deepEqual([f.phase, f.fadeEndsAt], ['fade', end + 5000 + FADE_MS])
  assert.equal(r(h, ld(true, 1)), h)
})

test('hold + loading(false) before the count completes stays in hold', () => {
  const f = r(atHold(), ld(false, 10000))
  assert.deepEqual([f.phase, f.isLoading], ['hold', false])
  assert.equal(r(f, ld(false, 10001)), f)
})

test('hold counts from the script end timestamp, not from the start', () => {
  assert.equal(nextDeadline(r(atHold(9500), ld(false, 9600))), 9500 + CREDIT_HOLD_MS)
  assert.equal(nextDeadline(r(r(atCredit(), ld(false, 1)), sc('end', 20000))), 20000 + CREDIT_HOLD_MS)
})

test('visibility pauses and resumes the hold count', () => {
  const h = r(atHold(9500), ld(false, 9600))
  const p = r(h, vis(true, 10500))
  assert.deepEqual([p.phase, p.holdLeftMs, p.holdSince], ['hold', 2000, null])
  assert.equal(nextDeadline(p), null)
  assert.equal(r(p, tk(99999)), p)
  const v = r(p, vis(false, 70500))
  assert.equal(nextDeadline(v), 72500)
  assert.equal(r(v, tk(72499)), v)
  assert.equal(r(v, tk(72500)).phase, 'fade')
})

test('visibility: hidden at/after the hold deadline completes the hold', () => {
  const end = 9500 + CREDIT_HOLD_MS
  assert.equal(r(r(atHold(), ld(false, 9600)), vis(true, end)).phase, 'fade')
  const l = r(atHold(), vis(true, end))
  assert.deepEqual([l.phase, l.holdLeftMs, l.holdSince], ['hold', 0, null])
})

test('visibility is a no-op outside a counting/paused hold', () => {
  for (const p of ['run', 'finale', 'credit', 'fade', 'hidden', 'loading']) {
    const s = state(p)
    assert.equal(r(s, vis(true, 5)), s)
    assert.equal(r(s, vis(false, 5)), s)
  }
  const h = atHold()
  assert.equal(r(h, vis(false, 9600)), h)
  const p = r(h, vis(true, 9600))
  assert.equal(r(p, vis(true, 9700)), p)
  const done = r(h, tk(9500 + CREDIT_HOLD_MS))
  assert.equal(r(done, vis(true, 99999)), done)
})

test('stall still fires during the hold while loading, also while paused', () => {
  const h = atHold(9500)
  const e = r(h, tk(STALL_MS))
  assert.deepEqual([e.phase, e.fail], ['error', 'stalled'])
  const p = r(h, vis(true, 10000))
  assert.equal(r(p, tk(STALL_MS)).fail, 'stalled')
  assert.equal(nextDeadline(p), STALL_MS)
})

test('reducer is motion-agnostic: CREDIT_HOLD_MS applies to every script end', () => {
  for (const p of ['run', 'finale', 'credit']) {
    assert.equal(r(state(p), sc('end', 1)).holdLeftMs, CREDIT_HOLD_MS)
  }
})

test('fade tick: before the deadline same object; at it → hidden + introPlayed; loading again → loading', () => {
  const f = atFade(1000)
  const fe = 1000 + CREDIT_HOLD_MS + FADE_MS
  assert.equal(r(f, { type: 'tick', now: fe - 1 }), f)
  const done = r(f, { type: 'tick', now: fe })
  assert.deepEqual([done.phase, done.introPlayed, done.fadeEndsAt], ['hidden', true, null])
  const again = r(r(f, ld(true, 5000)), { type: 'tick', now: fe })
  assert.deepEqual([again.phase, again.introPlayed, again.lastProgressAt], ['loading', true, fe])
})

test('scene switches: hidden + loading(true) → loading; loading(false) → fade; intro is not played again', () => {
  const hidden = r(atFade(1000), { type: 'tick', now: 10000 })
  const l = r(hidden, ld(true, 3000))
  assert.deepEqual([l.phase, l.lastProgressAt, l.introPlayed], ['loading', 3000, true])
  const f = r(l, ld(false, 3500))
  assert.deepEqual([f.phase, f.introPlayed], ['fade', true])
  assert.equal(r(hidden, ld(false, 4000)), hidden)
})

test('stall: 19999 stays, 20000 → error stalled while loading; never when not loading or in fade/hidden', () => {
  for (const p of ['run', 'finale', 'credit', 'hold', 'loading']) {
    const s = state(p)
    assert.equal(r(s, { type: 'tick', now: STALL_MS - 1 }).phase, p)
    const e = r(s, { type: 'tick', now: STALL_MS })
    assert.deepEqual([e.phase, e.fail], ['error', 'stalled'])
    const idle = state(p, { isLoading: false })
    assert.equal(r(idle, { type: 'tick', now: STALL_MS * 3 }), idle)
  }
  const hidden = state('hidden', { isLoading: false })
  assert.equal(r(hidden, { type: 'tick', now: 99999 }), hidden)
})

test('progress resets the stall clock but only while covering', () => {
  const s = r(state('hold'), { type: 'progress', now: 15000 })
  assert.equal(s.lastProgressAt, 15000)
  assert.equal(r(s, { type: 'tick', now: 15000 + STALL_MS - 1 }).phase, 'hold')
  const f = state('fade', { fadeEndsAt: 5 })
  assert.equal(r(f, { type: 'progress', now: 3 }), f)
})

test('fail from any phase → error; terminal', () => {
  for (const p of PHASES) {
    const e = r(state(p, { fadeEndsAt: 4 }), { type: 'fail', kind: 'failed', now: 1 })
    assert.deepEqual([e.phase, e.fail, e.fadeEndsAt], ['error', 'failed', null])
    for (const ev of [ld(false, 2), sc('end', 2), { type: 'tick', now: 99999 }, { type: 'progress', now: 3 }, { type: 'fail', kind: 'stalled', now: 4 }, vis(true, 5), vis(false, 6)]) {
      assert.equal(r(e, ev), e)
    }
  }
  for (const h of [atHold(), r(atHold(), vis(true, 10000)), r(atHold(), tk(9500 + CREDIT_HOLD_MS))]) {
    const e = r(h, { type: 'fail', kind: 'failed', now: 1 })
    assert.equal(e.phase, 'error')
    assert.equal(nextDeadline(e), null)
    assert.equal(r(e, vis(false, 2)), e)
  }
})

test('nextDeadline per phase', () => {
  for (const p of ['run', 'finale', 'credit', 'hold', 'loading']) assert.equal(nextDeadline(state(p, { lastProgressAt: 100 })), 100 + STALL_MS)
  assert.equal(nextDeadline(state('run', { isLoading: false })), null)
  assert.equal(nextDeadline(state('fade', { fadeEndsAt: 777 })), 777)
  assert.equal(nextDeadline(state('hidden', { isLoading: false })), null)
  assert.equal(nextDeadline(state('error')), null)
  const hold = (extra) => state('hold', { lastProgressAt: 100, ...extra })
  assert.equal(nextDeadline(hold({ holdLeftMs: 3000, holdSince: 50 })), 3050)
  assert.equal(nextDeadline(hold({ holdLeftMs: 3000, holdSince: 50, isLoading: false })), 3050)
  assert.equal(nextDeadline(hold({ holdLeftMs: 3000, holdSince: 50, lastProgressAt: -30000 })), -10000)
  assert.equal(nextDeadline(hold({ holdLeftMs: 2000, holdSince: null, isLoading: false })), null)
  assert.equal(nextDeadline(hold({ holdLeftMs: 0, holdSince: null })), 100 + STALL_MS)
  assert.equal(nextDeadline(state('error', { holdLeftMs: 3000, holdSince: 5 })), null)
})

test('statusText variants', () => {
  assert.equal(statusText(state('run')), 'Зареждане')
  assert.equal(statusText(state('hold')), 'Зареждане')
  assert.equal(statusText(state('fade')), 'Играта е готова')
  assert.equal(statusText(state('hidden')), 'Играта е готова')
  assert.equal(statusText(state('error', { fail: 'failed' })), `${STRINGS.errorTitle} ${STRINGS.errorFailed}`)
  assert.equal(statusText(state('error', { fail: 'stalled' })), `${STRINGS.errorTitle} ${STRINGS.errorStalled}`)
})

test('isStartupCovering is exactly run/finale/credit/hold', () => {
  for (const p of PHASES.concat('error')) assert.equal(isStartupCovering(state(p)), ['run', 'finale', 'credit', 'hold'].includes(p), p)
})

test('keyAction matrix', () => {
  const cov = state('run')
  assert.equal(keyAction(cov, key('a')), 'swallow')
  assert.equal(keyAction(cov, key(' ')), 'swallow')
  assert.equal(keyAction(cov, key('Enter', { inLoader: true })), 'stop')
  for (const k of [key('c', { ctrlKey: true }), key('c', { metaKey: true }), key('x', { altKey: true }), key('Tab'), key('F5'), key('F12')]) {
    assert.equal(keyAction(cov, k), 'pass')
  }
  assert.equal(keyAction(cov, key('F13')), 'swallow')
  assert.equal(keyAction(state('fade'), key('a')), 'pass')
  assert.equal(keyAction(state('hidden'), key('a', { inLoader: true })), 'pass')
})

test('FADE_MS is within 300..500', () => {
  assert.ok(FADE_MS >= 300 && FADE_MS <= 500)
})

test('sessionPct is monotonic, capped at 99 and keeps the previous best without total', () => {
  assert.equal(sessionPct({ loaded: 5, total: 5 }, { loaded: 0, total: 0 }, 0), 99)
  assert.equal(sessionPct({ loaded: 1, total: 4 }, { loaded: 0, total: 0 }, 60), 60)
  assert.equal(sessionPct({ loaded: 2, total: 4 }, { loaded: 0, total: 0 }, 0), 50)
  assert.equal(sessionPct({ loaded: 3, total: 3 }, { loaded: 3, total: 3 }, 7), 7)
})

test('STRINGS: no reward title, credit strings verbatim', () => {
  assert.equal('rewardTitle' in STRINGS, false)
  assert.equal(STRINGS.credit, 'Създадено с Worca')
  assert.equal(STRINGS.creditUrl, 'www.worca.dev')
  assert.equal(STRINGS.creditHref, 'https://worca.dev/')
  assert.equal(STRINGS.status, 'Зареждане')
})
