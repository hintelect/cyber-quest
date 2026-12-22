import { useEffect, useRef } from 'react'
import { runtime } from '../../game/runtime'
import { useProgress } from '../../state/progress'
import { useUI } from '../../state/ui'
import { useCompact } from '../media'
import { MINIMAP_DRAWERS } from './drawers'
import { useScreenSaver } from '../../state/screenSaver'
import type { MapCtx, MinimapView } from './kit'

const SIZE = 120
const DEFAULT_VIEW: MinimapView = { cx: 0, cz: 0, r: 25 }

export default function Minimap() {
  const compact = useCompact()
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const px = SIZE * dpr
    canvas.width = px
    canvas.height = px
    const ctx = canvas.getContext('2d')
    const off = document.createElement('canvas')
    off.width = px
    off.height = px
    const og = off.getContext('2d')
    if (!ctx || !og) return

    let lastScene: string | null = null
    let lastKey = ''
    let lastX = NaN
    let lastZ = NaN
    let lastH = NaN
    let lastDpr = dpr

    const tick = () => {
      if (document.hidden) return
      const ui = useUI.getState()
      if (ui.activeMission !== null) return
      if (useScreenSaver.getState().phase === 'on') return
      const progress = useProgress.getState()
      const drawer = MINIMAP_DRAWERS[ui.scene]
      const view = drawer?.view ?? DEFAULT_VIEW
      const key = drawer ? drawer.staticKey(progress, ui) : ''
      const staticChanged = ui.scene !== lastScene || key !== lastKey
      const p = runtime.player
      if (!staticChanged && p.x === lastX && p.z === lastZ && p.heading === lastH && dpr === lastDpr) return

      if (staticChanged) {
        const k = (SIZE / 2 - 3) / view.r
        const mc: MapCtx = {
          g: og,
          k,
          mx: (x) => SIZE / 2 + (x - view.cx) * k,
          my: (z) => SIZE / 2 + (z - view.cz) * k,
          progress,
          ui,
        }
        og.setTransform(dpr, 0, 0, dpr, 0, 0)
        og.clearRect(0, 0, SIZE, SIZE)
        og.save()
        og.beginPath()
        og.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 1, 0, Math.PI * 2)
        og.clip()
        const grad = og.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2)
        grad.addColorStop(0, '#5fae48')
        grad.addColorStop(1, '#3e8a3a')
        og.fillStyle = grad
        og.fillRect(0, 0, SIZE, SIZE)
        drawer?.draw(mc)
        og.restore()
        lastScene = ui.scene
        lastKey = key
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, px, px)
      ctx.drawImage(off, 0, 0)
      const k = (SIZE / 2 - 3) / view.r
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.save()
      ctx.beginPath()
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 1, 0, Math.PI * 2)
      ctx.clip()
      ctx.translate(SIZE / 2 + (p.x - view.cx) * k, SIZE / 2 + (p.z - view.cz) * k)
      ctx.rotate(Math.atan2(Math.sin(p.heading), -Math.cos(p.heading)))
      ctx.beginPath()
      ctx.moveTo(0, -7)
      ctx.lineTo(5, 5)
      ctx.lineTo(0, 2)
      ctx.lineTo(-5, 5)
      ctx.closePath()
      ctx.fillStyle = '#3db4ff'
      ctx.fill()
      ctx.lineWidth = 1.6
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()
      ctx.restore()
      lastX = p.x
      lastZ = p.z
      lastH = p.heading
      lastDpr = dpr
    }

    tick()
    const id = setInterval(tick, 80)
    return () => clearInterval(id)
  }, [])

  const size = compact ? '6em' : '8.4em'
  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: '9999px',
        border: '.22em solid #3ea6ff',
        boxShadow: '0 0 1em rgba(62,166,255,.7), 0 .3em .7em rgba(0,0,0,.35)',
        background: '#10203f',
      }}
    >
      <canvas ref={ref} style={{ width: '100%', height: '100%', borderRadius: '50%', display: 'block' }} />
      <span
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          transform: 'translate(-50%, -35%)',
          borderRadius: '9999px',
          padding: '0 .5em',
          fontSize: '.8em',
          fontWeight: 900,
          lineHeight: 1.3,
          background: '#16305f',
          border: '.12em solid #7cc4ff',
          color: '#fff',
        }}
      >
        N
      </span>
    </div>
  )
}
