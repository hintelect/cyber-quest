import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FRAME_MS, MAX_DT, LAYERS, LAYER_OPACITY, RSPOTS, makeStars, twinkle, pieceOffset, bounceBounds, initialBounce,
  bounceStep, clampBounce, reducedCardStep, spotOffset, createFrameClock, mulberry32,
} from '../../src/state/idleDrift.mjs'

test('makeStars: 60 stars, 12 sparkles, 15 per group, deterministic, in range', () => {
  const a = makeStars()
  assert.equal(a.length, 60)
  assert.equal(a.filter((s) => s.sparkle).length, 12)
  for (let g = 0; g < 4; g++) assert.equal(a.filter((s) => s.group === g).length, 15)
  assert.deepEqual(a, makeStars())
  for (const s of a) {
    assert.ok(s.x >= 1 && s.x <= 99 && s.y >= 1 && s.y <= 99)
    assert.ok(s.o >= 0.25 && s.o <= 0.7)
    assert.ok(s.sparkle ? s.size >= 10 && s.size <= 14 : s.size >= 2 && s.size <= 4)
  }
  const r = mulberry32(20240611)
  assert.equal(a[0].x, Number((r() * 98 + 1).toFixed(2)))
})

test('twinkle stays within [0.1, 1]', () => {
  for (let g = 0; g < 4; g++) for (let t = 0; t < 600; t += 0.37) {
    const v = twinkle(g, t)
    assert.ok(v >= 0.1 - 1e-9 && v <= 1 + 1e-9)
  }
})

test('LAYERS has far 7 / mid 6 / near 3 with the named symbols; opacities', () => {
  assert.deepEqual(LAYERS.far.map((p) => p.sym), ['portal', 'key', 'lock', 'portal', 'key', 'portal', 'lock'])
  assert.deepEqual(LAYERS.mid.map((p) => p.sym), ['shield', 'chat', 'browser', 'server', 'rosette', 'chest'])
  assert.deepEqual(LAYERS.near.map((p) => p.sym), ['robot', 'glitch', 'fakesite'])
  assert.deepEqual(LAYERS.near.map((p) => p.size), ['xl', 'l', 'l'])
  assert.deepEqual(LAYER_OPACITY, { far: 0.5, mid: 0.75, near: 0.92 })
})

test('pieceOffset keeps wrapped pieces within [-w, W+w) and is pure in t', () => {
  const W = 1280, H = 720, w = 60
  for (const layer of ['far', 'mid', 'near']) {
    LAYERS[layer].forEach((p, i) => {
      for (let t = 0; t < 10_000; t += 97.3) {
        const o = pieceOffset(layer, i, p, t, W, H, w)
        const ax = (p.x / 100) * W + o.x
        assert.ok(ax >= -w - 1e-6 && ax < W + w + 1e-6, `${layer}${i} x ${ax}`)
        assert.deepEqual(o, pieceOffset(layer, i, p, t, W, H, w))
      }
    })
  }
  const mid = LAYERS.mid[0]
  for (let t = 0; t < 10_000; t += 211) {
    const o = pieceOffset('mid', 0, mid, t, W, H, w)
    const ay = (mid.y / 100) * H + o.y
    assert.ok(ay > -w - 0.018 * H - 1 && ay < H + w + 0.018 * H + 1)
  }
})

test('glitch hops only during the first 1.2 s of each 7 s cycle', () => {
  const g = LAYERS.near[1]
  const H = 1000
  assert.ok(pieceOffset('near', 1, g, 0.6, 1000, H, 50).y < -0.029 * H)
  assert.equal(pieceOffset('near', 1, g, 1.2, 1000, H, 50).y, 0)
  assert.equal(pieceOffset('near', 1, g, 5, 1000, H, 50).y, 0)
  assert.ok(pieceOffset('near', 1, g, 7.6, 1000, H, 50).y < -0.029 * H)
  assert.equal(pieceOffset('near', 2, LAYERS.near[2], 3, 1000, H, 50).y, 0)
})

test('bounceBounds never negative; mx = 0 when the block is larger than the screen', () => {
  assert.deepEqual(bounceBounds(500, 300, 900, 100), { mx: 0, my: 300 / 2 - 18 - 50 })
  const b = bounceBounds(100, 100, 500, 500)
  assert.deepEqual(b, { mx: 0, my: 0 })
})

test('bounceStep stays within bounds over 10 000 random-dt steps and flips at an edge', () => {
  const W = 1000, H = 600
  const b = bounceBounds(W, H, 400, 300)
  let rs = mulberry32(7)
  let st = initialBounce(rs, b)
  assert.ok(Math.abs(st.ox) <= b.mx && Math.abs(st.oy) <= b.my)
  let flips = 0
  for (let i = 0; i < 10_000; i++) {
    const n = bounceStep(st, rs() * MAX_DT, W, H, b)
    assert.ok(Math.abs(n.ox) <= b.mx && Math.abs(n.oy) <= b.my)
    if (n.vx !== st.vx) flips++
    st = n
  }
  assert.ok(flips > 0)
  const edge = bounceStep({ ox: b.mx, oy: 0, vx: 1, vy: 1 }, 0.1, W, H, b)
  assert.equal(edge.ox, b.mx)
  assert.equal(edge.vx, -1)
})

