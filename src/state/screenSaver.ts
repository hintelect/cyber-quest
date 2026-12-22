import { create } from 'zustand'
import type { IdlePhase } from './idle.mjs'
import { isInputBlocked } from './ui'
import { useFinale } from './finale'
import { useLoading } from './loading'
import { SHOWCASE } from '../showcase/boot'

/** Phase of the idle screen saver, published by the idle controller. */
export const useScreenSaver = create<{ phase: IdlePhase }>(() => ({ phase: 'off' }))

/**
 * The saver never starts (and leaves if it is up) while any of these is true: a modal, mission panel, scene
 * transition, the start screen, the victory celebration, the final-glitch defeat, the loader / error card, or showcase mode.
 */
export function isIdleBlocked(): boolean {
  const loading = useLoading.getState()
  return isInputBlocked() || useFinale.getState().defeatPlaying || loading.overlay || loading.failed !== null || SHOWCASE
}
