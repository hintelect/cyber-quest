import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, MutableRefObject } from 'react'
import { STAGES, STAGE_SHORT_NAMES } from '../../data/stages'
import { useProgress } from '../../state/progress'
import { STRINGS } from '../../state/startup.mjs'
import { bounceBounds, bounceStep, clampBounce, initialBounce, reducedCardStep, spotOffset } from '../../state/idleDrift.mjs'
import type { Bounce } from '../../state/idleDrift.mjs'

export interface CardApi {
  /** one bounce step (full-motion mode) */
  paint(dt: number): void
  /** the reduced-motion schedule, called once per visible second since the saver appeared */
  reducedStep(s: number): void
}

const STAR = 'M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5-4.9-4.5 6.6-.8z'

/**
 * The live progress card: banner, six medals, XP and level, and the credit line, as one block that bounces
 * (or, in reduced motion, cross-fades to a new spot). Writes only `transform` and `opacity`.
 */
export default function ProgressCard({
  reduced,
  sizeRef,
  apiRef,
}: {
  reduced: boolean
  sizeRef: MutableRefObject<{ W: number; H: number }>
  apiRef: MutableRefObject<CardApi | null>
}) {
  const done = useProgress((s) => s.stagesCompleted)
  const xp = useProgress((s) => s.xp)
  const level = useProgress((s) => s.level)
  const el = useRef<HTMLDivElement>(null)
  const bounce = useRef<Bounce>({ ox: 0, oy: 0, vx: 1, vy: 1 })
  const spot = useRef(0)

  const bounds = () => {
    const { W, H } = sizeRef.current
    const e = el.current
    return bounceBounds(W, H, e?.offsetWidth ?? 0, e?.offsetHeight ?? 0)
  }
  const apply = (ox: number, oy: number) => {
    if (el.current) el.current.style.transform = `translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px)`
  }

  useLayoutEffect(() => {
    const e = el.current
    if (!e) return
    e.style.opacity = '1'
    spot.current = 0
    const b = bounds()
    if (reduced) {
      const o = spotOffset(0, sizeRef.current.W, sizeRef.current.H, b)
      apply(o.ox, o.oy)
    } else {
      bounce.current = initialBounce(Math.random, b)
      apply(bounce.current.ox, bounce.current.oy)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  useEffect(() => {
    apiRef.current = {
      paint(dt) {
        const { W, H } = sizeRef.current
        bounce.current = bounceStep(bounce.current, dt, W, H, bounds())
        apply(bounce.current.ox, bounce.current.oy)
      },
      reducedStep(s) {
        const r = reducedCardStep(s, spot.current)
        const e = el.current
        if (!e) return
        if (r.spot !== spot.current) {
          spot.current = r.spot
          const o = spotOffset(r.spot, sizeRef.current.W, sizeRef.current.H, bounds())
          apply(o.ox, o.oy)
        }
        e.style.opacity = r.hidden ? '0' : '1'
      },
    }
    const e = el.current
    const ro = e && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          // the screen or the card changed size: keep the card inside the margin
          if (reduced) {
            const o = spotOffset(spot.current, sizeRef.current.W, sizeRef.current.H, bounds())
            apply(o.ox, o.oy)
          } else {
            bounce.current = clampBounce(bounce.current, bounds())
            apply(bounce.current.ox, bounce.current.oy)
          }
        })
      : null
    if (e && ro) ro.observe(e)
    if (e && ro && e.parentElement) ro.observe(e.parentElement)
    return () => {
      apiRef.current = null
      ro?.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, apiRef, sizeRef])

  return (
    <div className="ss-credit" ref={el}>
      <div className="ss-banner">
        <p className="ss-banner-text">Cyber Quest</p>
      </div>
      <div className="ss-card">
        <ol className="ss-medals">
          {STAGES.map((st, i) => {
            const isDone = done.includes(st.id)
            return (
              <li key={st.id} className="ss-stage" data-done={isDone}>
                <span className="ss-medal" style={isDone ? ({ '--ss-stage': st.color } as CSSProperties) : undefined}>
                  {st.id}
                </span>
                <span className="ss-stage-name">{STAGE_SHORT_NAMES[i]}</span>
              </li>
            )
          })}
        </ol>
        <p className="ss-xp">
          <span className="ss-xp-pts">
            <svg className="ss-star" viewBox="0 0 24 24" aria-hidden="true">
              <path d={STAR} />
            </svg>
            <span>{`${xp} XP`}</span>
          </span>
          <span className="ss-level">{`Ниво ${level}`}</span>
        </p>
      </div>
      <p className="ss-made">{STRINGS.credit}</p>
    </div>
  )
}
