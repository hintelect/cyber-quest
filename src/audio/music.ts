import type { SceneId } from '../state/ui'
import { ctx } from './ctx'
import { useAudioSettings } from './settings'

/* ------------------------------------------------------------------ data */

export interface Voice {
  type: OscillatorType
  vol: number
  /** attack seconds */
  a: number
  /** decay seconds (to sustain level) */
  d: number
  /** sustain level 0..1 */
  s: number
  /** release seconds */
  r: number
  /** gain of an added octave-up sine (marimba / bell colour) */
  harm?: number
  /** detune in cents: voice is doubled at +/- detune (pads) */
  detune?: number
}

export const MAJOR = [0, 2, 4, 5, 7, 9, 11]
export const MINOR = [0, 2, 3, 5, 7, 8, 10]
export const LYDIAN = [0, 2, 4, 6, 7, 9, 11]

export type BassPattern = 'root' | 'oompah' | 'walk' | 'sway'

export interface Scene {
  /** MIDI note of scale degree 0 (before the octave offsets below) */
  root: number
  scale: number[]
  bpm: number
  /** melody offset in scale degrees (7 = one octave up) */
  melOff: number
  /** 8 bars of 8 eighth-note tokens; "r" rest, "." hold, number = scale degree */
  melA: string[]
  /** replaces bars 5-8 on the second pass (16-bar loop) */
  melB: string[]
  /** chord root degree for each of the 8 bars (repeats in the second pass) */
  chords: number[]
  bass: BassPattern
  arp?: number[]
  cutoff: number
  mel: Voice
  bassV: Voice
  pad: Voice
  arpV?: Voice
}

