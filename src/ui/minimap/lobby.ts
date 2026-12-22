import { PLAZA_RADIUS, PORTAL_ANGLES, PORTAL_RADIUS, TERRACE_RADIUS, arcPoint } from '../../data/layout'
import { STAGES, isStageUnlocked } from '../../data/stages'
import { fillDisc, type MinimapDrawer } from './kit'
import { useDemo } from '../../state/demo'

export const lobbyDrawer: MinimapDrawer = {
  view: { cx: 0, cz: 0, r: 21 },
  staticKey: (p) => p.stagesCompleted.join(',') + (useDemo.getState().demoUnlock ? 'd' : ''),
  draw(c) {
    const { g, k } = c
    // terrace band
    g.beginPath()
    g.arc(c.mx(0), c.my(0), ((TERRACE_RADIUS + PLAZA_RADIUS) / 2) * k, -Math.PI / 2 - 1.5, -Math.PI / 2 + 1.5)
    g.lineWidth = (TERRACE_RADIUS - PLAZA_RADIUS) * k
    g.strokeStyle = '#a79a86'
    g.lineCap = 'butt'
    g.stroke()
    fillDisc(c, 0, 0, PLAZA_RADIUS, '#d9c3a1', '#b79c78', 1.5)
    fillDisc(c, 0, 0, 4.4, '#7f8fa8')
    fillDisc(c, 0, 0, 2.2, '#c8d6ea')
    const prev = g.globalAlpha
    STAGES.forEach((s, i) => {
      const { x, z } = arcPoint(PORTAL_ANGLES[i], PORTAL_RADIUS)
      g.globalAlpha = prev * (isStageUnlocked(s.id, c.progress.stagesCompleted) ? 1 : 0.55)
      g.beginPath()
      g.arc(c.mx(x), c.my(z), 4, 0, Math.PI * 2)
      g.fillStyle = s.color
      g.fill()
      g.lineWidth = 1.5
      g.strokeStyle = '#10203f'
      g.stroke()
    })
    g.globalAlpha = prev
  },
}
