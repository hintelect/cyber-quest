export function shortestAngle(from: number, to: number) {
  let d = (to - from) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

/** Frame-rate independent smoothing factor: lerp by damp(k, dt). */
export function damp(k: number, dt: number) {
  return 1 - Math.exp(-k * dt)
}