export const SCENES: Record<SceneId, Scene> = {
  // calm bell tune: the hub
  lobby: {
    root: 60, scale: MAJOR, bpm: 92, melOff: 7, cutoff: 2400,
    chords: [0, 5, 3, 4, 0, 5, 3, 4], bass: 'root',
    melA: ['4 . 2 4 7 . 4 .', '5 . 7 . 9 . 7 .', '7 . 5 . 3 5 7 .', '6 . 4 . 1 . r .', '4 . 7 . 9 . 7 4', '9 . 7 . 5 . 7 .', '7 . 5 . 3 . 5 .', '4 . 6 . 8 . r .'],
    melB: ['9 . 7 . 4 . 7 .', '9 . 7 . 5 . 7 9', '10 . 9 . 7 . 5 .', '4 . 6 . 7 . . .'],
    mel: { type: 'sine', vol: 0.5, a: 0.006, d: 0.5, s: 0.15, r: 0.5, harm: 0.25 },
    bassV: { type: 'triangle', vol: 0.55, a: 0.02, d: 0.4, s: 0.5, r: 0.3 },
    pad: { type: 'triangle', vol: 0.12, a: 0.5, d: 0.5, s: 0.8, r: 0.9, detune: 6 },
  },
  // academy: curious, gentle minor, flute-like
  academy: {
    root: 57, scale: MINOR, bpm: 84, melOff: 7, cutoff: 2000,
    chords: [0, 5, 2, 6, 0, 3, 6, 4], bass: 'root',
    melA: ['2 . 4 . 7 . 4 .', '5 . 7 . 9 . 7 .', '6 . 4 . 2 . 4 6', '8 . 6 . 4 . r .', '7 . 9 . 11 . 9 7', '10 . 7 . 5 . 7 .', '8 . 10 . 8 . 6 .', '6 . 4 . 2 . r .'],
    melB: ['11 . 9 . 7 . 9 .', '10 . 9 . 7 . 5 .', '8 . 6 . 8 . 10 .', '11 . . . . . r .'],
    mel: { type: 'sine', vol: 0.55, a: 0.04, d: 0.3, s: 0.7, r: 0.3 },
    bassV: { type: 'triangle', vol: 0.5, a: 0.03, d: 0.4, s: 0.5, r: 0.3 },
    pad: { type: 'triangle', vol: 0.12, a: 0.6, d: 0.5, s: 0.8, r: 1, detune: 8 },
  },
  // messages town: bouncy marimba, oom-pah
  messages: {
    root: 53, scale: MAJOR, bpm: 108, melOff: 7, cutoff: 2600,
    chords: [0, 3, 4, 0, 5, 3, 4, 0], bass: 'oompah',
    melA: ['4 . 2 4 7 . 4 2', '3 5 7 . 5 . 3 .', '4 6 8 . 6 . 4 .', '7 . 4 2 4 . r .', '5 . 7 9 7 . 5 .', '7 . 5 . 3 5 7 .', '8 . 6 . 4 6 8 .', '7 . 4 . 2 . 4 .'],
    melB: ['9 . 7 5 7 . 9 .', '10 . 9 7 5 . 7 .', '8 . 6 8 10 . 8 .', '7 . . . 7 . r .'],
    mel: { type: 'triangle', vol: 0.55, a: 0.004, d: 0.22, s: 0, r: 0.15, harm: 0.3 },
    bassV: { type: 'triangle', vol: 0.5, a: 0.01, d: 0.18, s: 0.1, r: 0.1 },
    pad: { type: 'sine', vol: 0.1, a: 0.3, d: 0.3, s: 0.7, r: 0.6, detune: 5 },
  },
  // privacy: dreamy lydian, slow, arpeggio shimmer
  privacy: {
    root: 51, scale: LYDIAN, bpm: 72, melOff: 7, cutoff: 1900,
    chords: [0, 1, 0, 4, 5, 1, 0, 4], bass: 'root',
    melA: ['4 . . . 2 . . .', '3 . . . 5 . 3 .', '4 . 7 . . . 4 .', '6 . . . 4 . . .', '7 . 9 . 7 . 5 .', '5 . 3 . 1 . 3 .', '2 . 4 . 7 . . .', '6 . 4 . . . r .'],
    melB: ['9 . 7 . 9 . 11 .', '10 . 8 . 5 . 3 .', '7 . 4 . 2 . 4 .', '6 . . . . . r .'],
    arp: [0, 2, 4, 7, 4, 2],
    mel: { type: 'sine', vol: 0.5, a: 0.01, d: 0.8, s: 0.2, r: 0.9, harm: 0.2 },
    bassV: { type: 'sine', vol: 0.6, a: 0.05, d: 0.6, s: 0.6, r: 0.5 },
    pad: { type: 'triangle', vol: 0.16, a: 0.8, d: 0.5, s: 0.85, r: 1.2, detune: 9 },
    arpV: { type: 'sine', vol: 0.18, a: 0.005, d: 0.3, s: 0, r: 0.3 },
  },
  // scams: playful fair, quick plucks, oom-pah
  scams: {
    root: 55, scale: MAJOR, bpm: 124, melOff: 7, cutoff: 2800,
    chords: [0, 3, 0, 4, 0, 3, 4, 0], bass: 'oompah',
    melA: ['4 . 4 2 4 7 . .', '7 . 5 7 5 3 . .', '4 . 4 2 4 7 9 .', '8 . 6 4 6 . r .', '7 . 9 . 7 4 2 4', '5 . 7 . 5 3 5 7', '8 6 4 6 8 . . .', '7 . 4 . 7 . r .'],
    melB: ['9 . 7 9 11 . 9 .', '10 . 7 5 7 . 10 .', '8 . 11 . 8 . 6 4', '7 . . 7 7 . r .'],
    mel: { type: 'square', vol: 0.16, a: 0.003, d: 0.12, s: 0, r: 0.08, harm: 0.5 },
    bassV: { type: 'triangle', vol: 0.5, a: 0.008, d: 0.15, s: 0.1, r: 0.08 },
    pad: { type: 'sine', vol: 0.08, a: 0.2, d: 0.3, s: 0.7, r: 0.4, detune: 4 },
  },
  // browsing harbour: breezy, swaying bass, flowing arpeggio
  browsing: {
    root: 57, scale: MAJOR, bpm: 100, melOff: 7, cutoff: 2500,
    chords: [0, 4, 5, 3, 0, 4, 3, 4], bass: 'sway',
    melA: ['2 . 4 . 7 . 9 .', '8 . 6 . 4 . 6 .', '9 . 7 . 5 . 7 .', '5 . 7 . 10 . 7 .', '9 . 11 . 9 . 7 .', '8 . 11 . 8 . 6 .', '10 . 7 . 5 . 7 .', '6 . 8 . 4 . r .'],
    melB: ['11 . 9 . 11 . 9 .', '11 . 8 . 6 . 8 .', '10 . 9 . 7 . 5 .', '4 . 6 . 7 . . .'],
    arp: [0, 2, 4, 2],
    mel: { type: 'sine', vol: 0.5, a: 0.03, d: 0.4, s: 0.55, r: 0.4, harm: 0.15 },
    bassV: { type: 'triangle', vol: 0.5, a: 0.02, d: 0.35, s: 0.5, r: 0.25 },
    pad: { type: 'triangle', vol: 0.1, a: 0.5, d: 0.5, s: 0.8, r: 0.9, detune: 7 },
    arpV: { type: 'triangle', vol: 0.14, a: 0.005, d: 0.25, s: 0, r: 0.2 },
  },
  // final: heroic but calm, warm pads, wide leaps
  final: {
    root: 50, scale: MAJOR, bpm: 88, melOff: 7, cutoff: 2000,
    chords: [0, 4, 5, 3, 0, 3, 4, 0], bass: 'root',
    melA: ['0 . . . 4 . 7 .', '8 . . . 6 . 4 .', '9 . . . 7 . 5 .', '5 . 7 . 10 . . .', '11 . . . 9 . 7 .', '10 . 7 . 5 . 7 .', '8 . 11 . 13 . 11 .', '9 . . . 7 . . .'],
    melB: ['7 . 9 . 11 . 9 .', '10 . 12 . 10 . 7 .', '13 . 11 . 8 . 6 .', '7 . . . . . . .'],
    mel: { type: 'triangle', vol: 0.5, a: 0.04, d: 0.5, s: 0.55, r: 0.6, harm: 0.2 },
    bassV: { type: 'sine', vol: 0.7, a: 0.04, d: 0.5, s: 0.7, r: 0.5 },
    pad: { type: 'sawtooth', vol: 0.06, a: 0.9, d: 0.5, s: 0.85, r: 1.3, detune: 10 },
  },
}

