// Pure state machine for the startup loading screen. No imports, no DOM: importable by `node --test` and by TS.
// The intro (run, finale, credit) always plays to its end; only `script end` leaves it. Real load state only
// decides when the fade may happen and the error / stall state. `script end` starts the credit hold; the fade needs
// both the hold to be complete and loading to be done.
export const STALL_MS = 20000
/** minimum time the assembled credit (with the link) stays up after `script end`, counted in visible time only */
export const CREDIT_HOLD_MS = 3000
export const FADE_MS = 400

export const STRINGS = {
  loading: 'Зареждане…',
  status: 'Зареждане',
  ready: 'Играта е готова',
  credit: 'Създадено с Worca',
  creditUrl: 'www.worca.dev',
  creditHref: 'https://worca.dev/',
  errorTitle: 'Опа! Играта не се зареди.',
  errorFailed: 'Провери връзката с интернет и опитай отново.',
  errorStalled: 'Зареждането отнема твърде дълго. Провери връзката с интернет и опитай отново.',
  retry: 'Опитай отново',
}

const INTRO = ['run', 'finale', 'credit']

export function initialStartup(now) {
  return { phase: 'run', isLoading: true, introPlayed: false, lastProgressAt: now, fadeEndsAt: null, fail: null, holdLeftMs: null, holdSince: null }
}

function toFade(s, now) {
  return { ...s, isLoading: false, phase: 'fade', fadeEndsAt: now + FADE_MS }
}

function holdDone(s, now) {
  const done = { ...s, holdLeftMs: 0, holdSince: null }
  return s.isLoading ? done : toFade(done, now)
}

export function startupReducer(s, e) {
  if (s.phase === 'error') return s
  if (e.type === 'fail') return { ...s, phase: 'error', fail: e.kind, fadeEndsAt: null }
  const p = s.phase
  switch (e.type) {
    case 'loading': {
      if (p === 'hidden') return e.loading ? { ...s, phase: 'loading', isLoading: true, lastProgressAt: e.now } : s
      if (p === 'hold') {
        if (e.loading) return s.isLoading ? s : { ...s, isLoading: true }
        if (s.holdLeftMs === 0) return toFade(s, e.now)
        return s.isLoading ? { ...s, isLoading: false } : s
      }
      if (p === 'loading') return e.loading ? (s.isLoading ? s : { ...s, isLoading: true }) : toFade(s, e.now)
      return s.isLoading === e.loading ? s : { ...s, isLoading: e.loading }
    }
    case 'script': {
      if (e.phase === 'finale') return p === 'run' ? { ...s, phase: 'finale' } : s
      if (e.phase === 'credit') return p === 'finale' ? { ...s, phase: 'credit' } : s
      if (e.phase === 'end' && INTRO.includes(p)) return { ...s, phase: 'hold', holdLeftMs: CREDIT_HOLD_MS, holdSince: e.now }
      return s
    }
    case 'progress':
      if (p === 'hidden' || p === 'fade') return s
      return s.lastProgressAt === e.now ? s : { ...s, lastProgressAt: e.now }
    case 'tick': {
      if (p === 'fade') {
        if (e.now < s.fadeEndsAt) return s
        const done = { ...s, introPlayed: true, fadeEndsAt: null }
        return s.isLoading ? { ...done, phase: 'loading', lastProgressAt: e.now } : { ...done, phase: 'hidden' }
      }
      let cur = s
      if (p === 'hold' && s.holdLeftMs > 0 && s.holdSince !== null && e.now - s.holdSince >= s.holdLeftMs) cur = holdDone(s, e.now)
      if (cur.phase !== 'fade' && cur.isLoading && p !== 'hidden' && e.now - cur.lastProgressAt >= STALL_MS) return { ...cur, phase: 'error', fail: 'stalled' }
      return cur
    }
    case 'visibility': {
      if (p !== 'hold' || !(s.holdLeftMs > 0)) return s
      if (e.hidden) {
        if (s.holdSince === null) return s
        const left = s.holdLeftMs - (e.now - s.holdSince)
        return left <= 0 ? holdDone(s, e.now) : { ...s, holdLeftMs: left, holdSince: null }
      }
      return s.holdSince === null ? { ...s, holdSince: e.now } : s
    }
    default:
      return s
  }
}

export function nextDeadline(s) {
  if (s.phase === 'error') return null
  if (s.phase === 'fade') return s.fadeEndsAt
  if (s.phase === 'hold') {
    const ds = []
    if (s.holdLeftMs > 0 && s.holdSince !== null) ds.push(s.holdSince + s.holdLeftMs)
    if (s.isLoading) ds.push(s.lastProgressAt + STALL_MS)
    return ds.length ? Math.min(...ds) : null
  }
  if (s.isLoading && (INTRO.includes(s.phase) || s.phase === 'hold' || s.phase === 'loading')) return s.lastProgressAt + STALL_MS
  return null
}

export function statusText(s) {
  if (s.phase === 'error') return `${STRINGS.errorTitle} ${s.fail === 'stalled' ? STRINGS.errorStalled : STRINGS.errorFailed}`
  if (s.phase === 'fade' || s.phase === 'hidden') return STRINGS.ready
  return STRINGS.status
}

export function isStartupCovering(s) {
  return s.phase === 'run' || s.phase === 'finale' || s.phase === 'credit' || s.phase === 'hold'
}

/** 'pass': the game may see the key. 'stop': only stop propagation (the focused loader link keeps its native Enter). 'swallow': block. */
export function keyAction(s, k) {
  if (!isStartupCovering(s)) return 'pass'
  if (k.ctrlKey || k.metaKey || k.altKey) return 'pass'
  if (k.key === 'Tab' || /^F([1-9]|1[0-2])$/.test(k.key)) return 'pass'
  if (k.inLoader) return 'stop'
  return 'swallow'
}

export function sessionPct(cur, base, prevBest) {
  const total = cur.total - base.total
  if (total <= 0) return prevBest
  return Math.max(prevBest, Math.min(99, Math.round(((cur.loaded - base.loaded) / total) * 100)))
}
