import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { useNpcFacing } from './npc'

const HOODIE = '#ff8a1f'
const HOODIE_DARK = '#e96a0c'
const PANTS = '#2b4fb8'
const SKIN = '#f0b48c'
const CAP = '#18c6c8'
const CAP_DARK = '#0f9fa2'

const glow = (c: string, k: number) => ({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.4, toneMapped: false })

/** Friendly "Геймър" (same proportions as the player): bright hoodie, cap, headset, waving. Local +Z is forward. */
export default function GamerNpc({ pos, lookAt }: { pos: { x: number; z: number }; lookAt: { x: number; z: number } }) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const forearmR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const t = useRef(0.7)

  useNpcFacing(root, pos, lookAt)

  // Only the values that change: the arm poses' constant parts are set in JSX.
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    t.current += dt
    const time = t.current
    const b = body.current
    if (b) {
      b.position.y = Math.abs(Math.sin(time * 2.6)) * 0.02
      b.rotation.z = Math.sin(time * 1.3) * 0.03
    }
    const h = head.current
    if (h) {
      h.rotation.y = Math.sin(time * 0.8) * 0.15
      h.rotation.z = Math.sin(time * 1.5 + 0.5) * 0.05
    }
    if (forearmR.current) forearmR.current.rotation.z = Math.sin(time * 6.5) * 0.45
    if (armL.current) armL.current.rotation.x = -0.55 + Math.sin(time * 1.6) * 0.04
  })

  return (
    <group ref={root} position={[pos.x, 0, pos.z]}>
      <group ref={body}>
        {/* legs + sneakers */}
        {[-0.1, 0.1].map((x) => (
          <group key={x} position={[x, 0.58, 0]}>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.085, 0.14, 8, 18]} />
              <meshStandardMaterial color={PANTS} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.36, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.1, 8, 16]} />
              <meshStandardMaterial color={PANTS} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.5, 0.035]} scale={[0.09, 0.07, 0.155]} castShadow>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.565, 0.035]} scale={[0.095, 0.022, 0.16]}>
              <sphereGeometry args={[1, 24, 12]} />
              <meshStandardMaterial {...glow('#ff3d6e', 0.9)} />
            </mesh>
          </group>
        ))}
        {/* hoodie torso + hem + pocket */}
        <mesh position={[0, 0.8, 0]} scale={[1.1, 1, 0.82]} castShadow>
          <capsuleGeometry args={[0.17, 0.2, 10, 24]} />
          <meshStandardMaterial color={HOODIE} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.63, 0.01]} scale={[1.12, 1, 0.86]}>
          <torusGeometry args={[0.172, 0.02, 10, 28]} />
          <meshStandardMaterial color={HOODIE_DARK} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.72, 0.15]} scale={[1, 0.6, 0.4]}>
          <boxGeometry args={[0.2, 0.09, 0.05]} />
          <meshStandardMaterial color={HOODIE_DARK} roughness={0.75} />
        </mesh>
        {/* gamepad badge on the chest */}
        <group position={[0, 0.9, 0.142]}>
          <mesh scale={[1, 0.6, 0.3]}>
            <boxGeometry args={[0.14, 0.14, 0.03]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          {[-0.03, 0.03].map((x) => (
            <mesh key={x} position={[x, 0, 0.012]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshStandardMaterial {...glow(x < 0 ? '#2f8cff' : '#ff3d6e', 0.8)} />
            </mesh>
          ))}
        </group>
        {/* hood drape */}
        <mesh position={[0, 1.0, -0.03]} rotation={[Math.PI / 2.4, 0, 0]} castShadow>
          <torusGeometry args={[0.135, 0.075, 12, 28]} />
          <meshStandardMaterial color={HOODIE_DARK} roughness={0.75} />
        </mesh>
        {/* headset band around the neck */}
        <mesh position={[0, 1.02, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.15, 0.02, 8, 24]} />
          <meshStandardMaterial {...glow('#a855f7', 0.8)} />
        </mesh>

        {/* left arm bent forward, holding a gamepad */}
        <group ref={armL} position={[-0.265, 0.95, 0]} rotation={[-0.55, 0, -0.12]}>
          <mesh position={[0, -0.1, 0]} castShadow>
            <capsuleGeometry args={[0.066, 0.12, 8, 16]} />
            <meshStandardMaterial color={HOODIE} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.27, 0]} castShadow>
            <capsuleGeometry args={[0.057, 0.1, 8, 16]} />
            <meshStandardMaterial color={HOODIE} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.39, 0.01]} castShadow>
            <sphereGeometry args={[0.056, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.55} />
          </mesh>
          <group position={[0.02, -0.42, 0.1]} rotation={[0.9, 0, 0]}>
            <mesh castShadow scale={[1, 0.55, 0.9]}>
              <boxGeometry args={[0.2, 0.1, 0.08]} />
              <meshStandardMaterial color="#2a2f55" roughness={0.45} />
            </mesh>
            {[-0.06, 0.06].map((x) => (
              <mesh key={x} position={[x, 0.03, 0.03]}>
                <sphereGeometry args={[0.016, 8, 6]} />
                <meshStandardMaterial {...glow(x < 0 ? '#4fe0ff' : '#ffd24a', 1.1)} />
              </mesh>
            ))}
          </group>
        </group>

        {/* right arm waving (shoulder pivot; the forearm swings from the elbow) */}
        <group position={[0.265, 0.95, 0]} rotation={[0.1, 0, 2.55]}>
          <mesh position={[0, -0.1, 0]} castShadow>
            <capsuleGeometry args={[0.066, 0.12, 8, 16]} />
            <meshStandardMaterial color={HOODIE} roughness={0.7} />
          </mesh>
          <group ref={forearmR} position={[0, -0.19, 0]}>
            <mesh position={[0, -0.08, 0]} castShadow>
              <capsuleGeometry args={[0.057, 0.1, 8, 16]} />
              <meshStandardMaterial color={HOODIE} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.2, 0.01]} castShadow>
              <sphereGeometry args={[0.058, 16, 12]} />
              <meshStandardMaterial color={SKIN} roughness={0.55} />
            </mesh>
          </group>
        </group>

        {/* head */}
        <group ref={head} position={[0, 1.15, 0]}>
          <mesh scale={[1, 1.03, 1]} castShadow>
            <sphereGeometry args={[0.2, 32, 24]} />
            <meshStandardMaterial color={SKIN} roughness={0.55} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.195, -0.02, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.04, 12, 10]} />
              <meshStandardMaterial color={SKIN} roughness={0.6} />
            </mesh>
          ))}
          {/* happy eyes + cheeks + smile */}
          {[-0.07, 0.07].map((x) => (
            <mesh key={x} position={[x, 0.02, 0.185]} scale={[1, 1.25, 0.6]}>
              <sphereGeometry args={[0.027, 14, 12]} />
              <meshStandardMaterial color="#1a1a22" roughness={0.3} />
            </mesh>
          ))}
          {[-0.115, 0.115].map((x) => (
            <mesh key={x} position={[x, -0.035, 0.168]} scale={[1.2, 0.7, 0.4]}>
              <sphereGeometry args={[0.03, 10, 8]} />
              <meshStandardMaterial color="#ff8f8f" roughness={0.7} transparent opacity={0.7} />
            </mesh>
          ))}
          <mesh position={[0, -0.055, 0.19]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.052, 0.01, 8, 18, Math.PI]} />
            <meshStandardMaterial color="#8a2f2f" roughness={0.6} />
          </mesh>
          {/* hair peeking under the cap */}
          <mesh position={[0, 0.07, -0.13]} scale={[1.08, 0.9, 0.8]}>
            <sphereGeometry args={[0.17, 20, 14]} />
            <meshStandardMaterial color="#3a2414" roughness={0.65} />
          </mesh>
          {/* cap: dome + brim + button + stripe */}
          <mesh position={[0, 0.1, -0.02]} scale={[1.04, 0.78, 1.06]} castShadow>
            <sphereGeometry args={[0.215, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color={CAP} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.26, -0.02]}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshStandardMaterial color={CAP_DARK} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.115, 0.205]} rotation={[0.18, 0, 0]} scale={[1, 0.25, 0.9]} castShadow>
            <sphereGeometry args={[0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={CAP_DARK} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.115, 0.21]} rotation={[Math.PI / 2 + 0.18, 0, 0]}>
            <torusGeometry args={[0.16, 0.012, 8, 28, Math.PI]} />
            <meshStandardMaterial {...glow('#ffd24a', 0.9)} />
          </mesh>
          {/* headset on the ear */}
          <mesh position={[-0.205, -0.01, 0.0]} rotation={[0, Math.PI / 2, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.05, 20]} />
            <meshStandardMaterial {...glow('#a855f7', 0.9)} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <torusGeometry args={[0.215, 0.012, 8, 28, Math.PI]} />
            <meshStandardMaterial color="#2a2f55" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
