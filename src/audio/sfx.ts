import { ZZFX } from 'zzfx'
import { canPlay, ctx } from './ctx'
import { useAudioSettings } from './settings'

export type SfxName =
  | 'step'
  | 'interact'
  | 'portal'
  | 'locked'
  | 'correct'
  | 'wrong'
  | 'coin'
  | 'levelUp'
  | 'fanfare'
  | 'victory'
  | 'glitchHit'
  | 'glitchHeal'
  | 'glitchPop'
  | 'poof'
  | 'tap'
  | 'toast'
  | 'open'
  | 'close'
  | 'collect'

/** Named ZzFX parameters (all optional); mapped to the positional zzfx() argument list. */
interface P {
  v?: number // volume
  rnd?: number // randomness
  f: number // frequency (Hz)
  a?: number // attack
  s?: number // sustain
  r?: number // release
  sh?: number // shape: 0 sine, 1 triangle, 2 saw, 3 tan, 4 noise
  sl?: number // slide (x500 Hz/s)
  pj?: number // pitch jump (Hz)
  pjt?: number // pitch jump time
  rt?: number // repeat time
  mod?: number // modulation
  d?: number // echo delay
  dec?: number // decay
  sv?: number // sustain volume
  tr?: number // tremolo
  fl?: number // filter (negative = low-pass)
}

const args = (p: P) => [
  p.v ?? 1, p.rnd ?? 0, p.f, p.a ?? 0.004, p.s ?? 0.04, p.r ?? 0.14, p.sh ?? 0, 1, p.sl ?? 0, 0, p.pj ?? 0, p.pjt ?? 0,
  p.rt ?? 0, 0, p.mod ?? 0, 0, p.d ?? 0, p.sv ?? 1, p.dec ?? 0, p.tr ?? 0, p.fl ?? 0,
]

/** A soft bell-like note (sine, short attack, gentle echo). */
const bell = (f: number, v = 0.7, s = 0.05, r = 0.22): P => ({ v, f, s, r, d: 0.06 })

interface Step { at: number; p: P }
interface Def { gain: number; steps: Step[]; /** minimum ms between two plays of this sound */ gap?: number }

// Notes (Hz)
const C5 = 523, E5 = 659, G5 = 784, A5 = 880, B5 = 988, C6 = 1047, E6 = 1319, G6 = 1568

