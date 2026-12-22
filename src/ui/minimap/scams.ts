import { isStageCleared } from '../../data/stages'
import { BANNERS_S, BOOTHS, EXIT_PORTAL_S, FAIR, LOBBY_GATE_S, PADS, PATHS, ROUND_TENTS, SCAM_STATIONS, TENT } from '../../data/scamsLayout'
import { fillDisc, fillRect, markRect, polyline, stationDot, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

export const scamsDrawer: MinimapDrawer = {
  view: { cx: 0, cz: 0, r: 25 },
  staticKey: (p) => [11, 12, 13].map((id) => (p.missions[id] ? 1 : 0)).join('') + (isStageCleared(4, p.stagesCompleted) ? 'c' : 'o') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    fillRect(c, FAIR.x0, FAIR.z0, FAIR.x1, FAIR.z1, '#d9b27c', '#8a6a4a', 2)
    for (const p of PATHS) polyline(c, p.pts, '#efe0c4', Math.max(2, p.w * c.k * 0.8))
    for (const p of PADS) {
      fillDisc(c, p.x, p.z, p.r, '#efe0c4')
      if (p.plaza) fillDisc(c, p.x, p.z, 2.5 / c.k, '#e8344f')
    }
    for (const t of ROUND_TENTS) fillDisc(c, t.x, t.z, t.r * 0.8, '#ff8a1f', '#10203f', 1.2)
    for (const b of BOOTHS) fillDisc(c, b.x, b.z, 3.2 / c.k, '#ffb066')
    fillRect(c, TENT.x - TENT.w / 2, TENT.z - TENT.d / 2, TENT.x + TENT.w / 2, TENT.z + TENT.d / 2, '#c28bff')
    for (const [x, z] of BANNERS_S) if (Math.abs(x) <= 22) markRect(c, x, z, 3, 3, '#ff8a1f')
    for (const s of SCAM_STATIONS) stationDot(c, s.x, s.z, '#ff8a1f', !!c.progress.missions[s.id])
    markRect(c, LOBBY_GATE_S.x, LOBBY_GATE_S.z - 0.6, 12, 4, '#35d0c0')
    markRect(c, EXIT_PORTAL_S.x, EXIT_PORTAL_S.z, 4, 12, '#dfe8f5', isStageCleared(4, c.progress.stagesCompleted) ? 1 : 0.5)
  },
}
