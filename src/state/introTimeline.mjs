// Pure script of the startup intro (9.5 s). No DOM, no clock: every frame is a function of t.
// Ported from the approved prototype's engine; random particles are seeded so frames are deterministic.

export const PORTAL_T = Object.freeze([1.1, 2.2, 3.3, 4.4])
export const PORTAL_NAMES = Object.freeze(['Пароли', 'Съобщения', 'Измами', 'Сърфиране'])
export const T = Object.freeze({
  RUN_END: 4.4,
  FINALE_END: 5.8,
  arrive: 5.1,
  open: 5.18,
  rays: 5.22,
  badge: 5.26,
  badgeLand: 5.55,
  WHOOSH: 5.8,
  SCENE: 6.3,
  VORTEX: 7.1,
  ASSEMBLE: 8.72,
  END: 9.5,
})
export const INTRO_MS = 9500

const X0 = 14
const SPEED = 26
const ACC = 0.3
const HERO_DEC = 0.7
const CAM_DEC = 1.0
const CHEST_X = 158
const SHIELD_T = 0.55
const KEY_T = 2.75
const BASH_T = [1.75, 3.85]
const HOP_T = 5.32
const HOP_D = 0.3
const HOP_H = 2.5
const SPIN = Math.PI * 1.7

export const PIECES = Object.freeze(
  [
    { id: 'robot', w: 15, h: 16, fx: -0.62, fy: 0.36, rot: -8, z: 0.95, pop: 0.0 },
    { id: 'shield', w: 8, h: 9, fx: 0.56, fy: -0.56, rot: 12, z: 0.7, pop: 0.07 },
    { id: 'key', w: 10, h: 5, fx: -0.3, fy: -0.66, rot: -22, z: 0.5, pop: 0.14 },
    { id: 'padlock', w: 8, h: 9, fx: 0.8, fy: 0.22, rot: 8, z: 0.6, pop: 0.21 },
    { id: 'rack', w: 8, h: 13, fx: -0.86, fy: -0.28, rot: -6, z: 0.45, pop: 0.28 },
    { id: 'bug', w: 9, h: 8, fx: 0.3, fy: 0.62, rot: 10, z: 0.8, pop: 0.35 },
    { id: 'chest', w: 13, h: 11, fx: 0.7, fy: 0.64, rot: -5, z: 0.85, pop: 0.42 },
    { id: 'badge', w: 9, h: 12, fx: -0.18, fy: 0.72, rot: 14, z: 0.65, pop: 0.49 },
    { id: 'bubble', w: 12, h: 8, fx: -0.62, fy: -0.72, rot: -10, z: 0.4, pop: 0.04 },
    { id: 'browser', w: 15, h: 10, fx: 0.12, fy: -0.74, rot: 6, z: 0.35, pop: 0.11 },
    { id: 'fake-site', w: 14, h: 10, fx: 0.84, fy: -0.2, rot: 9, z: 0.3, pop: 0.18 },
    { id: 'portal-blue', w: 7, h: 10, fx: -0.88, fy: 0.64, rot: -12, z: 0.25, pop: 0.25 },
    { id: 'portal-violet', w: 6, h: 8, fx: 0.4, fy: 0.3, rot: 15, z: 0.2, pop: 0.32 },
    { id: 'coin', w: 5, h: 5, fx: -0.4, fy: 0.1, rot: 0, z: 0.55, pop: 0.39 },
    { id: 'confetti-a', w: 8, h: 6, fx: -0.08, fy: -0.34, rot: 30, z: 0.15, pop: 0.46 },
    { id: 'confetti-b', w: 8, h: 6, fx: 0.6, fy: 0.02, rot: -25, z: 0.18, pop: 0.53 },
  ].map((p) => Object.freeze(p)),
)

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v
}
function lerp(a, b, k) {
  return a + (b - a) * k
}
export function ramp(t, a, b) {
  return clamp((t - a) / (b - a), 0, 1)
}
function easeOut(k) {
  return 1 - Math.pow(1 - k, 3)
}
function easeInOut(k) {
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
}
function easeSoft(k) {
  const c = 0.9
  const c3 = c + 1
  return 1 + c3 * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2)
}
function f2(v) {
  return v.toFixed(2)
}

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function runX(t) {
  return t < ACC ? X0 + (SPEED * t * t) / (2 * ACC) : X0 + SPEED * (t - ACC / 2)
}
function decel(p0, v, d, tau) {
  const k = clamp(tau, 0, d)
  return p0 + v * k - (v / (2 * d)) * k * k
}
export const HERO_FINAL_X = decel(runX(T.RUN_END), SPEED, HERO_DEC, HERO_DEC)

