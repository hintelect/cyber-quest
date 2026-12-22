import type { SceneId } from '../../state/ui'
import { academyDrawer } from './academy'
import { browsingDrawer } from './browsing'
import { finalDrawer } from './final'
import type { MinimapDrawer } from './kit'
import { lobbyDrawer } from './lobby'
import { messagesDrawer } from './messages'
import { privacyDrawer } from './privacy'
import { scamsDrawer } from './scams'

/** Stage plans add one import and one entry per scene. */
export const MINIMAP_DRAWERS: Partial<Record<SceneId, MinimapDrawer>> = {
  lobby: lobbyDrawer,
  academy: academyDrawer,
  messages: messagesDrawer,
  privacy: privacyDrawer,
  scams: scamsDrawer,
  browsing: browsingDrawer,
  final: finalDrawer,
}
