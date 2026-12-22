import test from 'node:test'
import assert from 'node:assert/strict'
import {
  T, PORTAL_T, PORTAL_NAMES, INTRO_MS, WORLD, phaseAt, progressAt, heroState, themeState, HERO_FINAL_X,
  buildFrame, creditState, camAt, dustAt, confettiAt, sparklesAt, pulseAt, eyeFromRects, PIECES,
} from '../../src/state/introTimeline.mjs'

const M = { cw: 1440, ch: 900, view: 100, u: 12, sceneLeft: 200, sceneTop: 120, sceneH: 560 }

test('constants and names verbatim', () => {
  assert.deepEqual([...PORTAL_T], [1.1, 2.2, 3.3, 4.4])
  assert.deepEqual([...PORTAL_NAMES], ['Пароли', 'Съобщения', 'Измами', 'Сърфиране'])
  assert.equal(INTRO_MS, 9500)
  assert.equal(T.END, 9.5)
  assert.equal(T.SCENE, 6.3)
  assert.equal(PIECES.length, 16)
})

test('2 pickups (shield stage 0, key stage 2) and 2 bugs (stages 1, 3)', () => {
  assert.equal(WORLD.shield.stage, 0)
  assert.equal(WORLD.key.stage, 2)
  assert.deepEqual(WORLD.bugs.map((b) => b.stage), [1, 3])
  assert.equal(WORLD.portals.length, 4)
})

test('phaseAt boundaries', () => {
  assert.equal(phaseAt(0), 'run')
  assert.equal(phaseAt(4.39), 'run')
  assert.equal(phaseAt(4.4), 'finale')
  assert.equal(phaseAt(5.8), 'credit')
  assert.equal(phaseAt(9.49), 'credit')
  assert.equal(phaseAt(9.5), 'hold')
})

test('progressAt is linear over 0..4.4', () => {
  assert.equal(progressAt(0), 0)
  assert.ok(Math.abs(progressAt(1.1) - 25) < 1e-9)
  assert.equal(progressAt(4.4), 100)
  assert.equal(progressAt(9), 100)
  let prev = -1
  for (let t = 0; t <= 9.5; t += 0.1) {
    const p = progressAt(t)
    assert.ok(p >= prev)
    prev = p
  }
  assert.equal(buildFrame(2, 0.016, true, M).pct, buildFrame(2, 0.016, false, M).pct)
})

test('hero: reduced is a still cheer; normal carries shield from 0.55 and the key 2.75..5.18', () => {
  const r = heroState(3, true)
  assert.deepEqual([r.pose, r.face, r.x, r.key], ['cheer', 'front', HERO_FINAL_X, false])
  assert.equal(heroState(0.5, false).shield, false)
  assert.equal(heroState(0.6, false).shield, true)
  assert.equal(heroState(2.7, false).key, false)
  assert.equal(heroState(2.8, false).key, true)
  assert.equal(heroState(5.18, false).key, false)
})

test('themeState opacities sum to ~1 and stage swaps under each portal', () => {
  for (const reduced of [false, true]) {
    for (let t = 0; t <= 9.5; t += 0.05) {
      const s = themeState(t, reduced).o.reduce((a, b) => a + b, 0)
      assert.ok(Math.abs(s - 1) < 1e-6, `t=${t} sum=${s}`)
    }
  }
  assert.equal(themeState(1.0, false).idx, 0)
  assert.equal(themeState(1.2, false).idx, 1)
  assert.equal(themeState(4.5, false).idx, 4)
})

test('credit at END: letters placed, pieces gone, vortex gone', () => {
  const c = creditState(T.END, M, camAt(T.END, 100, false), false)
  assert.ok(c.lt >= 0.035 * 14 + 0.24)
  assert.ok(c.pieces.every((p) => p.o === 0))
  assert.equal(c.vortex.o, 0)
})

test('credit reduced: no vortex/flash/whoosh, dim pieces, all letters placed', () => {
  const c = creditState(6, M, camAt(6, 100, true), true)
  assert.equal(c.vortex.o, 0)
  assert.equal(c.flash, 0)
  assert.equal(c.whoosh.o, 0)
  assert.equal(c.lt, 9)
  assert.ok(c.pieces.every((p) => p.o === 0.35))
})

test('particles: none when reduced, confetti only in its window, bounded', () => {
  for (let t = 0; t <= 9.5; t += 0.02) {
    assert.deepEqual(dustAt(t, true), [])
    assert.deepEqual(confettiAt(t, true), [])
    assert.deepEqual(sparklesAt(t, true), [])
    const c = confettiAt(t, false)
    assert.ok(c.length <= 24)
    if (c.length) assert.ok(t >= T.open && t < 5.75)
  }
  assert.ok(confettiAt(5.3, false).length > 0)
  assert.equal(dustAt(3, false).length, 0)
  assert.ok(dustAt(0.1, false).length >= 2)
  assert.ok(dustAt(1.8, false).some((d) => d.kind === 'star'))
  assert.ok(sparklesAt(5.25, false).length > 0)
  assert.equal(sparklesAt(8, false).length, 0)
})

test('pulseAt is 0 outside its window', () => {
  assert.equal(pulseAt(0.9, 1, 0.24), 0)
  assert.equal(pulseAt(1.3, 1, 0.24), 0)
  assert.equal(pulseAt(1, 1, 0.24), 1)
  assert.ok(pulseAt(1.12, 1, 0.24) > 0)
})

test('eyeFromRects returns the line centre minus the root offset', () => {
  assert.deepEqual(eyeFromRects({ left: 110, top: 60, width: 100, height: 20 }, { left: 10, top: 5 }), { x: 150, y: 65 })
})

test('buildFrame is deterministic and scene flips at 6.3', () => {
  assert.deepEqual(buildFrame(5.3, 0.016, false, M), buildFrame(5.3, 0.016, false, M))
  assert.equal(buildFrame(6.29, 0.016, false, M).scene, 'game')
  assert.equal(buildFrame(6.3, 0.016, false, M).scene, 'credit')
})