function heroX(t) {
  if (t <= T.RUN_END) {
    let lunge = 0
    for (const b of BASH_T) lunge += 1.2 * Math.sin(Math.PI * ramp(t, b - 0.15, b + 0.15))
    return runX(t) + lunge
  }
  return decel(runX(T.RUN_END), SPEED, HERO_DEC, t - T.RUN_END)
}
function camRun(t, view) {
  return Math.max(0, runX(t) - 0.3 * view)
}
function camX(t, view) {
  if (t <= T.RUN_END) return camRun(t, view)
  return decel(camRun(T.RUN_END, view), SPEED, CAM_DEC, t - T.RUN_END)
}

export const WORLD = Object.freeze({
  portals: PORTAL_T.map((t, i) => ({ i, t, x: runX(t), name: PORTAL_NAMES[i] })),
  shield: { t: SHIELD_T, x: runX(SHIELD_T) + 1, y: 7, stage: 0 },
  key: { t: KEY_T, x: runX(KEY_T) + 1, y: 7, stage: 2 },
  bugs: [
    { i: 0, t: BASH_T[0], x: runX(BASH_T[0]) + 7, stage: 1, fate: 'bash' },
    { i: 1, t: BASH_T[1], x: runX(BASH_T[1]) + 7, stage: 3, fate: 'bash' },
  ],
  chest: { x: CHEST_X },
})

export function phaseAt(t) {
  if (t < T.RUN_END) return 'run'
  if (t < T.FINALE_END) return 'finale'
  if (t < T.END) return 'credit'
  return 'hold'
}

export function progressAt(t) {
  return 100 * ramp(t, 0, T.RUN_END)
}

/** 1 at the beat, linearly down to 0 after durS seconds; 0 before the beat and after the window. */
export function pulseAt(t, beatT, durS) {
  const age = t - beatT
  if (age < 0 || age >= durS) return 0
  return 1 - age / durS
}

export function camAt(t, view, reduced) {
  return reduced ? decel(camRun(T.RUN_END, view), SPEED, CAM_DEC, CAM_DEC) : camX(t, view)
}

export function themeState(t, reduced) {
  const sw = PORTAL_T.map((p) => p + (reduced ? 0 : 0.05))
  const w = reduced ? 0.4 : 0.16
  const o = []
  for (let k = 0; k < 5; k++) {
    const inK = k === 0 ? 1 : ramp(t, sw[k - 1] - w / 2, sw[k - 1] + w / 2)
    const outK = k === 4 ? 1 : 1 - ramp(t, sw[k] - w / 2, sw[k] + w / 2)
    o.push(inK * outK)
  }
  let idx = 0
  for (let k = 0; k < 4; k++) if (t >= sw[k]) idx = k + 1
  return { o, idx, start: idx === 0 ? 0 : sw[idx - 1] }
}

