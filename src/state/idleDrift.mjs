// Pure motion maths for the idle screen saver (drift pieces, star field, card bounce, reduced-motion schedule)
// plus the 30 fps frame clock. Only `createFrameClock` touches the outside world, through injected deps.

export const FPS = 30
export const FRAME_MS = 1000 / FPS
export const MAX_DT = 0.1
export const SKIP_EPS_MS = 2
export const CARD_CYCLE_S = 15
const MARGIN = 0.06

export const LAYER_OPACITY = { far: 0.5, mid: 0.75, near: 0.92 }

export const LAYERS = {
  far: [
    { sym: 'portal', x: 8, y: 22, size: 's', color: '#2b8cff' },
    { sym: 'key', x: 25, y: 68, size: 's' },
    { sym: 'lock', x: 38, y: 14, size: 's' },
    { sym: 'portal', x: 52, y: 80, size: 's', color: '#a855f7' },
    { sym: 'key', x: 66, y: 34, size: 's' },
    { sym: 'portal', x: 80, y: 62, size: 's', color: '#35d0c0' },
    { sym: 'lock', x: 92, y: 12, size: 's' },
  ],
  mid: [
    { sym: 'shield', x: 12, y: 20, size: 'm' },
    { sym: 'chat', x: 44, y: 10, size: 'm' },
    { sym: 'browser', x: 78, y: 18, size: 'm' },
    { sym: 'server', x: 84, y: 58, size: 'm' },
    { sym: 'rosette', x: 50, y: 76, size: 'm' },
    { sym: 'chest', x: 14, y: 64, size: 'm' },
  ],
  near: [
    { sym: 'robot', x: 12, y: 60, size: 'xl' },
    { sym: 'glitch', x: 78, y: 18, size: 'l' },
    { sym: 'fakesite', x: 70, y: 66, size: 'l' },
  ],
}

export const RSPOTS = [
  [0.5, 0.5],
  [0.28, 0.3],
  [0.72, 0.3],
  [0.28, 0.7],
  [0.72, 0.7],
]

// ---- stars ----
export function mulberry32(seed) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function makeStars(seed = 20240611) {
  const rnd = mulberry32(seed)
  const stars = []
  for (let i = 0; i < 60; i++) {
    const sparkle = i % 5 === 4
    const x = Number((rnd() * 98 + 1).toFixed(2))
    const y = Number((rnd() * 98 + 1).toFixed(2))
    const o = Number((0.25 + rnd() * 0.45).toFixed(2))
    const size = sparkle ? 10 + Math.round(rnd() * 4) : 2 + Math.round(rnd() * 2)
    stars.push({ x, y, o, size, sparkle, group: i % 4 })
  }
  return stars
}

const TW_W = [0.31, 0.44, 0.57, 0.26]
const TW_PHI = [0, 1.7, 3.3, 4.9]
export const twinkle = (group, t) => 0.55 + 0.45 * Math.sin(t * TW_W[group] + TW_PHI[group])

// ---- drifting pieces ----
const TAU = Math.PI * 2
const wrap = (v, span) => ((v % span) + span) % span

/** Pixel offset from the piece's base position plus rotation in degrees. `w` is the piece's own pixel size. */
export function pieceOffset(layer, i, piece, t, W, H, w) {
  const bx = (piece.x / 100) * W
  const by = (piece.y / 100) * H
  const spanX = W + 2 * w
  const spanY = H + 2 * w
  let px = bx
  let py = by
  let dy = 0
  let rot = 0
  if (layer === 'far') {
    px = bx - 0.006 * W * t
    dy = Math.sin((t / (9 + ((i * 2.3) % 5)) + i * 1.7) * TAU) * 0.012 * H
    rot = Math.sin((t / (11 + ((i * 1.9) % 6)) + i * 2.1) * TAU) * 5
  } else if (layer === 'mid') {
    px = bx - 0.012 * W * t
    py = by - 0.0025 * H * t
    dy = Math.sin((TAU * t) / (8 + ((i * 7) % 5)) + i * 1.7) * 0.018 * H
    rot = Math.sin((TAU * t) / (9 + ((i * 3) % 4)) + i * 2.3) * 6
  } else {
    px = bx - 0.02 * W * t
    if (piece.sym === 'robot') {
      const a = (TAU * t) / 6
      dy = Math.sin(a) * 0.02 * H
      rot = Math.sin(a + Math.PI / 2) * 4
    } else if (piece.sym === 'glitch') {
      const p = t % 7
      if (p < 1.2) dy = -Math.sin((Math.PI * p) / 1.2) * 0.03 * H
    }
  }
  const x = wrap(px + w, spanX) - w
  const y = layer === 'mid' ? wrap(py + w, spanY) - w : py
  return { x: x - bx, y: y - by + dy, rot }
}

