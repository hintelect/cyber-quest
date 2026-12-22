import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import type { Frame } from '../../state/introTimeline.mjs'

export interface IntroBus {
  subscribe(fn: (f: Frame) => void): () => void
  /** centre of the credit text line in px from the loader root's top-left; null until it is measured */
  eye: { current: { x: number; y: number } | null }
}

export const IntroBusContext = createContext<IntroBus | null>(null)

/** Subscribes to the intro frames. The callback writes to refs/elements: no React state changes per frame. */
export function useIntroFrame(cb: (f: Frame) => void): void {
  const bus = useContext(IntroBusContext)
  const ref = useRef(cb)
  ref.current = cb
  useLayoutEffect(() => {
    if (!bus) return
    return bus.subscribe((f) => ref.current(f))
  }, [bus])
}