export function heroState(t, reduced) {
  if (reduced) {
    return { x: HERO_FINAL_X, y: 0, sx: 1, sy: 1, rot: 0, step: 0, pose: 'cheer', face: 'front', shield: true, key: false }
  }
  const x = heroX(t)
  let y = 0
  let sx = 1
  let sy = 1
  let rot = 0
  let pose = 'run'
  let face = 'side'
  const speedK = t <= T.RUN_END ? clamp(t / ACC, 0, 1) : 1 - ramp(t, T.RUN_END, T.RUN_END + HERO_DEC)
  let step = ((x - X0) / 9) % 1

  if (speedK > 0 && t < T.arrive) {
    y += 0.45 * speedK * Math.abs(Math.sin(Math.PI * 2 * step))
    rot = 4 * speedK
  }
  for (const b of BASH_T) {
    if (t >= b - 0.15 && t < b) {
      const w = ramp(t, b - 0.15, b)
      sx *= 1 - 0.05 * w
      sy *= 1 + 0.04 * w
      rot = 4 - 6 * w
      pose = 'bash'
    } else if (t >= b && t < b + 0.15) {
      const h = 1 - ramp(t, b, b + 0.15)
      sx *= 1 + 0.06 * h
      sy *= 1 - 0.05 * h
      rot = 4 + 4 * h
      pose = 'bash'
    }
  }
  if (t >= 4.85 && t < T.arrive) {
    const br = ramp(t, 4.85, 4.95) * (1 - ramp(t, 5.02, T.arrive))
    pose = 'brake'
    rot = -6 * br
    sx = 1 + 0.05 * br
    sy = 1 - 0.04 * br
  }
  if (t >= T.arrive) {
    pose = t >= HOP_T ? 'cheer' : 'idle'
    face = 'front'
    rot = 0
    step = 0
  }
  if (t >= HOP_T - 0.08 && t < HOP_T) {
    const an = ramp(t, HOP_T - 0.08, HOP_T)
    sx = 1 + 0.06 * an
    sy = 1 - 0.07 * an
  } else if (t >= HOP_T && t < HOP_T + HOP_D) {
    const hs = (t - HOP_T) / HOP_D
    const he = Math.abs(2 * hs - 1)
    y = 4 * HOP_H * hs * (1 - hs)
    sy = 1 + 0.05 * he
    sx = 1 - 0.04 * he
  } else if (t >= HOP_T + HOP_D && t < HOP_T + HOP_D + 0.12) {
    const lq = Math.sin(Math.PI * ramp(t, HOP_T + HOP_D, HOP_T + HOP_D + 0.12))
    sy = 1 - 0.07 * lq
    sx = 1 + 0.06 * lq
  }
  return { x, y, sx, sy, rot, step, pose, face, shield: t >= SHIELD_T, key: t >= KEY_T && t < T.open }
}

export function fxState(t, cam, theme, view, reduced) {
  const portals = WORLD.portals.map((p, i) => {
    if (reduced) return { x: cam + view * 0.14, lit: 1, o: theme.o[i] }
    return { x: p.x, lit: easeOut(ramp(t, p.t - 0.5, p.t - 0.25)), o: theme.o[i] }
  })
  if (reduced) {
    const k = ramp(t, T.RUN_END + 0.05, 5.0)
    return { lid: k, rays: k, raysRot: 0, badgeY: 27, badgeS: 1, badgeO: k, flash: 0, flashK: 0, flashX: 0, portals }
  }
  let flash = 0
  let flashK = 0
  let flashX = 0
  for (const p of WORLD.portals) {
    if (t >= p.t - 0.06 && t < p.t + 0.38) {
      flash = t < p.t + 0.05 ? easeOut(ramp(t, p.t - 0.06, p.t + 0.05)) : 1 - easeInOut(ramp(t, p.t + 0.05, p.t + 0.38))
      flashK = ramp(t, p.t - 0.06, p.t + 0.38)
      flashX = p.x
    }
  }
  const tc = Math.min(t, T.FINALE_END)
  return {
    lid: t < 5.15 ? 0 : easeSoft(ramp(t, 5.15, 5.4)),
    rays: easeOut(ramp(t, T.rays, 5.5)),
    raysRot: Math.max(0, tc - T.rays) * 12,
    badgeY: lerp(9, 27, easeSoft(ramp(t, T.badge, T.badgeLand))),
    badgeS: lerp(0.6, 1, easeOut(ramp(t, T.badge, 5.5))),
    badgeO: ramp(t, T.badge, T.badge + 0.12),
    flash,
    flashK,
    flashX,
    portals,
  }
}

