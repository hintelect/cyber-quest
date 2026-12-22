import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { isStageUnlocked, type Stage } from '../data/stages'
import { archShape, arrowShape, shieldShape, starShape } from './shapes'
import { boxUV, extrudeXY, merge, paint, rbox, rng, xf, type V3 } from './geo'
import { cached, useDisposable } from './props'
import { radialGlow } from './glowTextures'
import { UVS, useMats } from './materials'
import { runtime } from './runtime'
import { FONT_CYR, FONT_LAT } from './fonts'

const OPEN_W = 2.5 // doorway width
const OPEN_H = 2.2 // straight part of the doorway
const SPRING = OPEN_H // spring line of the arch

/** Arc band from angle a0..a1 (rad, CCW from +X) between radii ri..ro, in the XY plane. */
function arcBand(ri: number, ro: number, a0: number, a1: number, steps = 6) {
  const s = new THREE.Shape()
  s.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri)
  s.lineTo(Math.cos(a0) * ro, Math.sin(a0) * ro)
  for (let i = 1; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps
    s.lineTo(Math.cos(a) * ro, Math.sin(a) * ro)
  }
  s.lineTo(Math.cos(a1) * ri, Math.sin(a1) * ri)
  for (let i = steps - 1; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / steps
    s.lineTo(Math.cos(a) * ri, Math.sin(a) * ri)
  }
  s.closePath()
  return s
}

/** Stone pillars (stacked blocks), plinths, imposts, voussoir arch with keystone and hood moulding. Merged. */
function buildPortalStone() {
  const rand = rng(1717)
  const parts: THREE.BufferGeometry[] = []
  const put = (g: THREE.BufferGeometry, col = '#ffffff', jit = 0.1) => {
    paint(g, col, jit, rand)
    parts.push(g)
  }
  const ri = OPEN_W / 2
  const ro = ri + 0.6
  for (const sd of [-1, 1]) {
    // plinth
    const plinth = rbox(1.0, 0.34, 1.2, 0.07, 2)
    boxUV(plinth, UVS.wall, rand() * 4, rand() * 4)
    put(xf(plinth, [sd * (ri + 0.3), 0.17, 0]), '#f1ebe2')
    // stacked pillar blocks
    const heights = [0.4, 0.34, 0.4, 0.36, 0.36]
    let y = 0.34
    heights.forEach((h, i) => {
      const w = 0.6 + (i % 2) * 0.06
      const d = 0.92 + (i % 2) * 0.05
      const b = rbox(w, h - 0.015, d, 0.045, 2)
      boxUV(b, UVS.wall, rand() * 4, rand() * 4)
      put(xf(b, [sd * (ri + 0.3 + (i % 2) * 0.015), y + h / 2, 0]))
      y += h
    })
    // impost block
    const imp = rbox(0.78, 0.24, 1.06, 0.06, 2)
    boxUV(imp, UVS.wall, rand() * 4, rand() * 4)
    put(xf(imp, [sd * (ri + 0.34), SPRING - 0.02, 0]), '#fff6ea', 0.04)
  }
  // voussoirs
  const n = 9
  const gap = 0.014
  for (let i = 0; i < n; i++) {
    const a0 = (Math.PI * i) / n + gap
    const a1 = (Math.PI * (i + 1)) / n - gap
    const key = i === (n - 1) / 2
    const shape = arcBand(ri - (key ? 0.02 : 0), ro + (key ? 0.14 : 0), a0, a1, 6)
    const g = extrudeXY(shape, key ? 1.06 : 0.92, 0.04, UVS.wall, [rand() * 4, rand() * 4])
    xf(g, [0, SPRING, 0])
    put(g, key ? '#fff6ea' : '#ffffff', key ? 0.02 : 0.1)
  }
  // hood moulding over the arch (a lighter band)
  const hood = extrudeXY(arcBand(ro + 0.02, ro + 0.2, 0.0, Math.PI, 24), 1.08, 0.04, UVS.wall, [1, 2], 24)
  xf(hood, [0, SPRING, 0])
  put(hood, '#fbf3e6', 0.02)
  // small caps above the pillars' outer edge
  for (const sd of [-1, 1]) {
    const cap = rbox(0.5, 0.2, 1.0, 0.05, 2)
    boxUV(cap, UVS.wall, rand() * 4, rand() * 4)
    put(xf(cap, [sd * (ro + 0.08), SPRING + 0.1, 0]), '#fbf3e6', 0.03)
    const ball = new THREE.SphereGeometry(0.17, 14, 10)
    boxUV(ball, UVS.wall, rand() * 4, rand() * 4)
    put(xf(ball, [sd * (ro + 0.08), SPRING + 0.34, 0]), '#fbf3e6', 0.03)
  }
  return merge(parts)
}

