import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useAnimations } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { MODELS, setShadows, tintTexture, useModel } from './models'
import { useNpcFacing } from './npc'

const NPC_SCALE = MODELS.rogueHooded.scale

/** Green cloak -> dark purple (hue ~0.76), everything else untouched (03 §5.1). */
const toPurpleCloak = (h: number, s: number, l: number): [number, number, number] =>
  h > 0.2 && h < 0.5 && s > 0.2 ? [0.76, Math.min(0.9, s * 0.9 + 0.1), l * 0.8] : [h, s, l]

/** Hooded "scammer": KayKit Rogue_Hooded (CC0), cloak tinted purple, idle loop. Local +Z is forward. */
export default function ScammerNpc({ pos, lookAt }: { pos: { x: number; z: number }; lookAt: { x: number; z: number } }) {
  const root = useRef<THREE.Group>(null)
  const rig = useRef<THREE.Group>(null)
  const { scene, animations } = useModel('rogueHooded')
  const obj = useMemo(() => cloneSkinned(scene), [scene])

  // Tinted material copies live only between layout-effect setup and cleanup (StrictMode-safe).
  useLayoutEffect(() => {
    const originals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()
    const clones = new Map<THREE.Material, THREE.Material>()
    const textures: THREE.Texture[] = []
    obj.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      originals.set(m, src)
      let c = clones.get(src)
      if (!c) {
        const cm = src.clone()
        if (src.map && src.map.image) {
          cm.map = tintTexture(src.map, toPurpleCloak)
          textures.push(cm.map)
        }
        clones.set(src, cm)
        c = cm
      }
      m.material = c
    })
    return () => {
      originals.forEach((mat, m) => {
        m.material = mat
      })
      textures.forEach((t) => t.dispose())
      clones.forEach((m) => m.dispose())
    }
  }, [obj])

  useLayoutEffect(() => setShadows(obj, true, false), [obj])

  const { actions } = useAnimations(animations, rig)
  useEffect(() => {
    const a = actions['Unarmed_Idle'] ?? actions['Idle']
    a?.reset().fadeIn(0.2).play()
    return () => {
      a?.fadeOut(0.1)
    }
  }, [actions])

  useNpcFacing(root, pos, lookAt)

  return (
    <group ref={root} position={[pos.x, 0.1, pos.z]}>
      <group ref={rig} scale={NPC_SCALE}>
        <primitive object={obj} />
      </group>
    </group>
  )
}
