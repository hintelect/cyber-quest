import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { runtime } from './runtime'
import { damp, shortestAngle } from './math'
import { cached } from './props'
import { shieldShape } from './shapes'
import { useInteractable } from './interaction'
import { useUI } from '../state/ui'

export const ROBOT_POS = { x: -3.6, z: -1.0 }

const WHITE = '#f6f9ff'
const BLUE = '#2f8cff'
const CYAN = '#56e4ff'
const DARK = '#0a1228'
const HOVER_Y = 0.95
const BUBBLE_Y = 1.27
const NEAR_DIST = 7

const shieldGeo = () =>
  cached('robot:shield', () =>
    new THREE.ExtrudeGeometry(shieldShape(), { depth: 0.1, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.03, bevelThickness: 0.03 }),
  )

function Glow({ color, intensity }: { color: string; intensity: number }) {
  return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} toneMapped={false} />
}

function SpeechBubble() {
  const text = useUI((s) => s.robotSpeech)
  const hidden = useUI((s) => s.activeMission !== null || s.modal !== null)
  if (hidden || !text) return null
  return (
    <Html position={[0, BUBBLE_Y, 0]} zIndexRange={[5, 0]} pointerEvents="none" style={{ pointerEvents: 'none' }}>
      <div className="robot-bubble-anchor">
        <div className="robot-bubble" key={text}>
          {text}
          <span className="robot-bubble-tail" />
        </div>
      </div>
    </Html>
  )
}