/** Screen shake of the shield bashes, in world units. */
export function shakeAt(t, reduced) {
  let x = 0
  let y = 0
  if (!reduced) {
    for (const b of BASH_T) {
      if (t >= b && t < b + 0.2) {
        const amp = 0.22 * (1 - ramp(t, b, b + 0.2))
        x = amp * Math.sin(t * 55)
        y = amp * 0.5 * Math.cos(t * 70)
      }
    }
  }
  return { x, y }
}

export function badgeOnScreen(m, cam) {
  const x = m.sceneLeft + (CHEST_X - cam) * m.u
  const y = m.sceneTop + m.sceneH - (10 + 27) * m.u
  const R = Math.max(Math.hypot(x, y), Math.hypot(m.cw - x, y), Math.hypot(x, m.ch - y), Math.hypot(m.cw - x, m.ch - y))
  return { x, y, R }
}

export function creditState(t, m, cam, reduced) {
  const k = t - T.SCENE
  const cu = Math.max(0.01, Math.min(m.cw / 100, (1.6 * m.ch) / 100))
  const hw = m.cw / 2 / cu
  const hh = m.ch / 2 / cu
  const sizeK = hh > hw * 1.2 ? 1.35 : 1
  const b = badgeOnScreen(m, cam)
  const w = ramp(t, T.WHOOSH, T.SCENE)

  const whoosh = { o: 0, k: w, x: b.x, y: b.y, R: b.R }
  if (!reduced && t >= T.WHOOSH && t < T.SCENE) {
    whoosh.o = w < 0.3 ? easeOut(w / 0.3) : 1 - easeInOut(ramp(w, 0.45, 1))
  }
  const iris = reduced ? b.R : b.R * easeInOut(ramp(w, 0.2, 0.9))

  const pieces = PIECES.map((p, i) => {
    const depth = (0.7 + 0.5 * p.z) * sizeK
    const hx = p.fx * hw * 0.9
    const hy = p.fy * hh * 0.88
    let x
    let y
    let s
    let rot
    let st = 1
    let dir = 0
    let o
    if (reduced) {
      const mm = Math.max(Math.abs(hx) / hw, Math.abs(hy) / hh) || 1
      const f = Math.max(1, 0.8 / mm)
      x = hx * f
      y = hy * f
      s = depth
      rot = p.rot
      o = 0.35
    } else {
      const pop = ramp(k, p.pop, p.pop + 0.22)
      const v0 = 0.8 + (1 - p.z) * 0.6
      const q = ramp(k, v0, v0 + 1.0)
      const e = Math.pow(q, 2.2)
      const drift = 1 - e
      const r0 = Math.hypot(hx, hy)
      const a0 = Math.atan2(hy, hx)
      const a = a0 + SPIN * e
      const r = r0 * (1 - e)
      x = r * Math.cos(a) + drift * 0.9 * Math.sin(k * 1.1 + i * 1.7)
      y = r * Math.sin(a) + drift * 0.7 * Math.cos(k * 0.9 + i * 2.3)
      s = depth * (pop > 0 ? easeSoft(pop) : 0) * (1 - 0.88 * e)
      rot = p.rot + 4 * Math.sin(k * 1.3 + i) * drift + 600 * e
      if (q > 0 && q < 1) {
        const e2 = Math.pow(Math.min(1, q + 0.02), 2.2)
        const a2 = a0 + SPIN * e2
        const r2 = r0 * (1 - e2)
        dir = (Math.atan2(r2 * Math.sin(a2) - r * Math.sin(a), r2 * Math.cos(a2) - r * Math.cos(a)) * 180) / Math.PI
        st = 1 + 1.8 * e * (1 - ramp(q, 0.85, 1))
      }
      o = ramp(k, p.pop, p.pop + 0.08) * (1 - ramp(q, 0.82, 1)) * (0.8 + 0.2 * p.z)
    }
    const tf =
      'translate3d(' + f2(x * cu) + 'px,' + f2(y * cu) + 'px,0) rotate(' + f2(dir) + 'deg) scale(' +
      f2(st) + ',' + f2(1 / Math.sqrt(st)) + ') rotate(' + f2(rot - dir) + 'deg) scale(' + f2(Math.max(0, s)) + ')'
    return { id: p.id, x, y, s, rot, o, zi: 2 + Math.round(p.z * 10), tf }
  })

  const kv = Math.max(0, k - 0.7)
  const vortex = reduced
    ? { o: 0, r: 0, spin: 0, pulse: 0 }
    : {
        o: easeOut(ramp(k, 0.7, 1.1)) * (1 - ramp(k, 2.32, 2.45)),
        r: lerp(0.62, 0.04, Math.pow(ramp(k, 0.8, 2.42), 2)) * Math.min(hw, hh),
        spin: 90 * kv + 160 * kv * kv,
        pulse: 0.5 + 0.5 * Math.sin(k * Math.PI * 2 * 2.2),
      }
  const flash = reduced ? 0 : k < 2.42 ? easeOut(ramp(k, 2.3, 2.42)) : 1 - easeOut(ramp(k, 2.42, 2.9))
  const glow = reduced ? 0.6 : k < 2.42 ? 0.35 + 0.65 * easeOut(ramp(k, 0.8, 2.4)) : lerp(1, 0.6, ramp(k, 2.42, 3.0))
  return { k, cu, hw, hh, whoosh, pieces, vortex, flash, glow, lt: reduced ? 9 : k - 2.42, iris }
}

