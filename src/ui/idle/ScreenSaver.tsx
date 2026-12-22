import { useEffect, useRef, useState } from 'react'
import './screensaver.css'
import { useScreenSaver } from '../../state/screenSaver'
import { IDLE_STRINGS } from '../../state/idle.mjs'
import { createFrameClock } from '../../state/idleDrift.mjs'
import { useMedia } from '../media'
import { useIdleController } from './useIdleController'
import SaverSymbols from './SaverSymbols'
import NightSky from './NightSky'
import DriftLayers from './DriftLayers'
import type { DriftPaint } from './DriftLayers'
import ProgressCard from './ProgressCard'
import type { CardApi } from './ProgressCard'

/** The idle screen saver: calm night sky, drifting game pieces and a bouncing progress card. */
export default function ScreenSaver() {
  useIdleController()
  const phase = useScreenSaver((s) => s.phase)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const shown = phase !== 'off'
  const [status, setStatus] = useState('')
  const everShown = useRef(false)

  const root = useRef<HTMLDivElement>(null)
  const size = useRef({ W: 1, H: 1 })
  const sky = useRef<((t: number) => void) | null>(null)
  const layers = useRef<DriftPaint | null>(null)
  const card = useRef<CardApi | null>(null)

  useEffect(() => {
    if (shown) {
      everShown.current = true
      setStatus(IDLE_STRINGS.on)
    } else if (everShown.current) {
      setStatus(IDLE_STRINGS.off)
    }
  }, [shown])

  // screen size for the painters
  useEffect(() => {
    const el = root.current
    if (!shown || !el) return
    const measure = () => {
      size.current = { W: el.clientWidth || 1, H: el.clientHeight || 1 }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [shown])

  // motion driver: one 30 fps clock, or (reduced motion) a 1 s tick with no animation frames at all
  useEffect(() => {
    if (!shown) return
    if (reduced) {
      let s = 0
      const id = setInterval(() => {
        if (document.hidden) return
        s += 1
        card.current?.reducedStep(s)
      }, 1000)
      return () => clearInterval(id)
    }
    const clock = createFrameClock({
      onFrame: (t, dt) => {
        sky.current?.(t)
        layers.current?.(t, size.current.W, size.current.H)
        card.current?.paint(dt)
      },
    })
    clock.start()
    return () => clock.stop()
  }, [shown, reduced])

  return (
    <>
      <p className="ss-vh" role="status" aria-live="polite">
        {status}
      </p>
      {shown && (
        <div className="ss" ref={root} data-phase={phase} data-reduced={reduced} aria-hidden="true">
          <SaverSymbols />
          <NightSky reduced={reduced} paintRef={sky} />
          <DriftLayers reduced={reduced} paintRef={layers} />
          <ProgressCard reduced={reduced} sizeRef={size} apiRef={card} />
        </div>
      )}
    </>
  )
}