const DEFS: Record<SfxName, Def> = {
  step: { gain: 0.5, gap: 120, steps: [{ at: 0, p: { v: 0.5, rnd: 0.3, f: 120, s: 0.004, r: 0.05, sh: 1, sl: -1.5, fl: -500 } }] },
  interact: { gain: 0.8, steps: [{ at: 0, p: bell(E5, 0.6, 0.02, 0.12) }, { at: 70, p: bell(A5, 0.6, 0.03, 0.2) }] },
  portal: {
    gain: 0.9,
    steps: [
      { at: 0, p: { v: 0.55, f: 260, s: 0.2, r: 0.5, a: 0.08, sl: 1.6, tr: 0.2, rt: 0.09, d: 0.1 } },
      { at: 120, p: bell(C5, 0.5, 0.06, 0.3) },
      { at: 240, p: bell(G5, 0.5, 0.06, 0.3) },
      { at: 360, p: bell(C6, 0.5, 0.08, 0.5) },
    ],
  },
  locked: { gain: 0.8, steps: [{ at: 0, p: { v: 0.8, f: 170, s: 0.03, r: 0.14, sh: 1, sl: -1.2, fl: -900 } }, { at: 130, p: { v: 0.7, f: 140, s: 0.03, r: 0.18, sh: 1, sl: -1, fl: -900 } }] },
  correct: {
    gain: 0.9,
    steps: [{ at: 0, p: bell(C5, 0.7, 0.05, 0.22) }, { at: 90, p: bell(E5, 0.7, 0.05, 0.22) }, { at: 180, p: bell(G5, 0.75, 0.1, 0.4) }],
  },
  // gentle low "boop", never harsh
  wrong: { gain: 0.8, steps: [{ at: 0, p: { v: 0.7, f: 300, a: 0.01, s: 0.06, r: 0.2, sl: -0.5, fl: -1500 } }, { at: 130, p: { v: 0.6, f: 240, a: 0.01, s: 0.07, r: 0.28, sl: -0.4, fl: -1500 } }] },
  coin: { gain: 0.8, steps: [{ at: 0, p: { v: 0.6, f: B5, s: 0.03, r: 0.1, sh: 1 } }, { at: 70, p: { v: 0.7, f: E6, s: 0.05, r: 0.3, sh: 1, d: 0.05 } }] },
  levelUp: {
    gain: 0.9,
    steps: [C5, E5, G5, C6, E6, G6].map((f, i) => ({ at: i * 100, p: bell(f, 0.6, 0.06, i === 5 ? 0.6 : 0.25) })),
  },
  fanfare: {
    gain: 0.9,
    steps: [
      { at: 0, p: { v: 0.6, f: C5, s: 0.1, r: 0.15, sh: 1 } },
      { at: 150, p: { v: 0.6, f: C5, s: 0.1, r: 0.15, sh: 1 } },
      { at: 300, p: { v: 0.6, f: C5, s: 0.1, r: 0.15, sh: 1 } },
      { at: 450, p: { v: 0.7, f: G5, s: 0.3, r: 0.3, sh: 1, d: 0.05 } },
      { at: 900, p: { v: 0.6, f: E5, s: 0.1, r: 0.15, sh: 1 } },
      { at: 1050, p: { v: 0.7, f: G5, s: 0.1, r: 0.2, sh: 1 } },
      { at: 1200, p: { v: 0.6, f: C6, s: 0.5, r: 0.8, sh: 1, d: 0.08 } },
      { at: 1200, p: { v: 0.4, f: E6, s: 0.5, r: 0.8, d: 0.08 } },
      { at: 1200, p: { v: 0.4, f: G5, s: 0.5, r: 0.8, d: 0.08 } },
    ],
  },
  victory: {
    gain: 0.9,
    steps: [
      { at: 0, p: { v: 0.6, f: C5, s: 0.1, r: 0.2, sh: 1 } },
      { at: 220, p: { v: 0.6, f: E5, s: 0.1, r: 0.2, sh: 1 } },
      { at: 440, p: { v: 0.6, f: G5, s: 0.1, r: 0.2, sh: 1 } },
      { at: 660, p: { v: 0.7, f: C6, s: 0.2, r: 0.3, sh: 1, d: 0.05 } },
      { at: 1000, p: { v: 0.55, f: G5, s: 0.06, r: 0.12, sh: 1 } },
      { at: 1100, p: { v: 0.55, f: C6, s: 0.06, r: 0.12, sh: 1 } },
      { at: 1200, p: { v: 0.55, f: G5, s: 0.06, r: 0.12, sh: 1 } },
      { at: 1300, p: { v: 0.55, f: C6, s: 0.06, r: 0.12, sh: 1 } },
      { at: 1500, p: { v: 0.6, f: C5, s: 0.6, r: 1.0, sh: 1, d: 0.08 } },
      { at: 1500, p: { v: 0.5, f: E5, s: 0.6, r: 1.0, d: 0.08 } },
      { at: 1500, p: { v: 0.5, f: G5, s: 0.6, r: 1.0, d: 0.08 } },
      { at: 1500, p: { v: 0.6, f: C6, s: 0.6, r: 1.0, sh: 1, d: 0.08 } },
      { at: 1700, p: bell(E6, 0.4, 0.03, 0.4) },
      { at: 1850, p: bell(G6, 0.4, 0.03, 0.4) },
      { at: 2000, p: bell(C6, 0.35, 0.03, 0.5) },
    ],
  },
  glitchHit: { gain: 0.8, steps: [{ at: 0, p: { v: 0.6, f: 700, s: 0.03, r: 0.18, sh: 1, sl: -5, d: 0.04 } }, { at: 90, p: { v: 0.5, f: 420, s: 0.03, r: 0.2, sh: 1, sl: -2, fl: -2500 } }] },
  glitchHeal: { gain: 0.8, steps: [{ at: 0, p: { v: 0.6, f: 240, a: 0.02, s: 0.1, r: 0.3, sl: 1.5, tr: 0.35, rt: 0.08, fl: -2000 } }] },
  glitchPop: {
    gain: 0.8,
    steps: [
      { at: 0, p: { v: 0.5, rnd: 0.1, f: 520, s: 0.03, r: 0.16, sh: 4, sl: -1.5, fl: -1800 } },
      { at: 40, p: { v: 0.5, f: 260, s: 0.04, r: 0.12, sl: 6, pj: 180, pjt: 0.4 } },
      { at: 120, p: bell(C6, 0.5, 0.03, 0.2) },
      { at: 200, p: bell(G5, 0.42, 0.03, 0.22) },
      { at: 280, p: bell(E5, 0.34, 0.03, 0.25) },
      { at: 360, p: bell(C5, 0.26, 0.04, 0.3) },
    ],
  },
  poof: { gain: 0.7, steps: [{ at: 0, p: { v: 0.5, f: 380, s: 0.02, r: 0.14, sh: 4, sl: -1, fl: -1200 } }, { at: 30, p: { v: 0.35, f: 520, s: 0.01, r: 0.12, sl: -2.5 } }] },
  tap: { gain: 0.7, steps: [{ at: 0, p: { v: 0.6, f: 620, s: 0.008, r: 0.06, sh: 1, sl: -2 } }] },
  toast: { gain: 0.7, steps: [{ at: 0, p: bell(E5, 0.5, 0.02, 0.15) }, { at: 90, p: bell(G5, 0.5, 0.03, 0.22) }] },
  open: { gain: 0.8, steps: [{ at: 0, p: { v: 0.55, f: 380, s: 0.03, r: 0.12, sl: 3, fl: -3000 } }, { at: 70, p: bell(A5, 0.4, 0.03, 0.2) }] },
  close: { gain: 0.8, steps: [{ at: 0, p: { v: 0.5, f: 700, s: 0.02, r: 0.1, sl: -3, fl: -3000 } }, { at: 70, p: { v: 0.45, f: 420, s: 0.03, r: 0.14, sl: -1 } }] },
  collect: { gain: 0.9, steps: [{ at: 0, p: { v: 0.6, f: G5, s: 0.03, r: 0.1, sh: 1 } }, { at: 70, p: bell(C6, 0.6, 0.04, 0.18) }, { at: 150, p: bell(E6, 0.6, 0.08, 0.35) }] },
}