// ---- card bounce ----
export function bounceBounds(W, H, w, h) {
  return {
    mx: Math.max(0, W / 2 - MARGIN * W - w / 2),
    my: Math.max(0, H / 2 - MARGIN * H - h / 2),
  }
}

export function initialBounce(rand, b) {
  const ox = (rand() * 2 - 1) * b.mx
  const oy = (rand() * 2 - 1) * b.my
  const vx = rand() < 0.5 ? -1 : 1
  const vy = rand() < 0.5 ? -1 : 1
  return { ox, oy, vx, vy }
}

function axis(o, v, b) {
  if (o > b) return [b, -1]
  if (o < -b) return [-b, 1]
  return [o, v]
}

export function bounceStep(st, dt, W, H, b) {
  const [ox, vx] = axis(st.ox + st.vx * 0.025 * W * dt, st.vx, b.mx)
  const [oy, vy] = axis(st.oy + st.vy * 0.02 * H * dt, st.vy, b.my)
  return { ox, oy, vx, vy }
}

export function clampBounce(st, b) {
  return { ...st, ox: Math.min(b.mx, Math.max(-b.mx, st.ox)), oy: Math.min(b.my, Math.max(-b.my, st.oy)) }
}

// ---- reduced motion: the card hides, moves and returns every CARD_CYCLE_S seconds ----
/** `s` = whole visible seconds since the saver appeared. Called once per second. */
export function reducedCardStep(s, spot) {
  const c = s % CARD_CYCLE_S
  if (s <= 0) return { spot, hidden: false }
  if (c === 2) return { spot: (spot + 1) % RSPOTS.length, hidden: true }
  return { spot, hidden: c < 3 }
}

export function spotOffset(spot, W, H, b) {
  const [fx, fy] = RSPOTS[spot % RSPOTS.length]
  return {
    ox: Math.min(b.mx, Math.max(-b.mx, fx * W - W / 2)),
    oy: Math.min(b.my, Math.max(-b.my, fy * H - H / 2)),
  }
}

// ---- 30 fps frame clock ----
function defaultDeps() {
  return {
    raf: (cb) => window.requestAnimationFrame(cb),
    caf: (id) => window.cancelAnimationFrame(id),
    now: () => performance.now(),
    doc: document,
  }
}

export function createFrameClock({ onFrame, deps }) {
  const d = deps ?? defaultDeps()
  let t = 0
  let last = 0
  let raf = 0
  let running = false

  function schedule() {
    if (!running || raf || d.doc.hidden) return
    raf = d.raf(tick)
  }
  function tick(now) {
    raf = 0
    if (!running) return
    schedule()
    const gap = now - last
    if (gap < FRAME_MS - SKIP_EPS_MS) return
    last = now
    const dt = Math.min(gap / 1000, MAX_DT)
    t += dt
    onFrame(t, dt)
  }
  function onVisibility() {
    if (!running) return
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
      if (running) return
      running = true
      t = 0
      last = d.now()
      d.doc.addEventListener('visibilitychange', onVisibility)
      schedule()
    },
    stop() {
      running = false
      if (raf) d.caf(raf)
      raf = 0
      d.doc.removeEventListener('visibilitychange', onVisibility)
    },
    get t() {
      return t
    },
  }
}
