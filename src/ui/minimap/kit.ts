import type { Progress } from '../../state/progress'
import type { useUI } from '../../state/ui'

export type UIStateSnapshot = ReturnType<typeof useUI.getState>

export interface MinimapView {
  cx: number
  cz: number
  r: number
}

export interface MapCtx {
  g: CanvasRenderingContext2D
  /** canvas px per metre */
  k: number
  mx(x: number): number
  my(z: number): number
  progress: Progress
  ui: UIStateSnapshot
}

export interface MinimapDrawer {
  view: MinimapView
  /** Changes whenever the drawing would change. */
  staticKey(p: Progress, ui: UIStateSnapshot): string
  /** Paints everything except the base fill and the player arrow. */
  draw(c: MapCtx): void
}

export function stationDot(c: MapCtx, x: number, z: number, color: string, done: boolean, doneColor = '#ffc83d') {
  const { g } = c
  g.beginPath()
  g.arc(c.mx(x), c.my(z), 4.2, 0, Math.PI * 2)
  g.fillStyle = done ? doneColor : color
  g.fill()
  g.lineWidth = 1.5
  g.strokeStyle = '#10203f'
  g.stroke()
}

/** Rect centred on a world point, sized in canvas px. */
export function markRect(c: MapCtx, x: number, z: number, wPx: number, hPx: number, color: string, alpha = 1) {
  const { g } = c
  const prev = g.globalAlpha
  g.globalAlpha = prev * alpha
  g.fillStyle = color
  g.fillRect(c.mx(x) - wPx / 2, c.my(z) - hPx / 2, wPx, hPx)
  g.globalAlpha = prev
}

export function lobbyGate(c: MapCtx, x: number, z: number) {
  markRect(c, x, z, 12, 4, '#35d0c0')
}

/** World-metre rect from (x0,z0) to (x1,z1). */
export function fillRect(c: MapCtx, x0: number, z0: number, x1: number, z1: number, fill: string, stroke?: string, lw = 1) {
  const { g } = c
  const px = c.mx(x0)
  const py = c.my(z0)
  const w = (x1 - x0) * c.k
  const h = (z1 - z0) * c.k
  g.fillStyle = fill
  g.fillRect(px, py, w, h)
  if (stroke) {
    g.lineWidth = lw
    g.strokeStyle = stroke
    g.strokeRect(px, py, w, h)
  }
}

export function fillDisc(c: MapCtx, x: number, z: number, rM: number, fill: string, stroke?: string, lw = 1) {
  const { g } = c
  g.beginPath()
  g.arc(c.mx(x), c.my(z), rM * c.k, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
  if (stroke) {
    g.lineWidth = lw
    g.strokeStyle = stroke
    g.stroke()
  }
}

export function polyline(c: MapCtx, pts: ReadonlyArray<readonly [number, number]>, color: string, widthPx: number) {
  if (pts.length < 2) return
  const { g } = c
  g.beginPath()
  pts.forEach(([x, z], i) => (i === 0 ? g.moveTo(c.mx(x), c.my(z)) : g.lineTo(c.mx(x), c.my(z))))
  g.strokeStyle = color
  g.lineWidth = widthPx
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.stroke()
}