/** Centre of the credit text line, in px from the loader root's top-left. */
export function eyeFromRects(line, root) {
  return { x: line.left + line.width / 2 - root.left, y: line.top + line.height / 2 - root.top }
}

// ---------- particles: closed-form functions of t, seeded ----------

const DUST_BEATS = [
  { t: 0.02, kind: 'start', x: X0, slot: 0 },
  { t: BASH_T[0], kind: 'bash', x: WORLD.bugs[0].x - 2, slot: 3, flash: 12 },
  { t: BASH_T[1], kind: 'bash', x: WORLD.bugs[1].x - 2, slot: 6, flash: 13 },
  { t: 4.9, kind: 'brake', x: heroX(4.9), slot: 9 },
]
const DUST_LIFE = 0.4
const FLASH_LIFE = 0.22

export const DUST_SLOTS = 14

function buildDust() {
  const out = []
  DUST_BEATS.forEach((b, bi) => {
    const rnd = mulberry32(1000 + bi)
    const n = 2 + Math.floor(rnd() * 2)
    for (let i = 0; i < n; i++) {
      const size = 1.4 + rnd() * 1.0
      const dir = b.kind === 'start' ? -1 : b.kind === 'brake' ? 1 : i % 2 ? 1 : -1
      let vx
      let vy
      let y0
      if (b.kind === 'brake') {
        vx = 4 + rnd() * 4
        vy = 0.25 + rnd() * 0.75
        y0 = rnd() * 0.5
      } else {
        vx = dir * (2.5 + rnd() * 3.5)
        vy = 1 + rnd() * 2
        y0 = rnd() * 0.8
      }
      out.push({ id: b.slot + i, t: b.t, life: DUST_LIFE, x: b.x + dir * rnd(), y: y0, vx, vy, size, flash: false })
    }
    if (b.kind === 'bash') out.push({ id: b.flash, t: b.t, life: FLASH_LIFE, x: b.x, y: 5, vx: 0, vy: 0, size: 4.5, flash: true })
  })
  return out
}
const DUST = buildDust()

export function dustAt(t, reduced) {
  if (reduced) return []
  const res = []
  for (const d of DUST) {
    const age = t - d.t
    if (age < 0 || age >= d.life) continue
    const k = age / d.life
    let sc
    let o
    if (d.flash) {
      sc = k < 0.4 ? 0.5 + 0.9 * (k / 0.4) : 1.4 - 0.2 * ((k - 0.4) / 0.6)
      o = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6
    } else {
      sc = 1 + 0.6 * (1 - Math.pow(1 - k, 2))
      o = 1 - k * k
    }
    res.push({ id: d.id, x: d.x + d.vx * age, y: d.y + d.vy * age, s: sc, rot: 0, o, kind: d.flash ? 'star' : 'puff', size: d.size })
  }
  return res
}

