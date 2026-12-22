import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { SceneId } from '../state/ui'
import { ACADEMY_MODELS, LOBBY_MODELS } from '../data/phDecor'
import { BROWSING, FINAL, MESSAGES, PRIVACY, SCAMS } from '../data/phStages'
import type { ModelKey } from '../game/models'

/**
 * Lazy scene loaders: only the current scene's code is downloaded; the next likely one is fetched in idle time
 * (see preload.ts). `models` lists the Poly Haven props a scene needs, so they can be preloaded too.
 */
export interface SceneDef {
  load: () => Promise<{ default: ComponentType }>
  models: ModelKey[]
  /** Stage whose mission panels the scene opens (their chunks are prefetched too). */
  stage?: number
}

export const SCENE_DEFS: Record<SceneId, SceneDef> = {
  lobby: { load: () => import('./LobbyScene'), models: LOBBY_MODELS },
  academy: { load: () => import('./AcademyScene'), models: ACADEMY_MODELS, stage: 1 },
  messages: { load: () => import('./MessagesScene'), models: MESSAGES.models, stage: 2 },
  privacy: { load: () => import('./PrivacyScene'), models: PRIVACY.models, stage: 3 },
  scams: { load: () => import('./ScamsScene'), models: SCAMS.models, stage: 4 },
  browsing: { load: () => import('./BrowsingScene'), models: BROWSING.models, stage: 5 },
  final: { load: () => import('./FinalScene'), models: FINAL.models, stage: 6 },
}

/** Scene of each stage (stage N opens `STAGE_SCENES[N - 1]`). */
export const STAGE_SCENES: SceneId[] = ['academy', 'messages', 'privacy', 'scams', 'browsing', 'final']

export const SCENES = Object.fromEntries(
  (Object.keys(SCENE_DEFS) as SceneId[]).map((id) => [id, lazy(SCENE_DEFS[id].load)]),
) as Record<SceneId, LazyExoticComponent<ComponentType>>
