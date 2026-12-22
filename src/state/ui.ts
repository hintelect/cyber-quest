import { create } from 'zustand'
import { useProfile } from './profile'
import { useFinale } from './finale'

export type SceneId = 'lobby' | 'academy' | 'messages' | 'privacy' | 'scams' | 'browsing' | 'final'
export type MissionId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19
export type ModalId = 'settings' | 'confirmReset' | 'hero' | 'about' | null

export interface Toast {
  id: number
  text: string
}

interface UIState {
  scene: SceneId
  modal: ModalId
  toasts: Toast[]
  /** Interactable currently in range (null if none). */
  nearby: { id: string; label: string } | null
  /** Text of the robot's speech bubble. */
  robotSpeech: string
  robotLine: number
  /** Fade-to-white overlay: 0 transparent, 1 opaque. */
  fade: number
  transitioning: boolean
  /** Mission panel currently open over the game (null = none). */
  activeMission: MissionId | null
  /** Stage 2 / mission 4: indices (0..3) of message scrolls found in the town this session. */
  scrollsFound: number[]
  /** Part of the scene's React key: bumping it remounts the scene (the player respawns). Never changes in normal play. */
  sceneNonce: number
}

export const ROBOT_LINES = [
  'Избери етап, за да започнеш приключението си!',
  'Започни с Академията на паролите. Силните пароли пазят всичко твое!',
  'Движи се с W, A, S, D и гледай с мишката. Натисни E до портал или до мен!',
]

export const useUI = create<UIState>()(() => ({
  scene: 'lobby',
  modal: null,
  toasts: [],
  nearby: null,
  robotSpeech: ROBOT_LINES[0],
  robotLine: 0,
  fade: 0,
  transitioning: false,
  activeMission: null,
  scrollsFound: [],
  sceneNonce: 0,
}))

export const openModal = (m: ModalId) => useUI.setState({ modal: m })
export const closeModal = () => useUI.setState({ modal: null })
export const isInputBlocked = () => {
  const s = useUI.getState()
  return s.modal !== null || s.transitioning || s.activeMission !== null || useProfile.getState().gender === null || useFinale.getState().celebrating
}

/** Contract between 3D stations and mission UIs. */
export const openMission = (id: MissionId) => useUI.setState({ activeMission: id })
export const closeMission = () => useUI.setState({ activeMission: null })
/** Mission 4: number of scrolls hidden in the town. */
export const SCROLL_COUNT = 4
export const collectScroll = (i: number) =>
  useUI.setState((s) => (s.scrollsFound.includes(i) ? s : { scrollsFound: [...s.scrollsFound, i] }))
export const resetScrolls = () => useUI.setState({ scrollsFound: [] })
/** Remount the active scene (respawns the hero). */
export const bumpSceneNonce = () => useUI.setState((s) => ({ sceneNonce: s.sceneNonce + 1 }))
/** Switch scene with the fade transition. */
export const goToScene = (scene: SceneId) => transitionTo(() => useUI.setState({ scene, nearby: null }))

let toastId = 0
export function showToast(text: string, ms = 2500) {
  const id = ++toastId
  useUI.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text }] }))
  setTimeout(() => useUI.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), ms)
}

/** Fade to white, run `cb` while the screen is covered, fade back. Reusable for scene switches. */
export function transitionTo(cb: () => void, ms = 450) {
  if (useUI.getState().transitioning) return
  useUI.setState({ transitioning: true, fade: 1 })
  setTimeout(() => {
    try {
      cb()
    } finally {
      setTimeout(() => useUI.setState({ fade: 0 }), 200)
      setTimeout(() => useUI.setState({ transitioning: false }), 200 + ms)
    }
  }, ms + 60)
}