export const CONFETTI_N = 24
const CONFETTI_GRAVITY = 70
const CONFETTI_END = 5.75
function buildConfetti() {
  const rnd = mulberry32(2024)
  const list = []
  for (let i = 0; i < CONFETTI_N; i++) {
    const ang = ((90 + (rnd() - 0.5) * 100) * Math.PI) / 180
    const sp = 22 + rnd() * 18
    const life = Math.min(0.4 + rnd() * 0.15, CONFETTI_END - T.open)
    list.push({
      id: i,
      x0: CHEST_X + (rnd() - 0.5) * 2,
      y0: 12,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      rot0: rnd() * 360,
      spin: (rnd() - 0.5) * 420,
      ph: rnd() * 6.28,
      fl: 7 + rnd() * 4,
      life,
    })
  }
  return list
}
const CONFETTI = buildConfetti()

export function confettiAt(t, reduced) {
  if (reduced || t >= CONFETTI_END) return []
  const res = []
  for (const p of CONFETTI) {
    const age = t - T.open
    if (age < 0 || age >= p.life) continue
    const e = Math.exp(-age)
    const f = age / p.life
    res.push({
      id: p.id,
      x: p.x0 + p.vx * (1 - e),
      y: p.y0 + (p.vy + CONFETTI_GRAVITY) * (1 - e) - CONFETTI_GRAVITY * age,
      s: Math.cos(p.ph + age * p.fl),
      rot: p.rot0 + p.spin * age,
      o: f > 0.65 ? (1 - f) / 0.35 : 1,
      kind: p.id % 3 === 0 ? 'ribbon' : 'strip',
      size: 0,
    })
  }
  return res
}

const SPARKLE_DUR = 0.2
function buildSparkles() {
  const rnd = mulberry32(77)
  const list = []
  const xs = [-9, -3, 3, 9]
  const ys = [14, 17, 11, 15.5]
  for (let i = 0; i < 4; i++) {
    list.push({ id: i, t: T.open + i * 0.006, x: CHEST_X + xs[i], y: ys[i], size: i % 2 ? 2 : 3, white: i === 2, dir: rnd() < 0.5 ? 1 : -1 })
  }
  for (let j = 0; j < 6; j++) {
    const a = -Math.PI / 2 + (j * Math.PI) / 3
    list.push({ id: 4 + j, t: T.badgeLand + j * 0.004, x: CHEST_X + 8 * Math.cos(a), y: 27 + 8 * Math.sin(a), size: j % 2 ? 1.5 : 2.5, white: j % 3 === 0, dir: rnd() < 0.5 ? 1 : -1 })
  }
  return list
}
export const SPARKLES = buildSparkles()

export function sparklesAt(t, reduced) {
  if (reduced) return []
  const res = []
  for (const s of SPARKLES) {
    const k = (t - s.t) / SPARKLE_DUR
    if (k <= 0 || k >= 1) continue
    const w = Math.sin(Math.PI * k)
    res.push({ id: s.id, x: s.x, y: s.y, s: 0.4 + 0.8 * w, rot: s.dir * 90 * k, o: Math.min(1, w * 1.6), kind: s.white ? 'white' : 'gold', size: s.size })
  }
  return res
}

export function buildFrame(t, dt, reduced, m) {
  const view = m.view
  const cam = camAt(t, view, reduced)
  const theme = themeState(t, reduced)
  const lcam = reduced || theme.idx === 4 ? 0 : cam - camX(theme.start, view)
  const progress = progressAt(t)
  return {
    t,
    dt,
    phase: phaseAt(t),
    reduced,
    progress,
    pct: Math.round(progress),
    u: m.u,
    view,
    cam,
    lcam,
    stage: theme.idx,
    theme: theme.o,
    shake: shakeAt(t, reduced),
    hero: heroState(t, reduced),
    fx: fxState(t, cam, theme, view, reduced),
    credit: creditState(t, m, cam, reduced),
    scene: t >= T.SCENE ? 'credit' : 'game',
    particles: { dust: dustAt(t, reduced), confetti: confettiAt(t, reduced), sparkles: sparklesAt(t, reduced) },
  }
}
