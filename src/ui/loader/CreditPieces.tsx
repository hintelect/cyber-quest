import { useContext } from 'react'
import { IntroBusContext } from './frameBus'
import { Section, type Setup } from './Section'

/** The 16 piece arts. Both layers draw their own pieces from F.credit.pieces; layer A is centred on the credit text. */
export function CreditPieces() {
  const bus = useContext(IntroBusContext)
  const mk =
    (centred: boolean): Setup =>
    (root) => {
      const els = new Map<string, HTMLElement>()
      root.querySelectorAll<HTMLElement>('.cp').forEach((el) => els.set(el.getAttribute('data-piece') ?? '', el))
      return {
        draw: (F) => {
          const C = F.credit
          const eye = bus?.eye.current
          const shift = centred && eye ? `translate(${(eye.x - C.hw * C.cu).toFixed(2)}px,${(eye.y - C.hh * C.cu).toFixed(2)}px) ` : ''
          for (const p of C.pieces) {
            const el = els.get(p.id)
            if (!el) continue
            el.style.transform = shift + p.tf
            el.style.opacity = String(p.o)
            el.style.zIndex = String(p.zi)
          }
        },
      }
    }
  return (
    <>
      <Section id="credit-pieces-a" setup={mk(true)} />
      <Section id="credit-pieces-b" setup={mk(false)} />
    </>
  )
}
