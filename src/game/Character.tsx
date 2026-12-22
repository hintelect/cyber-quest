import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import PlayerHead from './PlayerHead'
import { cached } from './props'
import { shieldShape } from './shapes'
import { tone } from './tint'
import { useProfile, type Gender, type HeroColors } from '../state/profile'

export interface CharacterRig {
  body: MutableRefObject<THREE.Group | null>
  legL: MutableRefObject<THREE.Group | null>
  legR: MutableRefObject<THREE.Group | null>
  armL: MutableRefObject<THREE.Group | null>
  armR: MutableRefObject<THREE.Group | null>
  walkT: MutableRefObject<number>
  walkAmt: MutableRefObject<number>
}

export function useCharacterRig(): CharacterRig {
  const body = useRef<THREE.Group | null>(null)
  const legL = useRef<THREE.Group | null>(null)
  const legR = useRef<THREE.Group | null>(null)
  const armL = useRef<THREE.Group | null>(null)
  const armR = useRef<THREE.Group | null>(null)
  const walkT = useRef(0)
  const walkAmt = useRef(0)
  return useMemo(() => ({ body, legL, legR, armL, armR, walkT, walkAmt }), [body, legL, legR, armL, armR, walkT, walkAmt])
}

const SIDES = [-1, 1] as const
const WHITE = '#f4f7ff'

function shieldGeometry() {
  return cached('char:shield', () =>
    new THREE.ExtrudeGeometry(shieldShape(), { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }),
  )
}

export default function Character({
  gender,
  animate = false,
  rotate = animate,
  rig,
  colors,
}: {
  gender: Gender
  animate?: boolean
  rotate?: boolean
  rig?: CharacterRig
  colors?: HeroColors
}) {
  const own = useCharacterRig()
  const r = rig ?? own
  const root = useRef<THREE.Group>(null)

  // Narrow selectors; a preview with a `colors` prop ignores the store values.
  const sHoodie = useProfile((s) => s.colors.hoodie)
  const sHair = useProfile((s) => s.colors.hair)
  const sSkin = useProfile((s) => s.colors.skin)
  const sShoes = useProfile((s) => s.colors.shoes)
  const hoodie = colors?.hoodie ?? sHoodie
  const hair = colors?.hair ?? sHair
  const skin = colors?.skin ?? sSkin
  const shoes = colors?.shoes ?? sShoes

  const girl = gender === 'girl'
  const hem = tone(hoodie, 0.82)
  const collar = tone(hoodie, 0.9)
  const skirt = tone(hoodie, 0.48)
  const shorts = girl ? '#2b2540' : '#2d3138'
  const shield = shieldGeometry()

  useFrame((_, rawDt) => {
    if (rig || !animate) return
    const dt = Math.min(rawDt, 0.05)
    if (rotate && root.current) root.current.rotation.y += dt * 0.7
    r.walkT.current += dt * 3.2
    r.walkAmt.current = 0.45
    const swing = Math.sin(r.walkT.current) * 0.7 * 0.45
    if (r.legL.current) r.legL.current.rotation.x = swing
    if (r.legR.current) r.legR.current.rotation.x = -swing
    if (r.armL.current) r.armL.current.rotation.x = -swing * 0.9
    if (r.armR.current) r.armR.current.rotation.x = swing * 0.9
    if (r.body.current) r.body.current.position.y = Math.abs(Math.sin(r.walkT.current)) * 0.03
  })

  return (
    <group ref={root}>
      <group ref={r.body}>
        {SIDES.map((sd) => (
          <group key={`leg${sd}`} ref={sd < 0 ? r.legL : r.legR} position={[sd * 0.1, 0.58, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <capsuleGeometry args={[0.085, 0.1, 8, 20]} />
              <meshStandardMaterial color={shorts} roughness={0.75} />
            </mesh>
            <mesh position={[0, -0.34, 0]} castShadow>
              <capsuleGeometry args={[0.05, 0.1, 8, 16]} />
              <meshStandardMaterial color={skin} roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.455, 0]} castShadow>
              <cylinderGeometry args={[0.058, 0.062, 0.05, 16]} />
              <meshStandardMaterial color={WHITE} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.51, 0.035]} scale={[0.088, 0.065, 0.15]} castShadow>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial color={shoes} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.565, 0.035]} scale={[0.093, 0.025, 0.157]}>
              <sphereGeometry args={[1, 24, 12]} />
              <meshStandardMaterial color={WHITE} roughness={0.6} />
            </mesh>
          </group>
        ))}

        {girl && (
          <mesh position={[0, 0.57, 0]} castShadow>
            <cylinderGeometry args={[0.165, 0.255, 0.16, 28, 1, true]} />
            <meshStandardMaterial color={skirt} roughness={0.75} side={THREE.DoubleSide} />
          </mesh>
        )}

        <mesh position={[0, 0.8, 0]} scale={[1.08, 1, 0.8]} castShadow>
          <capsuleGeometry args={[0.17, 0.2, 10, 24]} />
          <meshStandardMaterial color={hoodie} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.66, 0.02]} scale={[1.1, 1, 0.84]}>
          <torusGeometry args={[0.17, 0.02, 10, 28]} />
          <meshStandardMaterial color={hem} roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.0, -0.03]} rotation={[Math.PI / 2.3, 0, 0]} castShadow>
          <torusGeometry args={[0.115, 0.055, 12, 28]} />
          <meshStandardMaterial color={collar} roughness={0.7} />
        </mesh>

        <group position={[0, 0.8, -0.205]}>
          <RoundedBox args={[0.3, 0.36, 0.14]} radius={0.05} smoothness={4} castShadow>
            <meshStandardMaterial color="#3a4660" roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, 0, -0.08]} rotation={[0, Math.PI, 0]} scale={0.2}>
            <primitive object={shield} attach="geometry" />
            <meshStandardMaterial color="#9fe3ff" emissive="#3bc8ff" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>

        {SIDES.map((sd) => (
          <mesh key={`strap${sd}`} position={[sd * 0.09, 0.9, -0.01]} rotation={[0.15, 0, sd * 0.05]}>
            <capsuleGeometry args={[0.018, 0.34, 4, 8]} />
            <meshStandardMaterial color="#2c3550" roughness={0.7} />
          </mesh>
        ))}

        {SIDES.map((sd) => (
          <group key={`arm${sd}`} ref={sd < 0 ? r.armL : r.armR} position={[sd * 0.255, 0.95, 0]}>
            <mesh position={[0, -0.1, 0]} castShadow>
              <capsuleGeometry args={[0.062, 0.12, 8, 16]} />
              <meshStandardMaterial color={hoodie} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.26, 0]} castShadow>
              <capsuleGeometry args={[0.045, 0.1, 8, 16]} />
              <meshStandardMaterial color={skin} roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.37, 0.01]} castShadow>
              <sphereGeometry args={[0.052, 16, 12]} />
              <meshStandardMaterial color="#2b2f3a" roughness={0.6} />
            </mesh>
          </group>
        ))}

        <group position={[0, 1.15, 0]}>
          <PlayerHead gender={gender} hair={hair} skin={skin} walkT={r.walkT} walkAmt={r.walkAmt} />
        </group>
      </group>
    </group>
  )
}
