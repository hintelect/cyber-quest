// Idle screen-saver state machine. Pure: no DOM, no clock. Time arrives as `now` (ms) on every event.
// `createIdleRunner` holds the timer logic (injected clock + timers) so it can be tested without React.

export const IDLE_MS = 60_000
export const FADE_IN_MS = 1000
export const FADE_OUT_MS = 240
export const MOVE_PX = 6
export const MOVE_GRACE_MS = 1000
export const SWALLOW_MS = 600

export const IDLE_STRINGS = { on: 'Скрийнсейвърът е включен', off: 'Скрийнсейвърът е изключен' }

const WAKE_KINDS = new Set(['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown', 'wheel'])
const POINTER_TAIL_KINDS = new Set(['pointerdown', 'touchstart', 'mousedown'])

export function initialIdle(now, opts = {}) {
  return {
    phase: 'off',
    at: now,
    since: now,
    acc: 0,
    hidden: !!opts.hidden,
    blocked: !!opts.blocked,
    keys: [],
    pointers: [],
    wakeKey: null,
    pointerTail: false,
    tailUntil: 0,
    origin: null,
  }
}

export const isSaverShown = (s) => s.phase !== 'off'
export const isSaverCovering = (s) => s.phase === 'on'

const counting = (s) => s.phase === 'off' && !s.hidden && !s.blocked && s.keys.length === 0 && s.pointers.length === 0

export function nextIdleDeadline(s) {
  if (s.phase === 'in') return s.at + FADE_IN_MS
  if (s.phase === 'out') return s.at + FADE_OUT_MS
  return counting(s) ? s.since + (IDLE_MS - s.acc) : null
}

export function idleAction(s, input, now) {
  if (input.kind === 'blur') return 'pass'
  const isMove = input.kind === 'move'
  if (s.phase === 'in' || s.phase === 'on') {
    if (isMove || input.kind === 'wheel') return 'stop'
    if (input.kind === 'keydown' && input.passthrough) return 'stop'
    return 'swallow'
  }
  if (s.phase === 'out') {
    if (isMove) return 'pass'
    if (input.kind === 'wheel') return 'stop'
    if (input.kind === 'keydown' && input.passthrough) return 'stop'
    return 'swallow'
  }
  // off
  if ((input.kind === 'keyup' || input.kind === 'keypress') && s.wakeKey !== null && input.code === s.wakeKey) return 'swallow'
  if (input.kind === 'keydown' && input.repeat && s.wakeKey !== null && input.code === s.wakeKey) return 'swallow'
  if (
    (input.kind === 'pointerup' || input.kind === 'touchend' || input.kind === 'mouseup' || input.kind === 'click') &&
    (s.pointerTail || now < s.tailUntil)
  ) {
    return 'swallow'
  }
  return 'pass'
}

const without = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : list)

/** Bookkeeping that applies in every phase (tail and wake-key release). */
function bookkeeping(s, input, now) {
  let next = s
  if ((input.kind === 'pointerup' || input.kind === 'touchend') && s.pointerTail) {
    next = { ...next, pointerTail: false, tailUntil: now + SWALLOW_MS }
  }
  if (input.kind === 'keyup' && s.wakeKey !== null && input.code === s.wakeKey) {
    next = { ...next, wakeKey: null }
  }
  return next
}

