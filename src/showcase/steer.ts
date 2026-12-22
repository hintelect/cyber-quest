/**
 * World direction -> virtual joystick, the exact inverse of Player.tsx's camera-relative movement
 * (dx = -sin(yaw)*fwd + cos(yaw)*side, dz = -cos(yaw)*fwd - sin(yaw)*side). joy.y = fwd, joy.x = side. Pure.
 */
export function worldToStickInto(out: { x: number; y: number }, dx: number, dz: number, yaw: number, mag = 1): void {
  const sy = Math.sin(yaw)
  const cy = Math.cos(yaw)
  const fwd = -(sy * dx + cy * dz)
  const side = cy * dx - sy * dz
  const len = Math.hypot(fwd, side)
  if (len < 1e-9) {
    out.x = 0
    out.y = 0
    return
  }
  const m = Math.min(1, Math.max(0, mag)) / len
  out.x = side * m
  out.y = fwd * m
}

export function worldToStick(dx: number, dz: number, yaw: number, mag = 1): { x: number; y: number } {
  const out = { x: 0, y: 0 }
  worldToStickInto(out, dx, dz, yaw, mag)
  return out
}
