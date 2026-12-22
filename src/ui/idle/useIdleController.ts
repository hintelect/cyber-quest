import { useEffect } from 'react'
import { createIdleRunner, initialIdle } from '../../state/idle.mjs'
import type { IdleInput } from '../../state/idle.mjs'
import { isIdleBlocked, useScreenSaver } from '../../state/screenSaver'
import { useUI } from '../../state/ui'
import { useProfile } from '../../state/profile'
import { useFinale } from '../../state/finale'
import { useLoading } from '../../state/loading'

const FKEY = /^F\d{1,2}$/

/** Maps a DOM event to the idle machine's input (null = not an input we track). */
function toInput(e: Event): IdleInput | null {
  switch (e.type) {
    case 'pointermove':
      return { kind: 'move', x: (e as PointerEvent).clientX, y: (e as PointerEvent).clientY }
    case 'pointerdown':
      return { kind: 'pointerdown', id: (e as PointerEvent).pointerId }
    case 'pointerup':
    case 'pointercancel':
      return { kind: 'pointerup', id: (e as PointerEvent).pointerId }
    case 'touchstart':
      return { kind: 'touchstart' }
    case 'touchend':
    case 'touchcancel':
      return { kind: 'touchend' }
    case 'mousedown':
      return { kind: 'mousedown' }
    case 'mouseup':
      return { kind: 'mouseup' }
    case 'click':
    case 'auxclick':
    case 'dblclick':
    case 'contextmenu':
      return { kind: 'click' }
    case 'keydown': {
      const k = e as KeyboardEvent
      const passthrough = k.ctrlKey || k.metaKey || k.altKey || k.code === 'Tab' || FKEY.test(k.code)
      return { kind: 'keydown', code: k.code, repeat: k.repeat, passthrough }
    }
    case 'keyup':
      return { kind: 'keyup', code: (e as KeyboardEvent).code }
    case 'keypress':
      return { kind: 'keypress', code: (e as KeyboardEvent).code }
    case 'wheel':
      return { kind: 'wheel' }
    case 'blur':
      return { kind: 'blur' }
    default:
      return null
  }
}

const ACTIVE = [
  'pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'auxclick', 'dblclick', 'contextmenu',
  'touchstart', 'touchend', 'touchcancel', 'keydown', 'keyup', 'keypress',
] as const
const PASSIVE = ['pointermove', 'wheel'] as const

/**
 * Wires the idle machine to the page: window capture listeners (the waking input is stopped with stopPropagation,
 * never the immediate variant, so the audio unlock and input-mode capture listeners still run), tab visibility
 * and the "blocked" stores. Publishes the phase into `useScreenSaver`.
 */
export function useIdleController(): void {
  useEffect(() => {
    const now = () => performance.now()
    const runner = createIdleRunner({
      now,
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
      onChange: (s, prev) => {
        if (s.phase !== prev.phase) useScreenSaver.setState({ phase: s.phase })
      },
      initial: initialIdle(now(), { hidden: document.hidden, blocked: isIdleBlocked() }),
    })

    const onEvent = (e: Event) => {
      const input = toInput(e)
      if (!input) return
      const act = runner.input(input)
      if (act === 'pass') return
      if (act === 'swallow' && e.cancelable) e.preventDefault()
      e.stopPropagation()
    }
    for (const t of ACTIVE) window.addEventListener(t, onEvent, { capture: true, passive: false })
    for (const t of PASSIVE) window.addEventListener(t, onEvent, { capture: true, passive: true })
    window.addEventListener('blur', onEvent)
    const onVisibility = () => runner.dispatch({ type: 'visibility', hidden: document.hidden, now: now() })
    document.addEventListener('visibilitychange', onVisibility)

    let blocked = isIdleBlocked()
    const onStores = () => {
      const b = isIdleBlocked()
      if (b === blocked) return
      blocked = b
      runner.dispatch({ type: 'blocked', blocked: b, now: now() })
    }
    const unsubs = [useUI, useProfile, useFinale, useLoading].map((st) => st.subscribe(onStores))
    onStores()

    return () => {
      for (const t of ACTIVE) window.removeEventListener(t, onEvent, { capture: true })
      for (const t of PASSIVE) window.removeEventListener(t, onEvent, { capture: true })
      window.removeEventListener('blur', onEvent)
      document.removeEventListener('visibilitychange', onVisibility)
      for (const u of unsubs) u()
      runner.stop()
      useScreenSaver.setState({ phase: 'off' })
    }
  }, [])
}
