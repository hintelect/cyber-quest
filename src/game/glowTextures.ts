import * as THREE from 'three'
import { cached } from './props'

/** Soft radial glow (white centre -> transparent edge), for additive floor spill. */
export function radialGlow() {
  return cached('radialGlowTex', () => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  })
}

/** Vertical gradient for hologram columns: strong at the bottom, almost clear at the top (canvas top = geometry top). */
export function holoGradient() {
  return cached('holoGradTex', () => {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 128
    const ctx = c.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, 'rgba(255,255,255,0.05)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.3)')
    g.addColorStop(1, 'rgba(255,255,255,0.95)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 4, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  })
}