function buildPortalGeos() {
  const rimOuter = archShape(OPEN_W, OPEN_H)
  rimOuter.holes.push(archShape(OPEN_W - 0.3, OPEN_H))
  const rim = new THREE.ExtrudeGeometry(rimOuter, { depth: 0.1, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 })
  const inner = archShape(1.8, 1.55, 0.3)
  inner.holes.push(archShape(1.7, 1.55, 0.3))
  const innerRim = new THREE.ExtrudeGeometry(inner, { depth: 0.05, bevelEnabled: false })
  const shield = new THREE.ExtrudeGeometry(shieldShape(), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 })
  const star = new THREE.ExtrudeGeometry(starShape(0.62, 0.27), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 })
  const arrow = new THREE.ExtrudeGeometry(arrowShape(), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 })
  // sign frame (wood): top/bottom bars + sides, corner posts
  const rand = rng(8)
  const frameParts: THREE.BufferGeometry[] = []
  const bar = (w: number, h: number, d: number, p: V3) => {
    const g = rbox(w, h, d, 0.05, 2)
    boxUV(g, UVS.wood, rand() * 3, rand() * 3)
    xf(g, p)
    frameParts.push(paint(g, '#ffffff', 0.08, rand))
  }
  bar(3.85, 0.2, 0.26, [0, 0.72, 0])
  bar(3.85, 0.2, 0.26, [0, -0.72, 0])
  bar(0.2, 1.64, 0.26, [-1.82, 0, 0])
  bar(0.2, 1.64, 0.26, [1.82, 0, 0])
  const studs: THREE.BufferGeometry[] = []
  for (const sx of [-1.82, 1.82]) for (const sy of [-0.72, 0.72]) studs.push(xf(new THREE.SphereGeometry(0.075, 12, 8), [sx, sy, 0.14]))
  // hanging chains to the arch (iron)
  const chains: THREE.BufferGeometry[] = []
  for (const sx of [-1.3, 1.3]) chains.push(xf(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), [sx, -1.2, -0.06]))
  return {
    rim,
    innerRim,
    shield,
    star,
    arrow,
    frame: merge(frameParts),
    studs: merge(studs),
    chains: merge(chains),
    door: archShape(OPEN_W, OPEN_H),
  }
}

const LOCK_COLOR = new THREE.Color('#e6ebf5')
const LOCK_FLASH = new THREE.Color('#ff4455')
const SHAKE_SECONDS = 0.6

/** The "back to the lobby" gate every stage scene carries. */
export const LOBBY_GATE_STAGE: Stage = { id: 0, name: 'Обратно към лобито', color: '#35d0c0', symbol: 'arrow', locked: false, built: true }

/** The stage with its live lock state and symbol derived from progress (01 §5.3). */
export function liveStage(stage: Stage, stagesCompleted: number[], open?: boolean): Stage {
  const unlocked = isStageUnlocked(stage.id, stagesCompleted, open)
  let symbol = stage.symbol
  if (stage.id === 6) symbol = unlocked ? 'star' : 'padlock'
  else if (unlocked && symbol === 'padlock') symbol = 'shield'
  return { ...stage, locked: !unlocked, symbol }
}

/** The exit portal of a stage scene: leads to `next`, open once the stage is cleared. */
export function exitPortalStage(next: Stage, unlocked: boolean): Stage {
  return { ...next, locked: !unlocked, symbol: unlocked ? 'star' : 'padlock' }
}

