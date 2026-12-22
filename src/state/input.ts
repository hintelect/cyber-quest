import { create } from 'zustand'

/** 'auto': touch controls follow the last used input device; 'keyboard' / 'touch' force one. */
export type InputMode = 'auto' | 'keyboard' | 'touch'

const KEY = 'cyberquest.input.v1'
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

const loadMode = (): InputMode => {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'auto' || v === 'keyboard' || v === 'touch') return v
  } catch {
    /* storage unavailable */
  }
  return 'auto'
}

const coarseAtStart = () => typeof window !== 'undefined' && !!window.matchMedia?.('(any-pointer: coarse)').matches

const derive = (mode: InputMode, autoTouch: boolean) => (mode === 'touch' ? true : mode === 'keyboard' ? false : autoTouch)

interface InputState {
  mode: InputMode
  /** Auto detection result: coarse pointer at start, then the last used device. */
  autoTouch: boolean
  /** Whether the on-screen touch controls are active. */
  touchActive: boolean
  /** Virtual joystick, -1..1. y > 0 is forward (up on screen). Mutated in place and read via getState (no re-render). */
  joy: { x: number; y: number }
}

const initialMode = loadMode()
const initialAuto = coarseAtStart()

export const useInput = create<InputState>()(() => ({
  mode: initialMode,
  autoTouch: initialAuto,
  touchActive: derive(initialMode, initialAuto),
  joy: { x: 0, y: 0 },
}))

export const resetJoystick = () => {
  const j = useInput.getState().joy
  j.x = 0
  j.y = 0
}

export function setInputMode(mode: InputMode) {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    /* ignore */
  }
  useInput.setState((s) => ({ mode, touchActive: derive(mode, s.autoTouch) }))
}

function setAuto(autoTouch: boolean) {
  const s = useInput.getState()
  if (s.autoTouch === autoTouch) return
  useInput.setState({ autoTouch, touchActive: derive(s.mode, autoTouch) })
}

if (typeof window !== 'undefined') {
  // behaviour based detection (capture phase: runs before the game's own handlers)
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') setAuto(true)
      else if (e.pointerType === 'mouse') setAuto(false)
    },
    true,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (MOVE_KEYS.has(e.code)) setAuto(false)
    },
    true,
  )
  // keep the CSS in sync (finger-sized targets etc.)
  const sync = () => document.documentElement.classList.toggle('touch-ui', useInput.getState().touchActive)
  useInput.subscribe(sync)
  sync()
  // no iOS pinch zoom / long-press menus while touch controls are on
  const stop = (e: Event) => {
    if (useInput.getState().touchActive) e.preventDefault()
  }
  for (const t of ['gesturestart', 'gesturechange', 'contextmenu']) window.addEventListener(t, stop)
}
