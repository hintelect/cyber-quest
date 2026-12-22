import test from 'node:test'
import assert from 'node:assert/strict'
import { keepElapsed } from '../../src/state/clockKeep.mjs'

test('forward time passes through unchanged', () => {
  assert.equal(keepElapsed(1, 1.5), 1.5)
  assert.equal(keepElapsed(2, 2), 2)
})

test('a reset to 0 continues from last by at most one step', () => {
  assert.equal(keepElapsed(100, 0), 100)
  assert.ok(Math.abs(keepElapsed(100, 0.005) - 100.005) < 1e-9)
  assert.ok(Math.abs(keepElapsed(100, 0.5) - (100 + 1 / 60)) < 1e-9)
  assert.equal(keepElapsed(100, 0.5, 0.1), 100.1)
})

test('never decreases over a pause/resume sequence', () => {
  let last = 0
  const raw = [0.016, 0.032, 0, 0.016, 0.032, 0, 0, 0.01, 0.026]
  for (const e of raw) {
    const k = keepElapsed(last, e)
    assert.ok(k >= last)
    last = k
  }
  assert.ok(last > 0.032)
})
