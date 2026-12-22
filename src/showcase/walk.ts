/**
 * Showcase walking: steers the hero through the virtual joystick only (the same path TouchControls uses), so the real
 * walk animation, collisions and step sounds play. Never writes the player position.
 */
import { runtime } from '../game/runtime'
import { hasInteractable, triggerInteract } from '../game/interaction'
import { isInputBlocked, useUI } from '../state/ui'
import { resetJoystick, useInput } from '../state/input'
import { nextFrame, waitFor, type DomCtx } from './dom'
import { worldToStickInto } from './steer'

export interface WalkCtx extends DomCtx {
  warn(msg: string): void
}

const REACHED = 0.5
const EASE_DIST = 1.2
const EASE_MAG = 0.45

/**
 * Walk the waypoints, then steer toward `aim` until `useUI.nearby` is one of `targetIds`. Resolves with that id, or
 * with '' after the timeout (a warning is recorded; the caller runs its fallback).
 */
export async function approach(
  ctx: WalkCtx,
  opts: { waypoints: [number, number][]; targetIds: string[]; aim: [number, number]; timeoutMs?: number },
): Promise<string> {
  const timeout = opts.timeoutMs ?? 25000
  const joy = useInput.getState().joy
  let i = 0
  let elapsed = 0
  try {
    for (;;) {
      // pause gate (pause() zeroes the stick); the paused time does not count toward the timeout
      await ctx.sleep(0)
      const t = performance.now()

      const near = useUI.getState().nearby
      if (i >= opts.waypoints.length && near && opts.targetIds.includes(near.id)) return near.id
      if (elapsed > timeout) {
        ctx.warn(`approach-timeout:${opts.targetIds[0]}`)
        return ''
      }

      const p = runtime.player
      while (i < opts.waypoints.length && Math.hypot(opts.waypoints[i][0] - p.x, opts.waypoints[i][1] - p.z) < REACHED) i++
      const [tx, tz] = i < opts.waypoints.length ? opts.waypoints[i] : opts.aim
      const dx = tx - p.x
      const dz = tz - p.z
      const dist = Math.hypot(dx, dz)
      // full speed, easing down near the final point
      const mag = i >= opts.waypoints.length && dist < EASE_DIST ? EASE_MAG + (1 - EASE_MAG) * (dist / EASE_DIST) : 1
      if (dist > 0.05) worldToStickInto(joy, dx, dz, runtime.cameraYaw, mag)
      else {
        joy.x = 0
        joy.y = 0
      }

      await nextFrame(ctx.signal)
      elapsed += Math.min(100, performance.now() - t)
    }
  } finally {
    resetJoystick()
  }
}

/** Interact with `id` once it is registered, in range and input is free. Returns false when that does not happen. */
export async function interact(ctx: WalkCtx, id: string): Promise<boolean> {
  try {
    await waitFor(() => hasInteractable(id) && !isInputBlocked() && useUI.getState().nearby?.id === id, {
      signal: ctx.signal,
      timeoutMs: 3000,
      label: `interact ${id}`,
    })
  } catch (e) {
    if (ctx.signal.aborted) throw e
    ctx.warn(`interact-failed:${id}`)
    return false
  }
  triggerInteract()
  return true
}
