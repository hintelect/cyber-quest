import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import './loader/intro.css'
import './loader/intro-credit.css'
import { useLoading } from '../state/loading'
import {
  STRINGS,
  initialStartup,
  keyAction,
  nextDeadline,
  sessionPct,
  startupReducer,
  statusText,
  isStartupCovering,
} from '../state/startup.mjs'
import IntroScene, { type ScriptPhase } from './loader/IntroScene'
import { Banner, ProgressBar, ProgressLabel } from './loader/Hud'
import { handOverSplash } from './splash'

/** Show delay on scene switches, so an already cached scene never flashes the cover. */
const SHOW_DELAY = 140

/** Compact cover for scene switches: banner, bar and label on the first sky, with the REAL progress. */
function SwitchCard(p: { pct: number }) {
  return (
    <div className="cq cq-switch">
      <div className="cq-switch-box">
        <Banner />
        <ProgressBar pct={p.pct} />
        <ProgressLabel pct={p.pct} />
      </div>
    </div>
  )
}

/**
 * Startup cover. The first load plays the scripted intro to its end (the bar there is the script, not the load);
 * real loading only decides when the fade may start, plus the error / stall card. Later scene switches get a small card.
 */
export default function LoadingOverlay() {
  const started = useLoading((s) => s.started)
  const pending = useLoading((s) => s.pending)
  const failed = useLoading((s) => s.failed)
  const loading = !started || pending > 0
  const [state, dispatch] = useReducer(startupReducer, undefined, () => initialStartup(performance.now()))
  const { phase, introPlayed } = state
  // the idle screen saver never starts while this card covers the page
  useEffect(() => useLoading.setState({ overlay: phase !== 'hidden' }), [phase])
  const [pct, setPct] = useState(0)
  const [cardShown, setCardShown] = useState(false)
  // read once at mount: a later change never restarts (and so never loops) the intro
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const base = useRef({ loaded: 0, total: 0 })
  const best = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)

  // the React scene paints underneath in this same frame, so the static splash can go without a flash
  useLayoutEffect(() => handOverSplash(), [])

  // safety net: if nothing ever suspended, don't block the game forever
  useEffect(() => {
    const t = setTimeout(() => useLoading.setState({ started: true }), 10_000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => dispatch({ type: 'loading', loading, now: performance.now() }), [loading])
  useEffect(() => {
    if (failed) dispatch({ type: 'fail', kind: 'failed', now: performance.now() })
  }, [failed])

  // stall clock: any change of drei's progress or of the loading flags counts as progress
  useEffect(() => dispatch({ type: 'progress', now: performance.now() }), [pending, started])
  useEffect(() => {
    let prev = ''
    return useProgress.subscribe((p) => {
      const sig = `${p.loaded}/${p.total}/${p.errors.length}`
      if (sig === prev) return
      prev = sig
      dispatch({ type: 'progress', now: performance.now() })
    })
  }, [])

  // a frozen or backgrounded tab must not count its sleep as a stall
  useEffect(() => {
    const onVisible = () => {
      dispatch({ type: 'visibility', hidden: document.hidden, now: performance.now() })
      if (document.visibilityState === 'visible') dispatch({ type: 'progress', now: performance.now() })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  // one timer for the next deadline (stall or end of the fade)
  useEffect(() => {
    const deadline = nextDeadline(state)
    if (deadline === null) return
    const t = setTimeout(() => dispatch({ type: 'tick', now: performance.now() }), Math.max(0, Math.ceil(deadline - performance.now())))
    return () => clearTimeout(t)
  }, [state])

  const onScript = useCallback((ph: ScriptPhase) => dispatch({ type: 'script', phase: ph, now: performance.now() }), [])

  // scene-switch cover: real progress of the assets requested since the session began, shown after a short delay
  useEffect(() => {
    if (phase === 'hidden') {
      setCardShown(false)
      return
    }
    if (phase !== 'loading') return
    const p = useProgress.getState()
    base.current = { loaded: p.loaded, total: p.total }
    best.current = 0
    setPct(0)
    setCardShown(false)
    const t = setTimeout(() => setCardShown(true), SHOW_DELAY)
    const off = useProgress.subscribe((q) => {
      best.current = sessionPct(q, base.current, best.current)
      setPct(best.current)
    })
    return () => {
      clearTimeout(t)
      off()
    }
  }, [phase])

  // while the startup cover is up, plain keys must not reach the game underneath
  const covering = isStartupCovering(state)
  useEffect(() => {
    if (!covering) return
    const h = (e: KeyboardEvent) => {
      const act = keyAction(state, {
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        inLoader: e.target instanceof Node && !!rootRef.current?.contains(e.target),
      })
      if (act === 'pass') return
      if (act === 'swallow') e.preventDefault()
      e.stopPropagation()
    }
    const types = ['keydown', 'keypress', 'keyup'] as const
    for (const t of types) window.addEventListener(t, h, true)
    return () => {
      for (const t of types) window.removeEventListener(t, h, true)
    }
  }, [covering, state])

  if (phase === 'hidden') return null
  const showIntro = !introPlayed
  const showCard = introPlayed && (cardShown || phase === 'error')
  if (!showIntro && !showCard) return null
  const error = phase === 'error'
  return (
    <div ref={rootRef} className="cq-overlay" data-hide={phase === 'fade'}>
      {showIntro ? <IntroScene reduced={reduced} onPhase={onScript} /> : <SwitchCard pct={pct} />}
      {error && (
        <div className="cq-error-scrim">
          <div className="cq-error">
            <p className="cq-error-title">{STRINGS.errorTitle}</p>
            <p className="cq-error-detail">{state.fail === 'stalled' ? STRINGS.errorStalled : STRINGS.errorFailed}</p>
            <button type="button" className="cq-retry" autoFocus onClick={() => location.reload()}>
              {STRINGS.retry}
            </button>
          </div>
        </div>
      )}
      <p className="cq-vh" role={error ? 'alert' : 'status'} aria-live="polite">
        {statusText(state)}
      </p>
    </div>
  )
}

/** Rendered next to the scene: marks loading as started once a scene mounted, even if nothing ever suspended. */
export function SceneMounted() {
  useEffect(() => {
    if (!useLoading.getState().started) useLoading.setState({ started: true })
  }, [])
  return null
}
