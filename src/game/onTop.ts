import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import * as THREE from 'three'

/** After this many consecutive frames with nothing new to patch, the traversal stops. */
const IDLE_FRAMES = 60

/**
 * Makes everything under `ref` (floating mission signs) draw on top of world geometry like a label:
 * depthTest/depthWrite off and a high renderOrder, ordered by local z so the panel stays behind its text.
 * Pass `rearmKey` when the subtree swaps materials (it rescans whenever the key changes).
 * Troika text materials are created lazily, so it keeps scanning until 60 frames in a row find nothing new.
 */
export function useOnTop(ref: RefObject<THREE.Object3D | null>, rearmKey?: unknown) {
  const patched = useRef(new WeakSet<THREE.Material>())
  const seenMeshes = useRef(new WeakSet<THREE.Object3D>())
  const idle = useRef(0)
  const lastRoot = useRef<THREE.Object3D | null>(null)
  const lastKey = useRef(rearmKey)
  useFrame(() => {
    const root = ref.current
    if (!root) return
    if (root !== lastRoot.current || rearmKey !== lastKey.current) {
      lastRoot.current = root
      lastKey.current = rearmKey
      idle.current = 0
    }
    if (idle.current >= IDLE_FRAMES) return
    let found = false
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      if (!seenMeshes.current.has(mesh)) {
        seenMeshes.current.add(mesh)
        found = true
      }
      mesh.renderOrder = 1000 + Math.round(mesh.position.z * 100)
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const m of mats) {
        if (!m || patched.current.has(m)) continue
        patched.current.add(m)
        found = true
        if (m.depthTest || m.depthWrite) {
          m.depthTest = false
          m.depthWrite = false
          m.needsUpdate = true
        }
      }
    })
    idle.current = found ? 0 : idle.current + 1
  })
}