const NAMES = Object.keys(DEFS) as SfxName[]

const lastPlayed: Record<SfxName, number> = Object.fromEntries(NAMES.map((n) => [n, -1e9])) as Record<SfxName, number>

// Buffers are built lazily; only voices with randomness get several variants.
const VARIANTS = 4
const cache = new WeakMap<P, AudioBuffer[]>()
const cursor = new WeakMap<P, number>()

function buildBuffer(p: P): AudioBuffer {
  const samples = ZZFX.buildSamples(...args(p))
  const buf = ctx.createBuffer(1, samples.length, ZZFX.sampleRate)
  buf.getChannelData(0).set(samples)
  return buf
}

function buffersFor(p: P): AudioBuffer[] {
  let list = cache.get(p)
  if (!list) {
    list = []
    cache.set(p, list)
  }
  const want = (p.rnd ?? 0) > 0 ? VARIANTS : 1
  while (list.length < want) list.push(buildBuffer(p))
  return list
}

function nextBuffer(p: P): AudioBuffer {
  const list = buffersFor(p)
  const i = cursor.get(p) ?? 0
  cursor.set(p, (i + 1) % list.length)
  return list[i % list.length]
}

let bus: GainNode | null = null

const busLevel = (): number => {
  const s = useAudioSettings.getState()
  return s.sfxOn ? s.sfxVolume * 0.55 : 0
}

function getBus(): GainNode {
  if (!bus) {
    bus = ctx.createGain()
    bus.gain.value = busLevel()
    bus.connect(ctx.destination)
    useAudioSettings.subscribe(() => {
      bus?.gain.setTargetAtTime(busLevel(), ctx.currentTime, 0.02)
    })
  }
  return bus
}

/** Build every buffer in idle time, one sound per idle slot. Call once after unlock. */
export function prewarmSfx(): void {
  const queue = NAMES.slice()
  const step = () => {
    const name = queue.shift()
    if (!name) return
    try {
      for (const s of DEFS[name].steps) buffersFor(s.p)
    } catch {
      /* audio unavailable */
    }
    schedule()
  }
  const schedule = () => {
    if (!queue.length) return
    if (typeof requestIdleCallback === 'function') requestIdleCallback(step)
    else setTimeout(step, 16)
  }
  schedule()
}

/** Play a sound effect. Silent until the first user gesture unlocked audio, or when SFX is off. */
export function play(name: SfxName): void {
  const st = useAudioSettings.getState()
  if (!st.sfxOn || st.sfxVolume <= 0 || !canPlay()) return
  const def = DEFS[name]
  const now = performance.now()
  if (now - lastPlayed[name] < (def.gap ?? 60)) return
  lastPlayed[name] = now
  try {
    const out = ctx.createGain()
    out.gain.value = def.gain
    out.connect(getBus())
    const t0 = ctx.currentTime + 0.005
    let lastEnd = -1
    let lastSrc: AudioBufferSourceNode | null = null
    for (const s of def.steps) {
      const buf = nextBuffer(s.p)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(out)
      const start = t0 + s.at / 1000
      src.start(start)
      const end = start + buf.duration
      if (end > lastEnd) {
        lastEnd = end
        lastSrc = src
      }
    }
    if (lastSrc) lastSrc.onended = () => out.disconnect()
    else out.disconnect()
  } catch {
    /* audio unavailable */
  }
}
