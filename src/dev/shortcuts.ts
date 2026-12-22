import { closeMission, goToScene, openMission, useUI } from '../state/ui'
import type { MissionId } from '../state/ui'
import { useProgress } from '../state/progress'
import { useProfile } from '../state/profile'

declare global {
  interface Window {
    __cq?: {
      goToScene: typeof goToScene
      openMission: typeof openMission
      closeMission: typeof closeMission
      useUI: typeof useUI
      useProgress: typeof useProgress
      useProfile: typeof useProfile
    }
  }
}

let installed = false

/** Dev-only: Shift+1..9 / Shift+0 open missions 1..10, Alt+1..9 open 11..19, and `window.__cq` exposes the stores. */
export function installDevShortcuts(): void {
  if (installed) return
  installed = true
  window.__cq = { goToScene, openMission, closeMission, useUI, useProgress, useProfile }
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
    const m = /^Digit([0-9])$/.exec(e.code)
    if (!m) return
    const d = Number(m[1])
    if (e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      openMission((d === 0 ? 10 : d) as MissionId)
    } else if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && d !== 0) {
      e.preventDefault()
      openMission((10 + d) as MissionId)
    }
  })
}
