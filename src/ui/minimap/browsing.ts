import {
  BROWSING_STATIONS,
  COMPASS,
  EXIT_PORTAL_B,
  HUTS,
  ISLAND,
  LOBBY_GATE_B,
  PADS_B,
  PATHS_B,
  PIER,
} from '../../data/browsingLayout'
import { isStageCleared } from '../../data/stages'
import { fillRect, markRect, polyline, stationDot, fillDisc, type MapCtx, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

function roundedRectPath(c: MapCtx, x: number, y: number, w: number, h: number, r: number) {
  const { g } = c
  const rr = Math.min(r, w / 2, h / 2)
  g.beginPath()
  if (typeof g.roundRect === 'function') {
    g.roundRect(x, y, w, h, rr)
    return
  }
  g.moveTo(x + rr, y)
  g.arcTo(x + w, y, x + w, y + h, rr)
  g.arcTo(x + w, y + h, x, y + h, rr)
  g.arcTo(x, y + h, x, y, rr)
  g.arcTo(x, y, x + w, y, rr)
  g.closePath()
}

export const browsingDrawer: MinimapDrawer = {
  view: { cx: 0, cz: -1, r: 26 },
  staticKey: (p) => [14, 15, 16].map((id) => (p.missions[id] ? 1 : 0)).join('') + (isStageCleared(5, p.stagesCompleted) ? 'c' : 'o') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    const { g } = c
    const cx = c.mx(0)
    const cy = c.my(-1)
    const rad = 26 * c.k + 4
    const sea = g.createRadialGradient(cx, cy, 0, cx, cy, rad)
    sea.addColorStop(0, '#2fb6d6')
    sea.addColorStop(1, '#1569b8')
    g.fillStyle = sea
    g.beginPath()
    g.arc(cx, cy, rad, 0, Math.PI * 2)
    g.fill()

    roundedRectPath(c, c.mx(ISLAND.cx - ISLAND.hx), c.my(ISLAND.cz - ISLAND.hz), ISLAND.hx * 2 * c.k, ISLAND.hz * 2 * c.k, ISLAND.r * c.k)
    g.fillStyle = '#f0d9a0'
    g.fill()
    g.lineWidth = 2.5
    g.strokeStyle = '#f7fbff'
    g.stroke()

    fillRect(c, PIER.x - PIER.halfW, PIER.z1, PIER.x + PIER.halfW, PIER.z1 + (PIER.z0 - PIER.z1 + 4), '#9a6a3c')
    for (const p of PATHS_B) polyline(c, p.pts, '#b98650', Math.max(2, p.w * c.k * 0.8))
    for (const p of PADS_B) fillDisc(c, p.x, p.z, p.r, '#b98650')
    fillDisc(c, COMPASS.x, COMPASS.z, 3.4 / c.k, '#dfe8f5')
    for (const h of HUTS) markRect(c, h.x, h.z, 5, 5, h.wall)
    g.lineWidth = 1
    g.strokeStyle = '#10203f'
    for (const h of HUTS) g.strokeRect(c.mx(h.x) - 2.5, c.my(h.z) - 2.5, 5, 5)
    for (const s of BROWSING_STATIONS) stationDot(c, s.x, s.z, '#2a8fd8', !!c.progress.missions[s.id])
    markRect(c, LOBBY_GATE_B.x, LOBBY_GATE_B.z - 0.6, 12, 4, '#35d0c0')
    markRect(c, EXIT_PORTAL_B.x, EXIT_PORTAL_B.z, 4, 12, '#ffc83d', isStageCleared(5, c.progress.stagesCompleted) ? 1 : 0.5)
  },
}
