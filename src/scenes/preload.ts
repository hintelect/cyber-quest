import { preloadModels } from '../game/models'
import { missionLoaders } from '../ui/missions/registry'
import { missionsOfStage, useProgress } from '../state/progress'
import { isStageUnlocked } from '../data/stages'
import type { MissionId, SceneId } from '../state/ui'
import { SCENE_DEFS, STAGE_SCENES } from './registry'

const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 4000 })
  else setTimeout(fn, 800)
}

/** Next scene the player most likely visits: the lobby from a stage, otherwise the first unlocked unfinished stage. */
export function nextLikelyScene(scene: SceneId): SceneId {
  if (scene !== 'lobby') return 'lobby'
  const done = useProgress.getState().stagesCompleted
  const i = STAGE_SCENES.findIndex((_, k) => !done.includes(k + 1) && isStageUnlocked(k + 1, done))
  return STAGE_SCENES[i < 0 ? 0 : i]
}

const warmed = new Set<string>()

/** In idle time after `scene` is ready: fetch its mission panels, then the next likely scene's code and models. */
export function preloadAfter(scene: SceneId) {
  const stage = SCENE_DEFS[scene].stage
  if (stage && !warmed.has(`m${stage}`)) {
    warmed.add(`m${stage}`)
    for (const m of missionsOfStage(stage)) idle(() => void missionLoaders[m as MissionId]?.()?.catch(() => warmed.delete(`m${stage}`)))
  }
  const next = nextLikelyScene(scene)
  if (warmed.has(next)) return
  warmed.add(next)
  idle(() => {
    // a failed prefetch (offline, stale deploy) is harmless: the real navigation retries the import
    SCENE_DEFS[next].load().catch(() => warmed.delete(next))
    idle(() => preloadModels(SCENE_DEFS[next].models))
  })
}
