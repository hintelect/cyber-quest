import { EXIT_PORTAL_P, FOUNTAIN, HEDGES, LOBBY_GATE_P, PADS, PARK, PATHS, PRIV_STATIONS, VAULT } from '../../data/privacyLayout'
import { isStageCleared } from '../../data/stages'
import { fillDisc, fillRect, markRect, polyline, stationDot, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

export const privacyDrawer: MinimapDrawer = {
  view: { cx: 0, cz: -0.4, r: 22 },
  staticKey: (p) => [7, 8, 9].map((id) => (p.missions[id] ? 1 : 0)).join('') + (isStageCleared(3, p.stagesCompleted) ? 'c' : 'o') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    fillRect(c, PARK.x0, PARK.z0, PARK.x1, PARK.z1, '#6fbf5a', '#2f7a3a', 2)
    for (const p of PATHS) polyline(c, p.pts, '#d9c3a1', Math.max(2, p.w * c.k * 0.8))
    for (const h of HEDGES) if (!h.tall) polyline(c, h.pts, '#2f8a3c', 2)
    for (const p of PADS) fillDisc(c, p.x, p.z, p.r, '#d9c3a1')
    fillDisc(c, FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r * 0.85, '#58c4f0')
    fillDisc(c, VAULT.x, VAULT.z, VAULT.r, '#9aa7b4', '#10203f', 1.5)
    c.g.beginPath()
    c.g.arc(c.mx(VAULT.x), c.my(VAULT.z + VAULT.r - 0.6), 3, 0, Math.PI * 2)
    c.g.fillStyle = '#3ddc4a'
    c.g.fill()
    for (const s of PRIV_STATIONS) stationDot(c, s.x, s.z, '#3ddc4a', !!c.progress.missions[s.id])
    markRect(c, LOBBY_GATE_P.x, LOBBY_GATE_P.z - 0.6, 12, 4, '#35d0c0')
    markRect(c, EXIT_PORTAL_P.x, EXIT_PORTAL_P.z, 4, 12, '#ff8a1f', isStageCleared(3, c.progress.stagesCompleted) ? 1 : 0.5)
  },
}
