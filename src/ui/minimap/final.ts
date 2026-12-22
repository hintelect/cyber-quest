import {
  ARENA,
  CARPET,
  COURT_F,
  FINAL_STATIONS,
  GATE17,
  LAWNS,
  LOBBY_GATE_F,
  MAZE,
  VICTORY_PORTAL,
} from '../../data/finalLayout'
import { isStageCleared } from '../../data/stages'
import { fillDisc, fillRect, markRect, stationDot, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

export const finalDrawer: MinimapDrawer = {
  view: { cx: 0, cz: 0, r: 25 },
  staticKey: (p) => [17, 18, 19].map((id) => (p.missions[id] ? 1 : 0)).join('') + (isStageCleared(6, p.stagesCompleted) ? 'c' : 'o') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    const { g } = c
    const w = COURT_F.x
    fillRect(c, -w - 1.6, COURT_F.zN - 1.6, w + 1.6, COURT_F.zS + 1.6, '#8a7556')
    fillRect(c, -w, COURT_F.zN, w, COURT_F.zS, '#e4cfa4')
    for (const sx of [-1, 1]) {
      fillDisc(c, sx * 22.2, -18.2, 3.3, '#c4553a')
      fillDisc(c, sx * 22.2, 18.4, 3.3, '#c4553a')
    }
    for (const l of LAWNS) fillRect(c, l.x0, l.z0, l.x1, l.z1, '#6fae52')
    fillRect(c, CARPET.x - 1.4, CARPET.z0, CARPET.x + 1.4, CARPET.z1, '#b02a38')
    fillRect(c, MAZE.x0, MAZE.z0, MAZE.x0 + MAZE.cols * MAZE.cell, MAZE.z0 + MAZE.rows * MAZE.cell, '#2f8f3a', '#1f6a2a', 1)
    fillDisc(c, ARENA.x, ARENA.z, ARENA.r, '#9fb0d8', '#ffc83d', 2)
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const rad = (i % 2 === 0 ? 4.0 : 1.8) * c.k
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const px = c.mx(ARENA.x) + Math.cos(a) * rad
      const py = c.my(ARENA.z) + Math.sin(a) * rad
      if (i === 0) g.moveTo(px, py)
      else g.lineTo(px, py)
    }
    g.closePath()
    g.fillStyle = '#ffc83d'
    g.fill()
    markRect(c, GATE17.x, -2.4, 4, 12, '#7a5a34')
    for (const s of FINAL_STATIONS) stationDot(c, s.x, s.z, '#ffc83d', !!c.progress.missions[s.id], '#3ddc4a')
    markRect(c, LOBBY_GATE_F.x, LOBBY_GATE_F.z - 0.6, 12, 4, '#35d0c0')
    if (isStageCleared(6, c.progress.stagesCompleted)) markRect(c, VICTORY_PORTAL.x, VICTORY_PORTAL.z, 4, 12, '#ffd24a')
  },
}