/* ------------------------------------------------------------------ audio graph */

const MASTER_MAX = 0.2 // musicVolume 0.7 (default) -> ~0.14
const FADE = 1.2
const LOOKAHEAD = 0.45
const TICK_MS = 40
const DUCK_LEVEL = 0.5

let master: GainNode | null = null
let duck: GainNode | null = null
let unlocked = false
let want: SceneId = 'lobby'
let ducked = false
let timer: number | undefined

interface Bus { gain: GainNode; lp: BiquadFilterNode; scene: Scene }
let bus: Bus | null = null
let stepIdx = 0
let nextTime = 0
let melMap = new Map<number, { deg: number; len: number }>()
let melSteps = 128

function graph(): { master: GainNode; duck: GainNode } {
  if (!master || !duck) {
    master = ctx.createGain()
    duck = ctx.createGain()
    duck.gain.value = ducked ? DUCK_LEVEL : 1
    duck.connect(master)
    master.connect(ctx.destination)
    master.gain.value = 0
  }
  return { master, duck }
}

const degMidi = (sc: Scene, deg: number) => {
  const n = sc.scale.length
  return sc.root + Math.floor(deg / n) * 12 + sc.scale[((deg % n) + n) % n]
}
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

function note(b: Bus, t: number, midi: number, dur: number, v: Voice, gainMul = 1) {
  const f = hz(midi)
  const env = ctx.createGain()
  const sides: GainNode[] = []
  const peak = v.vol * gainMul
  env.gain.setValueAtTime(0.0001, t)
  env.gain.linearRampToValueAtTime(peak, t + v.a)
  env.gain.setTargetAtTime(peak * v.s, t + v.a, Math.max(0.01, v.d / 3))
  const end = t + Math.max(dur, v.a + 0.02)
  env.gain.setTargetAtTime(0.0001, end, Math.max(0.01, v.r / 3))
  env.connect(b.gain)
  const stopAt = end + v.r * 1.6 + 0.1
  const mk = (type: OscillatorType, freq: number, detune: number, g: number) => {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    o.detune.value = detune
    if (g === 1) o.connect(env)
    else {
      const gg = ctx.createGain()
      gg.gain.value = g
      sides.push(gg)
      o.connect(gg).connect(env)
    }
    o.start(t)
    o.stop(stopAt)
    return o
  }
  const first = mk(v.type, f, v.detune ? -v.detune : 0, v.detune ? 0.5 : 1)
  if (v.detune) mk(v.type, f, v.detune, 0.5)
  if (v.harm) mk('sine', f * 2, 0, v.harm)
  first.onended = () => {
    env.disconnect()
    for (const g of sides) g.disconnect()
  }
}

function buildMelody(sc: Scene) {
  const bars = [...sc.melA, ...sc.melA.slice(0, 4), ...sc.melB]
  const toks = bars.join(' ').split(/\s+/)
  melSteps = toks.length
  melMap = new Map()
  let cur: { start: number; deg: number } | null = null
  const flush = (end: number) => {
    if (cur) melMap.set(cur.start, { deg: cur.deg, len: end - cur.start })
    cur = null
  }
  toks.forEach((tk, i) => {
    if (tk === '.') return
    flush(i)
    if (tk !== 'r') cur = { start: i, deg: Number(tk) }
  })
  flush(toks.length)
}