function reduceInput(s, input, now) {
  if (s.phase === 'off') {
    if (input.kind === 'blur') {
      if (s.keys.length === 0 && s.pointers.length === 0) return s
      return { ...s, keys: [], pointers: [], since: now, acc: 0 }
    }
    if (input.kind === 'keydown' && input.repeat && s.wakeKey !== null && input.code === s.wakeKey) return s
    let next = bookkeeping(s, input, now)
    next = { ...next, since: now, acc: 0 }
    if (input.kind === 'pointerdown') {
      next.pointers = next.pointers.includes(input.id) ? next.pointers : [...next.pointers, input.id]
      next.pointerTail = false
      next.tailUntil = 0
    } else if (input.kind === 'pointerup') {
      next.pointers = without(next.pointers, input.id)
    } else if (input.kind === 'touchstart') {
      next.pointerTail = false
      next.tailUntil = 0
    } else if (input.kind === 'keydown') {
      next.keys = next.keys.includes(input.code) ? next.keys : [...next.keys, input.code]
      next.wakeKey = null
    } else if (input.kind === 'keyup') {
      next.keys = without(next.keys, input.code)
    }
    return next
  }
  if (s.phase === 'out') return bookkeeping(s, input, now)

  // in / on
  let wake = WAKE_KINDS.has(input.kind)
  let origin = s.origin
  if (input.kind === 'move') {
    if (now - s.at < MOVE_GRACE_MS) return s
    if (origin === null) return { ...s, origin: { x: input.x, y: input.y } }
    wake = Math.hypot(input.x - origin.x, input.y - origin.y) >= MOVE_PX
  }
  if (!wake) return bookkeeping(s, input, now)
  const next = { ...s, phase: 'out', at: now }
  if (input.kind === 'keydown') next.wakeKey = input.code
  if (POINTER_TAIL_KINDS.has(input.kind)) next.pointerTail = true
  if (input.kind === 'click') next.tailUntil = now + SWALLOW_MS
  return next
}

export function idleReducer(s, e) {
  switch (e.type) {
    case 'tick': {
      if (s.phase === 'in') return e.now >= s.at + FADE_IN_MS ? { ...s, phase: 'on' } : s
      if (s.phase === 'on') return s
      if (s.phase === 'out') {
        return e.now >= s.at + FADE_OUT_MS ? { ...s, phase: 'off', at: e.now, since: e.now, acc: 0, origin: null } : s
      }
      const d = nextIdleDeadline(s)
      return d !== null && e.now >= d ? { ...s, phase: 'in', at: e.now, origin: null } : s
    }
    case 'visibility': {
      if (s.hidden === e.hidden) return s
      if (s.phase !== 'off') return { ...s, hidden: e.hidden }
      if (e.hidden) {
        const acc = counting(s) ? s.acc + (e.now - s.since) : s.acc
        return { ...s, hidden: true, acc, since: e.now, keys: [], pointers: [] }
      }
      return { ...s, hidden: false, since: e.now }
    }
    case 'blocked': {
      if (s.blocked === e.blocked) return s
      if (e.blocked) {
        if (s.phase === 'in' || s.phase === 'on') return { ...s, blocked: true, phase: 'out', at: e.now }
        return { ...s, blocked: true, acc: 0 }
      }
      return { ...s, blocked: false, since: e.now, acc: 0 }
    }
    case 'input':
      return reduceInput(s, e.input, e.now)
    default:
      return s
  }
}

export function createIdleRunner({ now, setTimer, clearTimer, onChange, initial }) {
  let state = initial ?? initialIdle(now())
  let handle = null
  let armedDeadline = null
  let stopped = false

  function arm() {
    if (stopped) return
    const d = nextIdleDeadline(state)
    if (d === null) return
    if (handle !== null && armedDeadline !== null && d >= armedDeadline) return
    if (handle !== null) clearTimer(handle)
    armedDeadline = d
    handle = setTimer(fire, Math.max(0, Math.ceil(d - now())))
  }
  function fire() {
    if (stopped) return
    handle = null
    armedDeadline = null
    dispatch({ type: 'tick', now: now() })
  }
  function dispatch(e) {
    if (stopped) return
    const prev = state
    state = idleReducer(state, e)
    if (state !== prev) onChange(state, prev)
    arm()
  }

  arm()
  return {
    dispatch,
    input(i) {
      const t = now()
      const act = idleAction(state, i, t)
      dispatch({ type: 'input', input: i, now: t })
      return act
    },
    getState: () => state,
    stop() {
      stopped = true
      if (handle !== null) clearTimer(handle)
      handle = null
      armedDeadline = null
    },
  }
}
