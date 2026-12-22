import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { runtime } from './runtime'
import { damp, shortestAngle } from './math'

/**
 * Shared NPC facing (03 §5): turn toward the player within `near` metres, otherwise toward `lookAt`.
 * Local +Z is forward. Writes `ref.current.rotation.y`; allocates nothing per frame.
 */
export function useNpcFacing(
  ref: RefObject<THREE.Object3D | null>,
  pos: { x: number; z: number },
  lookAt: { x: number; z: number },
  opts?: { near?: number; rate?: number },
): void {
  const near = opts?.near ?? 9
  const rate = opts?.rate ?? 3
  const heading = useRef(Math.atan2(lookAt.x - pos.x, lookAt.z - pos.z))

  useLayoutEffect(() => {
    heading.current = Math.atan2(lookAt.x - pos.x, lookAt.z - pos.z)
    if (ref.current) ref.current.rotation.y = heading.current
  }, [ref, pos.x, pos.z, lookAt.x, lookAt.z])

  useFrame((_, rawDt) => {
    const g = ref.current
    if (!g) return
    const dt = Math.min(rawDt, 0.05)
    const dx = runtime.player.x - pos.x
    const dz = runtime.player.z - pos.z
    const target = Math.hypot(dx, dz) < near ? Math.atan2(dx, dz) : Math.atan2(lookAt.x - pos.x, lookAt.z - pos.z)
    heading.current += shortestAngle(heading.current, target) * damp(rate, dt)
    g.rotation.y = heading.current
  })
}