test('clampBounce brings an out-of-range state back inside after a shrink', () => {
  const b = bounceBounds(400, 300, 200, 100)
  const c = clampBounce({ ox: 900, oy: -900, vx: 1, vy: -1 }, b)
  assert.equal(c.ox, b.mx)
  assert.equal(c.oy, -b.my)
})

test('reducedCardStep: hide at 15, move at 17, show at 18, repeat; no change at 0', () => {
  assert.deepEqual(reducedCardStep(0, 0), { spot: 0, hidden: false })
  assert.deepEqual(reducedCardStep(14, 0), { spot: 0, hidden: false })
  assert.deepEqual(reducedCardStep(15, 0), { spot: 0, hidden: true })
  assert.deepEqual(reducedCardStep(16, 0), { spot: 0, hidden: true })
  assert.deepEqual(reducedCardStep(17, 0), { spot: 1, hidden: true })
  assert.deepEqual(reducedCardStep(18, 1), { spot: 1, hidden: false })
  assert.deepEqual(reducedCardStep(32, 1), { spot: 2, hidden: true })
  assert.deepEqual(reducedCardStep(33, 2), { spot: 2, hidden: false })
  assert.equal(reducedCardStep(17, RSPOTS.length - 1).spot, 0)
})

test('spotOffset stays clamped', () => {
  const b = bounceBounds(1000, 600, 300, 200)
  for (let i = 0; i < RSPOTS.length; i++) {
    const o = spotOffset(i, 1000, 600, b)
    assert.ok(Math.abs(o.ox) <= b.mx && Math.abs(o.oy) <= b.my)
  }
  assert.deepEqual(spotOffset(0, 1000, 600, b), { ox: 0, oy: 0 })
})

// ---- frame clock ----
function rig(hz = 60) {
  const r = {
    ms: 0, hidden: false, cbs: [], nextId: 1, live: new Map(), listeners: new Set(), frames: [], cancelled: 0,
  }
  r.deps = {
    raf: (cb) => { const id = r.nextId++; r.live.set(id, cb); return id },
    caf: (id) => { if (r.live.delete(id)) r.cancelled++ },
    now: () => r.ms,
    doc: {
      get hidden() { return r.hidden },
      addEventListener: (_t, h) => r.listeners.add(h),
      removeEventListener: (_t, h) => r.listeners.delete(h),
    },
  }
  r.step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      r.ms += 1000 / hz
      const cbs = [...r.live.values()]
      r.live.clear()
      for (const cb of cbs) cb(r.ms)
    }
  }
  r.setHidden = (h) => { r.hidden = h; for (const l of [...r.listeners]) l() }
  r.clock = createFrameClock({ onFrame: (t, dt) => r.frames.push({ t, dt }), deps: r.deps })
  return r
}

test('frame clock delivers at most 30 frames per simulated second at 60 Hz and 144 Hz', () => {
  for (const hz of [60, 144]) {
    const r = rig(hz)
    r.clock.start()
    r.step(hz * 10)
    assert.ok(r.frames.length <= 300, `${hz} Hz: ${r.frames.length}`)
    assert.ok(r.frames.length > 250, `${hz} Hz: ${r.frames.length}`)
  }
})

test('frame clock: dt capped at MAX_DT; t accumulates over delivered frames only', () => {
  const r = rig(60)
  r.clock.start()
  r.ms += 5000
  r.step(1)
  assert.equal(r.frames.at(-1).dt, MAX_DT)
  const t = r.clock.t
  assert.equal(r.frames.at(-1).t, t)
  assert.ok(FRAME_MS > 33 && FRAME_MS < 34)
})

test('frame clock: hidden cancels rAF and stops t; visible resumes without a jump; stop removes the listener', () => {
  const r = rig(60)
  r.clock.start()
  r.step(30)
  const t0 = r.clock.t
  r.setHidden(true)
  assert.equal(r.live.size, 0)
  r.ms += 600_000
  r.step(0)
  assert.equal(r.clock.t, t0)
  r.setHidden(false)
  assert.equal(r.live.size, 1)
  const n = r.frames.length
  r.step(2)
  assert.ok(r.frames.length > n)
  assert.ok(r.clock.t - t0 < 0.2)
  r.clock.stop()
  assert.equal(r.listeners.size, 0)
  assert.equal(r.live.size, 0)
})

test('frame clock: starting hidden schedules nothing until visible', () => {
  const r = rig(60)
  r.hidden = true
  r.clock.start()
  assert.equal(r.live.size, 0)
  r.setHidden(false)
  assert.equal(r.live.size, 1)
  r.clock.stop()
})
