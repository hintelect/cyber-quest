import { SHOWCASE } from '../showcase/boot'
import { useDemo } from '../state/demo'
import type { SceneId } from '../state/ui'

export type StageSymbol = 'shield' | 'padlock' | 'star' | 'arrow'

export interface Stage {
  id: number
  name: string
  color: string
  symbol: StageSymbol
  /** default locked state (the live state derives from progress, see isStageUnlocked) */
  locked: boolean
  /** scene exists in the game yet */
  built: boolean
}

export const STAGES: Stage[] = [
  { id: 1, name: 'Академия на паролите', color: '#2b8cff', symbol: 'shield', locked: false, built: true },
  { id: 2, name: 'Свят на съобщенията', color: '#a855f7', symbol: 'padlock', locked: true, built: true },
  { id: 3, name: 'Свят на личните данни', color: '#3ddc4a', symbol: 'padlock', locked: true, built: true },
  { id: 4, name: 'Свят на измамите', color: '#ff8a1f', symbol: 'padlock', locked: true, built: true },
  { id: 5, name: 'Свят на безопасното сърфиране', color: '#dfe8f5', symbol: 'padlock', locked: true, built: true },
  { id: 6, name: 'Финално предизвикателство', color: '#ffc83d', symbol: 'star', locked: true, built: true },
]

export const STAGE_SHORT_NAMES = ['Пароли', 'Съобщения', 'Лични данни', 'Измами', 'Сърфиране', 'Финал'] as const

/** Everything reads as open in showcase mode or while the demo switch is on (saved progress is never changed). */
export const isOpenAll = () => SHOWCASE || useDemo.getState().demoUnlock

/** Stage 1 is always open; stage N opens when stage N-1 is completed. Everything is open in showcase or demo mode. */
export function isStageUnlocked(id: number, stagesCompleted: number[], open: boolean = isOpenAll()) {
  return open || id === 1 || stagesCompleted.includes(id - 1)
}

/** The stage's exit / next portal is open: the stage is completed (or showcase / demo mode opens everything). */
export function isStageCleared(stage: number, stagesCompleted: number[], open: boolean = isOpenAll()) {
  return open || stagesCompleted.includes(stage)
}

const STAGE_SCENES: Record<number, SceneId> = { 1: 'academy', 2: 'messages', 3: 'privacy', 4: 'scams', 5: 'browsing', 6: 'final' }

/** The scene a stage id leads to (the lobby for an unknown id). */
export function stageScene(stageId: number): SceneId {
  return STAGE_SCENES[stageId] ?? 'lobby'
}