function scheduleStep(b: Bus, step: number, t: number) {
  const sc = b.scene
  const sd = 60 / sc.bpm / 2 // one eighth note
  const bar = Math.floor(step / 8) % 8
  const inBar = step % 8
  const chord = sc.chords[bar]

  const m = melMap.get(step)
  if (m) note(b, t, degMidi(sc, m.deg + sc.melOff), m.len * sd * 0.95, sc.mel)

  // pad: one triad per bar
  if (inBar === 0) {
    for (const o of [0, 2, 4]) note(b, t, degMidi(sc, chord + o), 8 * sd * 0.98, sc.pad)
  }

  // bass
  const bassNote = (deg: number, len: number) => note(b, t, degMidi(sc, deg - 7), len * sd * 0.9, sc.bassV)
  switch (sc.bass) {
    case 'root':
      if (inBar === 0) bassNote(chord, 4)
      else if (inBar === 4) bassNote(chord, 4)
      break
    case 'oompah':
      if (inBar === 0 || inBar === 4) bassNote(chord, 1.6)
      else if (inBar === 2 || inBar === 6) bassNote(chord + 4, 1.4)
      break
    case 'walk':
      if (inBar % 2 === 0) bassNote(chord + [0, 2, 4, 2][inBar / 2], 1.8)
      break
    case 'sway':
      if (inBar === 0) bassNote(chord, 3)
      else if (inBar === 3) bassNote(chord + 4, 2.5)
      else if (inBar === 6) bassNote(chord, 2)
      break
  }

  // soft arpeggio
  if (sc.arp && sc.arpV) {
    const every = sc.arp.length > 4 ? 2 : 1
    if (inBar % every === 0) {
      const k = Math.floor(step / every) % sc.arp.length
      note(b, t, degMidi(sc, chord + sc.arp[k]), sd * every * 1.4, sc.arpV)
    }
  }
}

function tick() {
  if (!bus || ctx.state !== 'running') return
  const sd = 60 / bus.scene.bpm / 2
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    // After a stall (throttled timers) skip the missed steps silently
    // instead of scheduling a burst of notes in the past.
    if (nextTime >= ctx.currentTime - 0.05) scheduleStep(bus, stepIdx, nextTime)
    nextTime += sd
    stepIdx = (stepIdx + 1) % melSteps
  }
}

function startScene(id: SceneId) {
  const { duck: d } = graph()
  const sc = SCENES[id]
  const now = ctx.currentTime
  const old = bus
  if (old) {
    old.gain.gain.cancelScheduledValues(now)
    old.gain.gain.setValueAtTime(old.gain.gain.value, now)
    old.gain.gain.linearRampToValueAtTime(0, now + FADE)
    setTimeout(() => {
      old.gain.disconnect()
      old.lp.disconnect()
    }, (FADE + 0.4) * 1000)
  }
  const gain = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = sc.cutoff
  lp.Q.value = 0.4
  gain.connect(lp).connect(d)
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(1, now + FADE)
  bus = { gain, lp, scene: sc }
  buildMelody(sc)
  stepIdx = 0
  nextTime = now + 0.08
}

function startTimer() {
  if (timer === undefined) timer = window.setInterval(tick, TICK_MS)
}

function stopTimer() {
  if (timer !== undefined) {
    clearInterval(timer)
    timer = undefined
  }
}

function musicLive(): boolean {
  const s = useAudioSettings.getState()
  return s.musicOn && s.musicVolume > 0
}

function applyMaster() {
  if (!master) return
  const s = useAudioSettings.getState()
  master.gain.setTargetAtTime(s.musicOn ? MASTER_MAX * s.musicVolume : 0, ctx.currentTime, 0.08)
}

function sync() {
  if (!unlocked) return
  graph()
  applyMaster()
  if (musicLive()) {
    if (!bus) startScene(want)
    startTimer()
    tick()
  } else {
    stopTimer()
    if (bus) {
      const old = bus
      bus = null
      // let the master fade finish before cutting the graph
      setTimeout(() => {
        old.gain.disconnect()
        old.lp.disconnect()
      }, 500)
    }
  }
}

/* ------------------------------------------------------------------ public API */

/** Call from a user gesture: resumes the shared AudioContext and lets music start. */
export function unlockMusic(): void {
  if (ctx.state === 'suspended') void ctx.resume()
  if (unlocked) return
  unlocked = true
  sync()
}

export function setMusicScene(id: SceneId): void {
  if (id === want && bus) return
  want = id
  if (!unlocked || !musicLive()) return
  startScene(id)
  startTimer()
}

/** Duck the music (~50%) while a mission panel is open. */
export function setMusicDuck(on: boolean): void {
  ducked = on
  if (!duck) return
  duck.gain.setTargetAtTime(on ? DUCK_LEVEL : 1, ctx.currentTime, 0.25)
}

export function applyMusicSettings(): void {
  sync()
  if (duck) duck.gain.setTargetAtTime(ducked ? DUCK_LEVEL : 1, ctx.currentTime, 0.01)
}

/** Pause audio while the tab is hidden (timers are throttled there). */
export function onVisibility(hidden: boolean): void {
  if (!unlocked) return
  if (hidden) void ctx.suspend()
  else {
    void ctx.resume().then(() => {
      nextTime = Math.max(nextTime, ctx.currentTime + 0.05)
    })
  }
}
