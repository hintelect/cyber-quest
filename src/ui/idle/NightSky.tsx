import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { makeStars, twinkle } from '../../state/idleDrift.mjs'

const SPARK = 'M12 0C12.8 7 17 11.2 24 12C17 12.8 12.8 17 12 24C11.2 17 7 12.8 0 12C7 11.2 11.2 7 12 0Z'
const REDUCED_OPACITY = 0.8

/** Night backdrop, glow and four star groups; `paintRef` sets each group's twinkle opacity. */
export default function NightSky({ reduced, paintRef }: { reduced: boolean; paintRef: MutableRefObject<((t: number) => void) | null> }) {
  const stars = useMemo(() => makeStars(), [])
  const groups = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    if (reduced) {
      paintRef.current = null
      for (const g of groups.current) if (g) g.style.opacity = String(REDUCED_OPACITY)
      return
    }
    paintRef.current = (t) => {
      for (let i = 0; i < 4; i++) {
        const g = groups.current[i]
        if (g) g.style.opacity = String(twinkle(i, t))
      }
    }
    return () => {
      paintRef.current = null
    }
  }, [reduced, paintRef])

  return (
    <div className="ss-sky">
      <div className="ss-sky-glow" />
      {[0, 1, 2, 3].map((g) => (
        <div key={g} className="ss-sky-group" style={{ opacity: REDUCED_OPACITY }} ref={(el) => { groups.current[g] = el }}>
          {stars
            .filter((s) => s.group === g)
            .map((s, i) =>
              s.sparkle ? (
                <svg
                  key={i}
                  className="ss-spark"
                  viewBox="0 0 24 24"
                  width={s.size}
                  height={s.size}
                  style={{ left: `${s.x}%`, top: `${s.y}%`, opacity: s.o, marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
                >
                  <path d={SPARK} />
                </svg>
              ) : (
                <i key={i} className="ss-dot" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, opacity: s.o }} />
              ),
            )}
        </div>
      ))}
    </div>
  )
}
