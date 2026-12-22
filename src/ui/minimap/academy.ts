import { COURT, EXIT_PORTAL, LOBBY_GATE, STATIONS } from '../../data/academyLayout'
import { isStageCleared } from '../../data/stages'
import { fillRect, markRect, stationDot, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

export const academyDrawer: MinimapDrawer = {
  view: { cx: 0, cz: -0.5, r: 18 },
  staticKey: (p) => [1, 2, 3, 10].map((id) => (p.missions[id] ? 1 : 0)).join('') + (isStageCleared(1, p.stagesCompleted) ? 'c' : 'o') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    const { g } = c
    fillRect(c, COURT.x0, -12.7, COURT.x1, 12, '#d9c3a1', '#a58a66', 2)
    // academy building behind the court, with its door
    fillRect(c, -15.5, -23, 15.5, -13.6, '#8c97b4')
    fillRect(c, -4, -20, 4, -14, '#3f7fe8')
    for (const s of STATIONS) stationDot(c, s.x, s.z, s.color, !!c.progress.missions[s.id])
    markRect(c, EXIT_PORTAL.x, EXIT_PORTAL.z, 6, 12, '#2b8cff', isStageCleared(1, c.progress.stagesCompleted) ? 1 : 0.5)
    // explicit stroke: the proto inherited a leftover stroke state
    g.lineWidth = 1
    g.strokeStyle = '#10203f'
    markRect(c, LOBBY_GATE.x, LOBBY_GATE.z, 12, 6, '#35d0c0')
    g.strokeRect(c.mx(LOBBY_GATE.x) - 6, c.my(LOBBY_GATE.z) - 3, 12, 6)
  },
}
