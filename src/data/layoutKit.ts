// Pure helpers shared by the stage layouts (scams, browsing, final).
import * as THREE from 'three'
import type { Circle } from './layout'

/** Centripetal Catmull-Rom through `pts`, resampled every `step` metres. */
export function catmull(pts: [number, number][], step: number): [number, number][] {
  const c = new THREE.CatmullRomCurve3(
    pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'centripetal',
  )
  const n = Math.max(2, Math.ceil(c.getLength() / step))
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = c.getPoint(i / n)
    return [p.x, p.z] as [number, number]
  })
}

/** `n` circles evenly spaced on a ring of radius `r` around (cx, cz); each circle has radius `cr` (default `r`). */
export function ringC(cx: number, cz: number, r: number, n: number, cr: number = r): Circle[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, r: cr }
  })
}

/** Unit-length-scaled forward vector for a yaw: (sin rotY · d, cos rotY · d). */
export function fwd(rotY: number, d: number): { x: number; z: number } {
  return { x: Math.sin(rotY) * d, z: Math.cos(rotY) * d }
}

/** Circles of radius `r` along a segment, spaced ~1.7r; `inset` (default 0.6r) is trimmed from both ends. */
export function rowC(x0: number, z0: number, x1: number, z1: number, r: number, inset: number = r * 0.6): Circle[] {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const n = Math.max(2, Math.round(len / (r * 1.7)))
  const t0 = len > 0 ? Math.min(0.5, inset / len) : 0
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + (1 - 2 * t0) * (i / n)
    return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, r }
  })
}
