import { useContext, useRef } from 'react'
import { WORLD, pulseAt } from '../../state/introTimeline.mjs'
import { STRINGS } from '../../state/startup.mjs'
import { IntroBusContext, useIntroFrame } from './frameBus'

const FLASH_MS = 0.24

/** "Cyber Quest" title plate. */
export function Banner() {
  return (
    <div data-section="banner">
      <div id="banner-box">
        <h1 id="banner-title">
          <span id="banner-gold">Cyber Quest</span>
        </h1>
      </div>
    </div>
  )
}

/** Without `pct` the bar follows the scripted timeline (frames); with `pct` it shows that real value. */
export function ProgressBar(p: { pct?: number }) {
  const fill = useRef<HTMLDivElement>(null)
  const flash = useRef<HTMLSpanElement>(null)
  const scripted = useContext(IntroBusContext) !== null && p.pct === undefined
  useIntroFrame((F) => {
    if (!scripted || !fill.current || !flash.current) return
    fill.current.style.transform = `translateX(calc(-100% + ${F.progress}%))`
    let pulse = 0
    if (!F.reduced) for (const portal of WORLD.portals) pulse = Math.max(pulse, pulseAt(F.t, portal.t, FLASH_MS))
    // keyframe: 0 -> 0.4 -> 0 over the pulse
    flash.current.style.opacity = pulse ? String(0.4 * (1 - Math.abs(2 * (1 - pulse) - 1))) : '0'
  })
  return (
    <div data-section="progress-bar" aria-hidden="true">
      <div className="progress-bar-track">
        <div ref={fill} className="progress-bar-fill" style={{ transform: `translateX(calc(-100% + ${p.pct ?? 0}%))` }}>
          <span className="progress-bar-gloss" />
          <span ref={flash} className="progress-bar-flash" />
        </div>
      </div>
    </div>
  )
}

export function ProgressLabel(p: { pct?: number }) {
  const num = useRef<HTMLSpanElement>(null)
  const shown = useRef(-1)
  const scripted = useContext(IntroBusContext) !== null && p.pct === undefined
  useIntroFrame((F) => {
    if (!scripted || !num.current) return
    if (F.pct !== shown.current) {
      shown.current = F.pct
      num.current.textContent = String(F.pct)
    }
    let bump = 0
    if (!F.reduced) for (const portal of WORLD.portals) bump = Math.max(bump, pulseAt(F.t, portal.t, FLASH_MS))
    num.current.style.transform = bump ? `scale(${1 + 0.1 * bump})` : ''
  })
  return (
    <p data-section="progress-label" className="cq-hud-text">
      {STRINGS.loading} <span ref={num} className="progress-label-num">{p.pct ?? 0}</span>%
    </p>
  )
}
