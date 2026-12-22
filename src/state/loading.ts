import { useEffect } from 'react'
import { create } from 'zustand'

/**
 * Loading-overlay state. `pending` counts mounted <LoadingFlag/> Suspense fallbacks (a lazy scene chunk, textures,
 * HDRI or GLB models are still loading); `started` becomes true once the first fallback appeared, so the overlay
 * covers the page from the first React render until the very first scene is ready.
 */
interface LoadingState {
  pending: number
  started: boolean
  /** set once the Canvas subtree threw (rejected chunk/texture/model, renderer init failure) */
  failed: null | 'failed'
  /** the loader overlay (intro, scene-switch card, error card) is on screen; true from the first render */
  overlay: boolean
}

export const useLoading = create<LoadingState>()(() => ({ pending: 0, started: false, failed: null, overlay: true }))

export const loadingFailed = () => useLoading.setState({ failed: 'failed' })

export const loadingStart = () => useLoading.setState((s) => ({ pending: s.pending + 1, started: true }))
export const loadingEnd = () => useLoading.setState((s) => ({ pending: Math.max(0, s.pending - 1) }))

/** Rendered as a Suspense fallback: counts as pending while mounted. */
export function LoadingFlag() {
  useEffect(() => {
    loadingStart()
    return loadingEnd
  }, [])
  return null
}
