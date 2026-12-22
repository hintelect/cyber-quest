/**
 * Showcase boot. Must be the FIRST import of main.tsx and must import no app module (only ./params, ./memoryStorage
 * and ./rng): the stores read localStorage when their modules are evaluated, and ESM imports are hoisted, so the
 * storage swap has to happen here, before any store module loads.
 * In normal mode this only parses the URL.
 */
import { parseShowcaseParams, SHOWCASE_OFF, type ShowcaseParams } from './params'
import { isolateStorage } from './memoryStorage'
import { mulberry32 } from './rng'

const PARSED: ShowcaseParams = typeof window === 'undefined' ? { ...SHOWCASE_OFF } : parseShowcaseParams(window.location.search)

function boot(): boolean {
  if (!PARSED.enabled) return false
  if (!isolateStorage(window)) {
    console.warn('[showcase] storage isolation failed — showcase disabled, real save data left untouched')
    return false
  }
  // deterministic shuffles, so every take of the video is the same
  Math.random = mulberry32(PARSED.seed)
  document.documentElement.dataset.showcaseStatus = 'booting'
  return true
}

export const SHOWCASE: boolean = boot()

/** The parsed URL parameters; `enabled` is the boot result (false when storage isolation failed). */
export const SHOWCASE_PARAMS: ShowcaseParams = Object.freeze({ ...PARSED, enabled: SHOWCASE })