/** Stone arch + glowing doorway + sign board + symbol. Local +Z faces the plaza; origin on the floor. */
/** `badge` overrides the big sign number; an empty string hides it (the name is then centred). */
export default function Portal({ stage, badge, hideSign }: { stage: Stage; badge?: string; hideSign?: boolean }) {
  const numberText = badge ?? String(stage.id)
  const m = useMats()
  const doorMat = useRef<THREE.MeshBasicMaterial>(null)
  const rimMat = useRef<THREE.MeshStandardMaterial>(null)
  const rim2Mat = useRef<THREE.MeshStandardMaterial>(null)
  const symbolMat = useRef<THREE.MeshStandardMaterial>(null)
  const ringMat = useRef<THREE.MeshBasicMaterial>(null)
  const spillMat = useRef<THREE.MeshBasicMaterial>(null)
  const lockMat1 = useRef<THREE.MeshStandardMaterial>(null)
  const lockMat2 = useRef<THREE.MeshStandardMaterial>(null)
  const symbolGroup = useRef<THREE.Group>(null)
  const time = useRef(0)
  const flashing = useRef(false)
  const unlocked = !stage.locked
  const stone = cached('portal:stone', buildPortalStone)
  const g = cached('portal:geos', buildPortalGeos)
  const spill = radialGlow()

  const colors = useMemo(() => {
    const base = new THREE.Color(stage.color)
    return {
      base,
      ring: base.clone().multiplyScalar(stage.locked ? 1.1 : 2.2),
      panel: base.clone().multiplyScalar(0.3),
    }
  }, [stage.color, stage.locked])

  // dark doorway interior with a vertical gradient (brighter at the floor, dark at the top)
  const doorGeo = useDisposable(() => {
    const geo = new THREE.ShapeGeometry(g.door, 24)
    const pos = geo.attributes.position
    const cols = new Float32Array(pos.count * 3)
    const bottom = new THREE.Color(stage.color).multiplyScalar(stage.locked ? 0.22 : 0.42)
    const top = new THREE.Color(stage.color).multiplyScalar(stage.locked ? 0.05 : 0.1)
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.clamp(pos.getY(i) / 3.45, 0, 1)
      c.copy(bottom).lerp(top, t)
      cols.set([c.r, c.g, c.b], i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    return geo
  }, [stage.color, stage.locked])

  useFrame((_, dt) => {
    time.current += Math.min(dt, 0.1)
    const pulse = Math.sin(time.current * 2.2)
    if (rimMat.current) rimMat.current.emissiveIntensity = unlocked ? 3.6 + pulse * 0.9 : 1.25
    if (rim2Mat.current) rim2Mat.current.emissiveIntensity = unlocked ? 1.6 + pulse * 0.5 : 0.5
    if (doorMat.current && unlocked) doorMat.current.color.setScalar(0.9 + pulse * 0.1)
    if (symbolMat.current && unlocked) symbolMat.current.emissiveIntensity = 1.9 + pulse * 0.5
    if (ringMat.current) ringMat.current.opacity = unlocked ? 0.8 + pulse * 0.2 : 0.4
    if (spillMat.current) spillMat.current.opacity = unlocked ? 0.5 + pulse * 0.12 : 0.22

    // locked-portal feedback: shake + red flash of the padlock for 0.6 s after a rejected interaction
    const grp = symbolGroup.current
    if (!grp) return
    const age = (performance.now() - (runtime.shake[stage.id] ?? -1e9)) / 1000
    const on = age >= 0 && age < SHAKE_SECONDS
    if (!on && !flashing.current) return
    const k = on ? 1 - age / SHAKE_SECONDS : 0
    grp.position.x = on ? Math.sin(age * 55) * 0.09 * k : 0
    grp.rotation.z = on ? Math.sin(age * 45) * 0.12 * k : 0
    const intensity = on ? 0.5 + Math.abs(Math.sin(age * 14)) * 2.2 : 0.55
    for (const mat of [lockMat1.current, lockMat2.current]) {
      if (!mat) continue
      mat.emissive.copy(on ? LOCK_FLASH : LOCK_COLOR)
      mat.emissiveIntensity = intensity
    }
    flashing.current = on
  })

  return (
    <group>
      {/* stone arch: pillars, voussoirs, keystone, hood */}
      <mesh geometry={stone} material={m.stone} castShadow receiveShadow />

      {/* dark tinted doorway interior, recessed */}
      <mesh geometry={doorGeo} position={[0, 0.0, -0.38]}>
        <meshBasicMaterial ref={doorMat} vertexColors toneMapped={false} />
      </mesh>
      {/* bright glowing rim at the back of the doorway (this is what blooms) */}
      <mesh geometry={g.rim} position={[0, 0.0, -0.36]}>
        <meshStandardMaterial ref={rimMat} color={colors.base} emissive={colors.base} emissiveIntensity={unlocked ? 3.6 : 1.25} toneMapped={false} />
      </mesh>
      {/* smaller inner outline for depth */}
      <mesh geometry={g.innerRim} position={[0, 0.0, -0.34]}>
        <meshStandardMaterial ref={rim2Mat} color={colors.base} emissive={colors.base} emissiveIntensity={unlocked ? 1.6 : 0.5} toneMapped={false} />
      </mesh>

      {/* glow ring + soft light spill on the floor in front of the door */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0.15]} scale={[1, 0.8, 1]}>
        <ringGeometry args={[0.85, 1.15, 48]} />
        <meshBasicMaterial ref={ringMat} color={colors.ring} transparent opacity={unlocked ? 0.8 : 0.4} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.35]}>
        <planeGeometry args={[3.6, 3.2]} />
        <meshBasicMaterial
          ref={spillMat}
          map={spill}
          color={colors.base}
          transparent
          opacity={unlocked ? 0.5 : 0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* symbol */}
      <group ref={symbolGroup} position={[0, 1.7, -0.28]}>
        {stage.symbol === 'padlock' && (
          <group scale={1.15}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <boxGeometry args={[0.8, 0.65, 0.2]} />
              <meshStandardMaterial ref={lockMat1} color={LOCK_COLOR} emissive={LOCK_COLOR} emissiveIntensity={0.55} roughness={0.35} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0.17, 0]} castShadow>
              <torusGeometry args={[0.24, 0.07, 14, 32, Math.PI]} />
              <meshStandardMaterial ref={lockMat2} color={LOCK_COLOR} emissive={LOCK_COLOR} emissiveIntensity={0.55} roughness={0.35} metalness={0.3} />
            </mesh>
            <mesh position={[0, -0.15, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.04, 16]} />
              <meshStandardMaterial color="#222a3a" />
            </mesh>
            <mesh position={[0, -0.26, 0.1]}>
              <boxGeometry args={[0.05, 0.16, 0.04]} />
              <meshStandardMaterial color="#222a3a" />
            </mesh>
          </group>
        )}
        {stage.symbol === 'shield' && (
          <group scale={1.25}>
            <mesh geometry={g.shield} position={[0, 0, -0.06]} castShadow>
              <meshStandardMaterial ref={symbolMat} color="#8fd6ff" emissive="#4cc3ff" emissiveIntensity={1.9} toneMapped={false} />
            </mesh>
            {/* padlock on the shield */}
            <mesh position={[0, -0.05, 0.1]}>
              <boxGeometry args={[0.36, 0.3, 0.06]} />
              <meshStandardMaterial color="#0d3b86" emissive="#0d3b86" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[0, 0.14, 0.1]}>
              <torusGeometry args={[0.1, 0.035, 10, 20, Math.PI]} />
              <meshStandardMaterial color="#0d3b86" emissive="#0d3b86" emissiveIntensity={0.3} />
            </mesh>
          </group>
        )}
        {stage.symbol === 'arrow' && (
          <mesh geometry={g.arrow} position={[0, 0, -0.06]} scale={1.5} castShadow>
            <meshStandardMaterial ref={symbolMat} color="#c8fff6" emissive="#35d0c0" emissiveIntensity={1.9} toneMapped={false} />
          </mesh>
        )}
        {stage.symbol === 'star' && (
          <mesh geometry={g.star} position={[0, 0, -0.06]} scale={1.2} castShadow>
            <meshStandardMaterial color="#ffd24a" emissive="#ffb300" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* sign board: wooden frame around a coloured panel */}
      <group position={[0, 4.78, 0.62]} visible={!hideSign}>
        <mesh geometry={g.chains} material={m.iron} />
        <mesh geometry={g.frame} material={m.wood} castShadow />
        <mesh geometry={g.studs} material={m.brass} />
        <mesh castShadow>
          <boxGeometry args={[3.5, 1.3, 0.12]} />
          <meshStandardMaterial color={colors.panel} emissive={colors.base} emissiveIntensity={0.22} roughness={0.6} />
        </mesh>
        {/* coloured trim lines */}
        {[-0.6, 0.6].map((y) => (
          <mesh key={y} position={[0, y, 0.07]}>
            <boxGeometry args={[3.4, 0.045, 0.03]} />
            <meshStandardMaterial color={colors.base} emissive={colors.base} emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
        ))}
        {numberText !== '' && (
          <Text
            font={FONT_LAT}
            position={[0, 0.34, 0.14]}
            fontSize={0.62}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.02}
            outlineColor="#10182b"
          >
            {numberText}
          </Text>
        )}
        <Text
          font={FONT_CYR}
          position={[0, numberText === '' ? 0.0 : -0.24, 0.14]}
          fontSize={0.23}
          maxWidth={3.1}
          lineHeight={1.05}
          textAlign="center"
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.012}
          outlineColor="#10182b"
        >
          {stage.name}
        </Text>
        {/* small shield crest on top of the sign: gold backing + coloured shield */}
        <mesh geometry={g.shield} position={[0, 1.08, -0.02]} scale={0.46} material={m.brass} castShadow />
        <mesh geometry={g.shield} position={[0, 1.08, 0.03]} scale={0.34} castShadow>
          <meshStandardMaterial color={colors.base} emissive={colors.base} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
