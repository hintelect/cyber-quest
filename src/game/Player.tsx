import { forwardRef, useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import type { CameraRig } from './cameraRig'
import type { World } from '../data/layout'
import Character, { useCharacterRig } from './Character'
import { useProfile } from '../state/profile'
import { runtime } from './runtime'
import { isInputBlocked } from '../state/ui'
import { useInput } from '../state/input'
import { play } from '../audio/sfx'
import { damp, shortestAngle } from './math'

const SPEED = 4.6
const PLAYER_RADIUS = 0.35
const KEY_MAP: Record<string, 'f' | 'b' | 'l' | 'r'> = {
  KeyW: 'f',
  ArrowUp: 'f',
  KeyS: 'b',
  ArrowDown: 'b',
  KeyA: 'l',
  ArrowLeft: 'l',
  KeyD: 'r',
  ArrowRight: 'r',
}

/** The kid (~1.4 m). Local +Z is "forward". */
const Player = forwardRef<THREE.Group, { rig: CameraRig; world: World }>(function Player({ rig, world }, ref) {
  const keys = useRef({ f: false, b: false, l: false, r: false })
  const gender = useProfile((s) => s.gender)
  const colors = useProfile((s) => s.colors)
  const charRig = useCharacterRig()
  const { body, legL, legR, armL, armR, walkT, walkAmt } = charRig
  const heading = useRef(world.spawn.heading)
  const stepClock = useRef(0)

  useLayoutEffect(() => {
    runtime.player.x = world.spawn.x
    runtime.player.z = world.spawn.z
    runtime.player.heading = world.spawn.heading
    heading.current = world.spawn.heading
    const root = (ref as React.RefObject<THREE.Group | null>).current
    if (root) {
      root.position.set(world.spawn.x, 0.1, world.spawn.z)
      root.rotation.y = world.spawn.heading
    }
  }, [world, ref])

  useEffect(() => {
    const flags = keys.current
    const set = (e: KeyboardEvent, v: boolean) => {
      const k = KEY_MAP[e.code]
      if (!k) return
      if (v && isInputBlocked()) return
      flags[k] = v
      e.preventDefault()
    }
    const down = (e: KeyboardEvent) => set(e, true)
    const up = (e: KeyboardEvent) => set(e, false)
    const blur = () => {
      flags.f = flags.b = flags.l = flags.r = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  useFrame((_, rawDt) => {
    const root = (ref as React.RefObject<THREE.Group | null>).current
    if (!root) return
    const dt = Math.min(rawDt, 0.05)
    const blocked = isInputBlocked()
    const k = keys.current
    let fwd = blocked ? 0 : (k.f ? 1 : 0) - (k.b ? 1 : 0)
    let side = blocked ? 0 : (k.r ? 1 : 0) - (k.l ? 1 : 0)
    if (!blocked) {
      const joy = useInput.getState().joy
      fwd += joy.y
      side += joy.x
    }
    const mag = Math.min(1, Math.hypot(fwd, side))

    const sy = Math.sin(rig.yaw)
    const cy = Math.cos(rig.yaw)
    let dx = -sy * fwd + cy * side
    let dz = -cy * fwd - sy * side
    const len = Math.hypot(dx, dz)
    const moving = len > 0.001

    if (moving) {
      dx /= len
      dz /= len
      const p = root.position
      p.x += dx * SPEED * mag * dt
      p.z += dz * SPEED * mag * dt
      world.clamp(p, PLAYER_RADIUS * 0.5)
      const obs = world.obstacles
      for (let i = 0; i < obs.length; i++) {
        const o = obs[i]
        const ox = p.x - o.x
        const oz = p.z - o.z
        const od = Math.hypot(ox, oz)
        const min = o.r + PLAYER_RADIUS
        if (od < min && od > 0.0001) {
          p.x = o.x + (ox / od) * min
          p.z = o.z + (oz / od) * min
        }
      }
      const target = Math.atan2(dx, dz)
      heading.current += shortestAngle(heading.current, target) * damp(12, dt)
    }
    root.rotation.y = heading.current
    root.position.y += (world.groundHeight(root.position.x, root.position.z) - root.position.y) * damp(16, dt)
    runtime.player.x = root.position.x
    runtime.player.z = root.position.z
    runtime.player.heading = heading.current

    walkAmt.current += ((moving ? 1 : 0) - walkAmt.current) * damp(10, dt)
    if (moving) {
      walkT.current += dt * 11
      stepClock.current += dt
      if (stepClock.current >= 0.4) {
        stepClock.current = 0
        play('step')
      }
    } else stepClock.current = 0.25
    const swing = Math.sin(walkT.current) * 0.7 * walkAmt.current
    if (legL.current) legL.current.rotation.x = swing
    if (legR.current) legR.current.rotation.x = -swing
    if (armL.current) armL.current.rotation.x = -swing * 0.9
    if (armR.current) armR.current.rotation.x = swing * 0.9
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(walkT.current)) * 0.06 * walkAmt.current
      body.current.rotation.z = Math.sin(walkT.current) * 0.05 * walkAmt.current
    }
  })

  return (
    <group ref={ref} position={[world.spawn.x, 0.1, world.spawn.z]}>
      <Character gender={gender ?? 'boy'} rig={charRig} colors={colors} />
    </group>
  )
})

export default Player