export default function Robot({
  pos = ROBOT_POS,
  idleLook = { x: 0, z: 4 },
  lines,
}: {
  pos?: { x: number; z: number }
  idleLook?: { x: number; z: number }
  lines: readonly string[]
}) {
  const root = useRef<THREE.Group>(null)
  const bob = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const flame = useRef<THREE.Mesh>(null)
  const tipL = useRef<THREE.MeshStandardMaterial>(null)
  const tipR = useRef<THREE.MeshStandardMaterial>(null)
  const st = useRef({ time: 0, heading: 0.55 })
  const idx = useRef(0)
  const linesRef = useRef(lines)
  linesRef.current = lines
  const key = lines.join('\u0001')

  useEffect(() => {
    idx.current = 0
    useUI.setState({ robotLine: 0, robotSpeech: linesRef.current[0] ?? '' })
  }, [key])

  useInteractable({
    id: 'robot',
    x: pos.x,
    z: pos.z,
    radius: 3.2,
    label: 'Робот помощник',
    onInteract: () => {
      const l = linesRef.current
      if (l.length === 0) return
      idx.current = (idx.current + 1) % l.length
      useUI.setState({ robotLine: idx.current, robotSpeech: l[idx.current] })
    },
  })

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = st.current
    s.time += dt
    const t = s.time
    const p = runtime.player
    const dx = p.x - pos.x
    const dz = p.z - pos.z
    const near = Math.hypot(dx, dz) < NEAR_DIST
    const target = near ? Math.atan2(dx, dz) : Math.atan2(idleLook.x - pos.x, idleLook.z - pos.z)
    s.heading += shortestAngle(s.heading, target) * damp(4, dt)
    if (root.current) root.current.rotation.y = s.heading
    if (bob.current) {
      bob.current.position.y = HOVER_Y + Math.sin(t * 2) * 0.055
      bob.current.rotation.z = Math.sin(t * 1.3) * 0.05
      bob.current.rotation.x = Math.sin(t * 1.7 + 1) * 0.025
    }
    if (armR.current) armR.current.rotation.z = -(0.9 + Math.sin(t * (near ? 6 : 2.2)) * (near ? 0.4 : 0.12))
    if (armL.current) armL.current.rotation.z = 0.35 + Math.sin(t * 2 + 2) * 0.08
    if (flame.current) flame.current.scale.y = 1 + Math.sin(t * 18) * 0.12
    const pulse = 3 + Math.sin(t * 3)
    if (tipL.current) tipL.current.emissiveIntensity = pulse
    if (tipR.current) tipR.current.emissiveIntensity = pulse
  })

  return (
    <group ref={root} position={[pos.x, 0.1, pos.z]} rotation={[0, 0.55, 0]}>
      <group ref={bob} position={[0, HOVER_Y, 0]}>
        {/* body */}
        <mesh position={[0, 0.3, 0]} scale={[1, 1, 0.9]}>
          <capsuleGeometry args={[0.15, 0.14, 10, 24]} />
          <meshPhysicalMaterial color={WHITE} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.1, 0.075, 0.07, 20]} />
          <meshStandardMaterial color="#b9c6dc" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.31, 0.12]} scale={0.14} geometry={shieldGeo()}>
          <Glow color="#5ec8ff" intensity={2.4} />
        </mesh>
        <mesh position={[0, 0.31, 0.118]} scale={[1, 1.18, 0.4]}>
          <sphereGeometry args={[0.095, 16, 12]} />
          <meshStandardMaterial color="#15408f" roughness={0.4} />
        </mesh>
        {/* thruster */}
        <mesh ref={flame} position={[0, -0.04, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.075, 0.26, 20, 1, true]} />
          <meshBasicMaterial
            color="#4fd8ff"
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <Glow color={CYAN} intensity={3} />
        </mesh>
        {/* arms */}
        {([-1, 1] as const).map((sd) => (
          <group key={sd} ref={sd < 0 ? armL : armR} position={[sd * 0.17, 0.4, 0]}>
            <mesh position={[0, -0.09, 0]}>
              <capsuleGeometry args={[0.04, 0.1, 6, 12]} />
              <meshPhysicalMaterial color={WHITE} roughness={0.35} clearcoat={0.5} />
            </mesh>
            <mesh position={[0, -0.19, 0]}>
              <sphereGeometry args={[0.048, 14, 10]} />
              <meshStandardMaterial color={BLUE} roughness={0.35} />
            </mesh>
          </group>
        ))}
        {/* head */}
        <group position={[0, 0.66, 0]}>
          <mesh scale={[1.12, 0.92, 1]}>
            <sphereGeometry args={[0.25, 36, 28]} />
            <meshPhysicalMaterial color={WHITE} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.2} />
          </mesh>
          <mesh position={[0, -0.005, 0.15]} scale={[1.28, 0.9, 0.55]}>
            <sphereGeometry args={[0.2, 36, 28]} />
            <meshPhysicalMaterial
              color={DARK}
              roughness={0.08}
              metalness={0.35}
              clearcoat={1}
              clearcoatRoughness={0.05}
              envMapIntensity={1.4}
            />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={`eye${sd}`} position={[sd * 0.085, -0.005, 0.262]}>
              <torusGeometry args={[0.04, 0.0125, 8, 24, Math.PI]} />
              <Glow color={CYAN} intensity={4} />
            </mesh>
          ))}
          <mesh position={[0, -0.075, 0.258]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.007, 6, 16, Math.PI]} />
            <Glow color={CYAN} intensity={3} />
          </mesh>
          {[-1, 1].map((sd) => (
            <group key={`ear${sd}`} position={[sd * 0.285, -0.005, 0]} rotation={[0, 0, Math.PI / 2]}>
              <mesh>
                <cylinderGeometry args={[0.075, 0.075, 0.07, 24]} />
                <meshStandardMaterial color={BLUE} roughness={0.35} metalness={0.2} />
              </mesh>
              <mesh position={[0, sd * 0.038, 0]}>
                <cylinderGeometry args={[0.048, 0.048, 0.012, 20]} />
                <Glow color="#7fd6ff" intensity={2.2} />
              </mesh>
            </group>
          ))}
          {([-1, 1] as const).map((sd) => (
            <group key={`ant${sd}`} position={[sd * 0.1, 0.2, -0.02]} rotation={[0, 0, -sd * 0.28]}>
              <mesh position={[0, 0.06, 0]}>
                <cylinderGeometry args={[0.008, 0.01, 0.12, 8]} />
                <meshStandardMaterial color="#9fb0cc" roughness={0.4} metalness={0.4} />
              </mesh>
              <mesh position={[0, 0.135, 0]}>
                <sphereGeometry args={[0.027, 14, 12]} />
                <meshStandardMaterial
                  ref={sd < 0 ? tipL : tipR}
                  color={CYAN}
                  emissive={CYAN}
                  emissiveIntensity={3}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>
        <SpeechBubble />
      </group>
    </group>
  )
}
