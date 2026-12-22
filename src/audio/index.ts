import { useUI } from '../state/ui'
import { useProgress } from '../state/progress'
import { ctx, markUnlocked } from './ctx'
import { play, prewarmSfx } from './sfx'
import { applyMusicSettings, onVisibility, setMusicDuck, setMusicScene, unlockMusic } from './music'
import { useAudioSettings } from './settings'

export { play, type SfxName } from './sfx'
export { watchMissionFeedback } from './missionFeedback'
export { useAudioSettings, setAudio, AUDIO_KEY, type AudioSettings } from './settings'

let firstUnlock = true
let started = false

/** Resumes the context from a user gesture; the first call also starts music and warms the SFX. */
export function unlockAudio(): void {
  if (ctx.state === 'suspended') void ctx.resume()
  if (!firstUnlock) return
  firstUnlock = false
  markUnlocked()
  unlockMusic()
  if (ctx.state === 'running') prewarmSfx()
  else void ctx.resume().then(prewarmSfx, () => {})
}

const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const

/** Wires the audio engine to the game stores. Call once at startup (browser only). */
export function initAudio(): void {
  if (started) return
  started = true

  // iOS Safari: a single gesture may not be enough, so the listeners stay until the context is really running.
  const opts = { capture: true, passive: true } as const
  const removeAll = () => UNLOCK_EVENTS.forEach((e) => window.removeEventListener(e, unlock, opts))
  const unlock = () => {
    unlockAudio()
    if (ctx.state === 'running') removeAll()
    else void ctx.resume().then(() => ctx.state === 'running' && removeAll(), () => {})
  }
  UNLOCK_EVENTS.forEach((e) => window.addEventListener(e, unlock, opts))
  document.addEventListener('visibilitychange', () => onVisibility(document.hidden))

  setMusicScene(useUI.getState().scene)
  useAudioSettings.subscribe(applyMusicSettings)

  useUI.subscribe((s, prev) => {
    if (s.scene !== prev.scene) setMusicScene(s.scene)
    const missionOpen = s.activeMission !== null
    if (missionOpen !== (prev.activeMission !== null)) {
      setMusicDuck(missionOpen)
      play(missionOpen ? 'open' : 'close')
    }
    const modalOpen = s.modal !== null
    if (modalOpen !== (prev.modal !== null)) play(modalOpen ? 'open' : 'close')
    if (s.transitioning && !prev.transitioning) play('portal')
    if (s.robotLine !== prev.robotLine) play('tap')
    if (s.scrollsFound.length > prev.scrollsFound.length) play('collect')
    if (s.toasts !== prev.toasts && s.toasts.length > 0) {
      const newest = s.toasts[s.toasts.length - 1]
      if (!prev.toasts.some((t) => t.id === newest.id)) {
        if (/заключен|Завърши|Първо мини/.test(newest.text)) play('locked')
        else if (!/^Намери съобщение/.test(newest.text)) play('toast')
      }
    }
  })

  useProgress.subscribe((s, prev) => {
    if (s.level > prev.level) setTimeout(() => play('levelUp'), 900)
  })
}
