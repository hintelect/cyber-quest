import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { LAYERS, LAYER_OPACITY, pieceOffset } from '../../state/idleDrift.mjs'
import type { LayerName, PieceSize } from '../../state/idleDrift.mjs'

const NAMES: LayerName[] = ['far', 'mid', 'near']
/** piece edge in cqmin (percent of the shorter screen side) */
const SIZE_PCT: Record<PieceSize, number> = { s: 6, m: 9, l: 13, xl: 18 }

export type DriftPaint = (t: number, W: number, H: number) => void

/** Three parallax layers of game pieces; `paintRef` writes only `transform`. */
export default function DriftLayers({ reduced, paintRef }: { reduced: boolean; paintRef: MutableRefObject<DriftPaint | null> }) {
  const els = useRef<Record<string, SVGSVGElement | null>>({})

  useEffect(() => {
    const clear = () => {
      for (const el of Object.values(els.current)) if (el) el.style.transform = ''
    }
    if (reduced) {
      paintRef.current = null
      clear()
      return
    }
    paintRef.current = (t, W, H) => {
      const min = Math.min(W, H)
      for (const layer of NAMES) {
        LAYERS[layer].forEach((piece, i) => {
          const el = els.current[`${layer}${i}`]
          if (!el) return
          const o = pieceOffset(layer, i, piece, t, W, H, (SIZE_PCT[piece.size] / 100) * min)
          el.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) rotate(${o.rot.toFixed(2)}deg)`
        })
      }
    }
    return () => {
      paintRef.current = null
    }
  }, [reduced, paintRef])

  return (
    <>
      {NAMES.map((layer) => (
        <div key={layer} className={`ss-layer ss-layer-${layer}`} style={{ opacity: LAYER_OPACITY[layer] }}>
          {LAYERS[layer].map((p, i) => (
            <svg
              key={i}
              ref={(el) => { els.current[`${layer}${i}`] = el }}
              className={`ss-piece ss-${p.size}`}
              viewBox="0 0 120 120"
              style={{ left: `${p.x}%`, top: `${p.y}%`, color: p.color }}
            >
              <use href={`#ss-${p.sym}`} />
            </svg>
          ))}
        </div>
      ))}
    </>
  )
}
