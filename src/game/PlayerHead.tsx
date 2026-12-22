import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HEAD_R as R, HEAD_YS as YS, dirOf, hairGeometry, mouthShapes, onHead, teardrop } from './characterGeo'
import { cached } from './props'
import { tone } from './tint'
import type { Gender } from '../state/profile'

const SIDES = [-1, 1] as const

const EYE = SIDES.map((sd) => onHead(sd * 0.4, -0.02, R * 0.93))
const CHEEK = SIDES.map((sd) => onHead(sd * 0.68, -0.27, R * 1.004))
const BROW = SIDES.map((sd) => onHead(sd * 0.43, 0.3, R * 0.995))
const NOSE = onHead(0, -0.25, R * 0.985)
const MOUTH = onHead(0, -0.52, R)

// Boy top tufts: position, tilt [x, z], len, wid, tone k, phase (03 §3.3).
const TUFTS = [
  { p: [0.03, 0.2, 0.02], t0: 0.25, t1: -0.5, len: 0.13, wid: 0.05, k: 1.58, ph: 0 },
  { p: [-0.045, 0.195, -0.02], t0: -0.15, t1: 0.55, len: 0.11, wid: 0.045, k: 1.17, ph: 1.7 },
  { p: [0.08, 0.18, -0.05], t0: -0.35, t1: -0.95, len: 0.1, wid: 0.042, k: 1.28, ph: 3.1 },
] as const

const CLIP_N = dirOf((40 * Math.PI) / 180, (-46 * Math.PI) / 180)
const CLIP_POS: [number, number, number] = [CLIP_N.x * R * 1.03, CLIP_N.y * R * 1.03 * YS, CLIP_N.z * R * 1.03]
const CLIP_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), CLIP_N)

const BLINK_LEN = 0.17

