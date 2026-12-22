import {
  CASTLE_GATE,
  EXIT_PORTAL_M,
  FOOTPRINTS,
  FENCE_X,
  FENCE_Z0,
  FENCE_Z1,
  LOBBY_GATE_M,
  MSG_STATIONS,
  PATH_STONES,
  SCROLLS,
  SQUARE,
} from '../../data/messagesLayout'
import { isStageCleared } from '../../data/stages'
import { fillDisc, fillRect, markRect, stationDot, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

export const messagesDrawer: MinimapDrawer = {
  view: { cx: 0, cz: -1.4, r: 24 },
  staticKey: (p, ui) =>
    [4, 5, 6].map((id) => (p.missions[id] ? 1 : 0)).join('') + (isStageCleared(2, p.stagesCompleted) ? 'c' : 'o') + ui.scrollsFound.join('.') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    const { g } = c
    fillRect(c, -FENCE_X, FENCE_Z0, FENCE_X, FENCE_Z1, '#7cc15f', '#a58a66', 2)
    fillDisc(c, SQUARE.x, SQUARE.z, SQUARE.r, '#d9c3a1', '#b79c78', 1.5)
    for (const b of FOOTPRINTS) fillRect(c, b.x0, b.z0, b.x1, b.z1, '#9a86c9')
    g.fillStyle = '#b8ab94'
    for (const s of PATH_STONES) g.fillRect(c.mx(s.x) - 2, c.my(s.z) - 1.5, 4, 3)
    for (const s of MSG_STATIONS) stationDot(c, s.x, s.z, s.color, !!c.progress.missions[s.id])
    markRect(c, CASTLE_GATE.x, CASTLE_GATE.z, 12, 4, '#2b8cff')
    markRect(c, LOBBY_GATE_M.x, LOBBY_GATE_M.z, 12, 4, '#35d0c0')
    markRect(c, EXIT_PORTAL_M.x, EXIT_PORTAL_M.z, 4, 12, '#3ddc4a', isStageCleared(2, c.progress.stagesCompleted) ? 1 : 0.5)
    const found = c.ui.scrollsFound
    if (!c.progress.missions[4] && found.length < 4) {
      SCROLLS.forEach((s, i) => {
        if (found.includes(i)) return
        g.beginPath()
        g.arc(c.mx(s.x), c.my(s.z), 3, 0, Math.PI * 2)
        g.fillStyle = '#ffc83d'
        g.fill()
        g.lineWidth = 1.2
        g.strokeStyle = '#7a4b00'
        g.stroke()
      })
    }
  },
}
