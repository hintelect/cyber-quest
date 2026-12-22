import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import type { PrivacyStationDef } from '../data/stationDef'
import { useProgress } from '../state/progress'
import { FONT_CYR, FONT_LAT } from './fonts'
import { radialGlow, holoGradient } from './glowTextures'
import { useInteractable } from './interaction'
import { useOnTop } from './onTop'
import { cached, useDisposable } from './props'

const GOLD = '#ffc83d'
const OUTLINE = '#10182b'

/** Sign title line: Cyrillic font, with a trailing "?" drawn in the Latin font (the Cyrillic subset has no "?"). */
function SignName({ text, y }: { text: string; y: number }) {
  const q = text.endsWith('?')
  const base = q ? text.slice(0, -1) : text
  const [w, setW] = useState(0)
  const common = { fontSize: 0.27, maxWidth: 3.3, lineHeight: 1.1, color: '#ffffff', anchorY: 'middle' as const, outlineWidth: 0.012, outlineColor: OUTLINE }
  return (
    <>
      <Text
        font={FONT_CYR}
        position={[q ? -0.08 : 0, y, 0.08]}
        textAlign="center"
        anchorX="center"
        {...common}
        onSync={(t: { textRenderInfo?: { blockBounds: number[] } }) => {
          const b = t.textRenderInfo?.blockBounds
          if (q && b) setW(b[2] - b[0])
        }}
      >
        {base}
      </Text>
      {q && w > 0 && (
        <Text font={FONT_LAT} position={[-0.08 + w / 2 + 0.02, y, 0.08]} anchorX="left" {...common}>
          ?
        </Text>
      )}
    </>
  )
}

function Check({ color }: { color: string }) {
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.3} roughness={0.4} toneMapped={false} />
  return (
    <group scale={1.1}>
      <RoundedBox args={[0.14, 0.4, 0.09]} radius={0.04} smoothness={3} position={[-0.2, -0.12, 0]} rotation={[0, 0, 0.82]}>
        {mat}
      </RoundedBox>
      <RoundedBox args={[0.14, 0.78, 0.09]} radius={0.04} smoothness={3} position={[0.13, 0, 0]} rotation={[0, 0, -0.72]}>
        {mat}
      </RoundedBox>
    </group>
  )
}

export function PrivacyStation({ def, onInteract, children }: { def: PrivacyStationDef; onInteract: () => void; children?: ReactNode }) {
  const done = useProgress((s) => s.missions[def.id])
  const glowTex = radialGlow()
  const holoTex = holoGradient()
  const color = useMemo(() => new THREE.Color(done ? GOLD : def.color), [done, def.color])
  const k = done ? 0.45 : 1

  const r = def.ringR
  const spillGeo = cached(`privStation:spill:${r}`, () => new THREE.PlaneGeometry(r * 4.4, r * 4.4))
  const ringGeo = cached(`privStation:ring:${r}`, () => new THREE.TorusGeometry(r, 0.075, 12, 64))
  const ring2Geo = cached(`privStation:ring2:${r}`, () => new THREE.TorusGeometry(r * 0.74, 0.035, 10, 64))
  const colGeo = cached(`privStation:col:${r}`, () => new THREE.CylinderGeometry(r * 0.98, r * 0.98, 2.8, 40, 1, true))

  const ringMat = useDisposable(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3.2 * k, toneMapped: false }), [color, k])
  const ring2Mat = useDisposable(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 * k, toneMapped: false }), [color, k])
  const colMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: holoTex,
        color: color.clone().multiplyScalar(1.6),
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [color, holoTex],
  )
  const spill = useDisposable(
    () => new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [color, glowTex],
  )

  const check = useRef<THREE.Group>(null)
  const signRef = useRef<THREE.Group>(null)
  useOnTop(signRef)
  const t = useRef(def.id * 1.3)

  useInteractable({ id: `station-${def.id}`, x: def.x, z: def.z, radius: 3.1, label: def.label, onInteract })

  const sx = (def.signX ?? def.x) - def.x
  const sz = (def.signZ ?? def.z) - def.z
  useFrame((_, rawDt) => {
    t.current += Math.min(rawDt, 0.05)
    const time = t.current
    const pulse = Math.sin(time * 2.4)
    ringMat.emissiveIntensity = (3.2 + pulse * 0.8) * k
    ring2Mat.emissiveIntensity = (2 + Math.sin(time * 2.4 + 1.2) * 0.5) * k
    colMat.opacity = (0.2 + pulse * 0.04) * (done ? 0.55 : 1)
    spill.opacity = (0.6 + pulse * 0.1) * (done ? 0.5 : 1)
    if (check.current) {
      check.current.rotation.y = time * 1.15
      check.current.position.y = def.signY + 0.95 + Math.sin(time * 1.8) * 0.1
    }
  })

  const lines = Math.max(1, Math.ceil((def.name.length * 0.27 * 0.56) / 3.3))
  const signH = 0.62 + lines * 0.36
  return (
    <group position={[def.x, 0, def.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} geometry={spillGeo} material={spill} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, 0]} geometry={ringGeo} material={ringMat} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, 0]} geometry={ring2Geo} material={ring2Mat} />
      <mesh position={[0, 1.4, 0]} renderOrder={2} geometry={colGeo} material={colMat} />

      {children}

      {done && (
        <group ref={check} position={[sx, def.signY + 0.95, sz]}>
          <Check color="#2fd06a" />
        </group>
      )}

      <Billboard ref={signRef} follow lockX lockZ position={[sx, def.signY, sz]} scale={(lines > 1 ? 0.8 : 1) * (def.signScale ?? 1)}>
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[3.7, signH + 0.16, 0.08]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4 * (done ? 0.6 : 1)} toneMapped={false} />
        </mesh>
        <RoundedBox args={[3.54, signH, 0.12]} radius={0.12} smoothness={4}>
          <meshStandardMaterial color={color.clone().multiplyScalar(0.22)} emissive={color} emissiveIntensity={0.18} roughness={0.6} />
        </RoundedBox>
        <Text font={FONT_CYR} position={[-0.24, signH / 2 - 0.3, 0.08]} fontSize={0.3} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor={OUTLINE}>
          Мисия
        </Text>
        <Text font={FONT_LAT} position={[0.5, signH / 2 - 0.3, 0.08]} fontSize={0.3} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor={OUTLINE}>
          {String(def.num ?? def.id)}
        </Text>
        <SignName text={def.name} y={-0.22} />
      </Billboard>
    </group>
  )
}
