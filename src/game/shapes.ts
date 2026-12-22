import * as THREE from 'three'

/** Doorway/arch outline: rectangle of width w and straight height h, topped by a semicircle. */
export function archShape(w: number, h: number, inset = 0) {
  const r = w / 2
  const s = new THREE.Shape()
  s.moveTo(-r, 0 + inset)
  s.lineTo(r, 0 + inset)
  s.lineTo(r, h)
  s.absarc(0, h, r, 0, Math.PI, false)
  s.lineTo(-r, 0 + inset)
  return s
}

/** Shield, ~1 wide, ~1.3 tall, centred around origin. */
export function shieldShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0.55)
  s.lineTo(0.5, 0.55)
  s.lineTo(0.5, 0.05)
  s.bezierCurveTo(0.5, -0.35, 0.2, -0.6, 0, -0.75)
  s.bezierCurveTo(-0.2, -0.6, -0.5, -0.35, -0.5, 0.05)
  s.lineTo(-0.5, 0.55)
  return s
}

export function starShape(outer = 0.5, inner = 0.22) {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

/** Left-pointing "back" arrow, ~1.1 wide, centred around origin. */
export function arrowShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.55, 0)
  s.lineTo(-0.02, 0.5)
  s.lineTo(-0.02, 0.2)
  s.lineTo(0.55, 0.2)
  s.lineTo(0.55, -0.2)
  s.lineTo(-0.02, -0.2)
  s.lineTo(-0.02, -0.5)
  s.closePath()
  return s
}