function Bow({ s = 1 }: { s?: number }) {
  return (
    <group scale={s}>
      {SIDES.map((sd) => (
        <mesh key={sd} position={[sd * 0.03, 0, 0]} rotation={[0, 0, sd * 0.3]} scale={[0.034, 0.022, 0.014]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#8f5bff" roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.004]}>
        <sphereGeometry args={[0.013, 12, 10]} />
        <meshStandardMaterial color="#c3a6ff" roughness={0.4} />
      </mesh>
    </group>
  )
}

export default function PlayerHead({
  gender,
  hair,
  skin,
  walkT,
  walkAmt,
}: {
  gender: Gender
  hair: string
  skin: string
  walkT: MutableRefObject<number>
  walkAmt: MutableRefObject<number>
}) {
  const girl = gender === 'girl'
  const hairGeo = useMemo(() => hairGeometry(gender, hair), [gender, hair])
  const mouth = mouthShapes()
  const teardropGeo = useMemo(() => cached('char:teardrop14', () => teardrop(14, 10)), [])

  const eyes = useRef<(THREE.Group | null)[]>([null, null])
  const tufts = useRef<(THREE.Group | null)[]>([null, null, null])
  const tails = useRef<(THREE.Group | null)[]>([null, null])
  const blink = useRef({ next: 2.5, start: -10 })

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const w = walkAmt.current
    const wt = walkT.current
    const b = blink.current
    if (t >= b.next) {
      b.start = t
      b.next = t + 3 + Math.random() * 2
    }
    const ph = (t - b.start) / BLINK_LEN
    const sy = ph >= 0 && ph <= 1 ? 1 - 0.92 * Math.sin(Math.PI * ph) : 1
    for (let i = 0; i < 2; i++) {
      const e = eyes.current[i]
      if (e) e.scale.y = sy
    }
    if (girl) {
      for (let i = 0; i < 2; i++) {
        const g = tails.current[i]
        if (!g) continue
        const sd = i === 0 ? -1 : 1
        const p = i * 0.9
        g.rotation.z = sd * 0.4 + Math.sin(t * 1.5 + p) * 0.03 + sd * Math.sin(wt * 2 + p) * 0.2 * w
        g.rotation.x = Math.sin(wt + p) * 0.22 * w + Math.sin(t * 1.2 + p) * 0.02
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const g = tufts.current[i]
        if (!g) continue
        const d = TUFTS[i]
        g.rotation.x = d.t0 + Math.sin(t * 1.6 + d.ph) * 0.04 + Math.sin(wt * 2 + d.ph) * 0.2 * w
        g.rotation.z = d.t1 + Math.cos(t * 1.3 + d.ph) * 0.03 + Math.sin(wt + d.ph) * 0.08 * w
      }
    }
  })

  return (
    <group>
      <mesh scale={[1, YS, 1]} castShadow>
        <sphereGeometry args={[R, 32, 24]} />
        <meshStandardMaterial color={skin} roughness={0.55} />
      </mesh>
      {SIDES.map((sd) => (
        <mesh key={`ear${sd}`} position={[sd * 0.195, -0.02, -0.005]} scale={[0.55, 1, 0.8]}>
          <sphereGeometry args={[0.045, 14, 12]} />
          <meshStandardMaterial color={skin} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={NOSE.pos} rotation={NOSE.rot} scale={[1, 0.9, 0.85]} castShadow>
        <sphereGeometry args={[0.02, 12, 10]} />
        <meshStandardMaterial color={tone(skin, 0.93)} roughness={0.6} />
      </mesh>
      {SIDES.map((sd, i) => (
        <mesh key={`ch${sd}`} position={CHEEK[i].pos} rotation={CHEEK[i].rot} scale={[1.25, 0.85, 1]}>
          <circleGeometry args={[0.028, 24]} />
          <meshBasicMaterial color="#ff6f91" transparent opacity={0.42} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {SIDES.map((sd, i) => (
        <group key={`br${sd}`} position={BROW[i].pos} rotation={BROW[i].rot}>
          <mesh rotation={[0, 0, Math.PI / 2 - sd * 0.2]} castShadow>
            <capsuleGeometry args={[0.0085, 0.04, 6, 10]} />
            <meshStandardMaterial color={tone(hair, 0.8)} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {SIDES.map((sd, i) => (
        <group key={`eye${sd}`} position={EYE[i].pos} rotation={EYE[i].rot}>
          <group
            ref={(el) => {
              eyes.current[i] = el
            }}
          >
            <mesh scale={[0.048, 0.06, 0.024]}>
              <sphereGeometry args={[1, 20, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.25} />
            </mesh>
            <mesh position={[sd * -0.002, -0.004, 0.013]} scale={[0.034, 0.042, 0.012]}>
              <sphereGeometry args={[1, 20, 16]} />
              <meshStandardMaterial color="#7a4a22" roughness={0.3} />
            </mesh>
            <mesh position={[sd * -0.002, -0.004, 0.021]} scale={[0.018, 0.024, 0.008]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color="#0a0a10" roughness={0.2} />
            </mesh>
            <mesh position={[0.011, 0.014, 0.03]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.0078, 10, 8]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <mesh position={[-0.009, -0.016, 0.028]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.0038, 8, 6]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            {girl &&
              [0.35, 0.7].map((a, k) => (
                <mesh key={k} position={[sd * (0.052 + k * 0.004), 0.034 - k * 0.012, 0.012]} rotation={[0, 0, -sd * (0.5 + a)]}>
                  <capsuleGeometry args={[0.0058, 0.026, 4, 6]} />
                  <meshStandardMaterial color="#3a1c08" roughness={0.7} />
                </mesh>
              ))}
          </group>
        </group>
      ))}

      <group position={MOUTH.pos} rotation={MOUTH.rot}>
        <mesh position={[0, 0.0016, 0.0012]} scale={[1.14, 1.16, 1]}>
          <primitive object={mouth.mouth} attach="geometry" />
          <meshStandardMaterial color="#d9737a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.0024]}>
          <primitive object={mouth.mouth} attach="geometry" />
          <meshStandardMaterial color="#6e1824" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.0036]}>
          <primitive object={mouth.tongue} attach="geometry" />
          <meshStandardMaterial color="#ff8fa3" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.0048]}>
          <primitive object={mouth.teeth} attach="geometry" />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
      </group>

      <mesh castShadow>
        <primitive object={hairGeo} attach="geometry" />
        <meshStandardMaterial vertexColors roughness={0.62} />
      </mesh>

      {!girl &&
        TUFTS.map((d, i) => (
          <group
            key={i}
            ref={(el) => {
              tufts.current[i] = el
            }}
            position={d.p as unknown as [number, number, number]}
            rotation={[d.t0, 0, d.t1]}
          >
            <mesh position={[0, d.len * 0.4, 0]} scale={[d.wid, d.len * 0.5, d.wid * 0.85]} castShadow>
              <primitive object={teardropGeo} attach="geometry" />
              <meshStandardMaterial color={tone(hair, d.k)} roughness={0.62} />
            </mesh>
          </group>
        ))}

      {girl && (
        <>
          <group position={CLIP_POS} quaternion={CLIP_Q}>
            <Bow />
          </group>
          {SIDES.map((sd, i) => (
            <group
              key={`pt${sd}`}
              ref={(el) => {
                tails.current[i] = el
              }}
              position={[sd * 0.195, 0.07, -0.05]}
              rotation={[0, 0, sd * 0.4]}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.05, 0.018, 10, 22]} />
                <meshStandardMaterial color="#7c4dff" roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.17, 0]} rotation={[Math.PI, 0, 0]} scale={[0.09, 0.19, 0.085]} castShadow>
                <primitive object={teardropGeo} attach="geometry" />
                <meshStandardMaterial color={hair} roughness={0.5} />
              </mesh>
              <mesh position={[sd * 0.012, -0.3, 0.004]} rotation={[Math.PI, 0, -sd * 0.08]} scale={[0.06, 0.12, 0.055]} castShadow>
                <primitive object={teardropGeo} attach="geometry" />
                <meshStandardMaterial color={tone(hair, 1.14)} roughness={0.5} />
              </mesh>
              <group position={[0, 0.005, 0.05]}>
                <Bow s={1.15} />
              </group>
            </group>
          ))}
        </>
      )}
    </group>
  )
}
