import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { CameraRig } from './cameraRig'
import type { World } from '../data/layout'
import { runtime } from './runtime'
import { clamp, damp } from './math'

const DISTANCE = 5.6
const CAM_BASE_HEIGHT = 1.8 // camera height above the feet at zero pitch
const LOOK_HEIGHT = 2.5 // look-at point above the feet (above the head, so the kid sits low in frame)
const MIN_PITCH = 0.02
const MAX_PITCH = 0.9
const MOUSE_YAW = 0.0055
const MOUSE_PITCH = 0.004
const TOUCH_YAW = 0.0075 // rad per CSS px of finger drag
const TOUCH_PITCH = 0.0055

/** Third-person follow camera. Left-button / one-finger drag orbits yaw/pitch (no pointer lock). */
export default function CameraController({
  target,
  rig,
  world,
}: {
  target: React.RefObject<THREE.Group | null>
  rig: CameraRig
  world: World
}) {
  const { camera, gl } = useThree()
  const desired = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const lookTarget = useMemo(() => new THREE.Vector3(), [])
  const state = useMemo(() => ({ inited: false }), [])

  useEffect(() => {
    const el = gl.domElement
    let activeId = -1
    let lx = 0
    let ly = 0
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || activeId !== -1) return
      activeId = e.pointerId
      lx = e.clientX
      ly = e.clientY
      el.setPointerCapture(e.pointerId)
      if (e.pointerType !== 'touch') el.style.cursor = 'grabbing'
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return
      activeId = -1
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      el.style.cursor = 'grab'
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return
      if (e.pointerType === 'touch') {
        const dx = e.clientX - lx
        const dy = e.clientY - ly
        lx = e.clientX
        ly = e.clientY
        rig.yaw -= dx * TOUCH_YAW
        rig.pitch = clamp(rig.pitch + dy * TOUCH_PITCH, MIN_PITCH, MAX_PITCH)
      } else {
        rig.yaw -= e.movementX * MOUSE_YAW
        rig.pitch = clamp(rig.pitch + e.movementY * MOUSE_PITCH, MIN_PITCH, MAX_PITCH)
      }
    }
    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('pointermove', move)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('pointermove', move)
    }
  }, [gl, rig])

  useFrame((_, rawDt) => {
    const t = target.current
    if (!t) return
    const dt = Math.min(rawDt, 0.05)
    runtime.cameraYaw = rig.yaw
    const p = t.position
    const cp = Math.cos(rig.pitch)
    desired.set(
      p.x + Math.sin(rig.yaw) * cp * DISTANCE,
      p.y + CAM_BASE_HEIGHT + Math.sin(rig.pitch) * DISTANCE,
      p.z + Math.cos(rig.yaw) * cp * DISTANCE,
    )
    world.clampCamera(desired)
    lookTarget.set(p.x, p.y + LOOK_HEIGHT, p.z)

    if (!state.inited) {
      camera.position.copy(desired)
      look.copy(lookTarget)
      state.inited = true
    } else {
      camera.position.lerp(desired, damp(9, dt))
      look.lerp(lookTarget, damp(14, dt))
    }
    camera.lookAt(look)
  })

  return null
}
