import { memo, useContext, useLayoutEffect, useRef } from 'react'
import type { Frame } from '../../state/introTimeline.mjs'
import { IntroBusContext } from './frameBus'
import { MARKUP } from './markup'

export interface Painter {
  draw(f: Frame): void
  dispose?(): void
}
export type Setup = (root: HTMLElement) => Painter

/** Renders one static section of the scene and wires its per-frame painter (element writes only). */
function SectionImpl(p: { id: string; setup: Setup; html?: string }) {
  const bus = useContext(IntroBusContext)
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = host.current?.firstElementChild as HTMLElement | null
    if (!root || !bus) return
    const painter = p.setup(root)
    const off = bus.subscribe(painter.draw)
    return () => {
      off()
      painter.dispose?.()
    }
    // the section markup and its painter never change for a mounted scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bus])
  return <div ref={host} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: p.html ?? MARKUP[p.id] }} />
}
export const Section = memo(SectionImpl)
