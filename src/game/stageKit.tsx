import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { boxUV, merge, paint, rbox, rng, xf, type V3 } from './geo'
import { cached, Instanced, type Placement } from './props'
import { UVS, useMats } from './materials'
import { isInputBlocked, showToast } from '../state/ui'

// ---------------------------------------------------------------- fences

function buildFence() {
  const rand = rng(5)
  const parts: THREE.BufferGeometry[] = []
  const add = (g: THREE.BufferGeometry, p: V3) => {
    boxUV(xf(g, p), UVS.wood, rand() * 3, rand() * 3)
    parts.push(paint(g, '#ffffff', 0.12, rand))
  }
  add(rbox(0.19, 1.15, 0.19, 0.035, 2), [0, 0.575, 0])
  add(rbox(0.26, 0.08, 0.26, 0.03, 1), [0, 1.17, 0])
  add(rbox(2.06, 0.13, 0.07, 0.025, 1), [0, 0.46, 0.06])
  add(rbox(2.06, 0.13, 0.07, 0.025, 1), [0, 0.86, 0.06])
  return merge(parts)
}

/** Wooden fence sections (2 m long, along local X; rotY = PI/2 runs along Z) from explicit placements. */
export function FenceItems({ items }: { items: Placement[] }) {
  const m = useMats()
  const geo = cached('fenceSection', buildFence)
  return <Instanced geometry={geo} material={m.wood} items={items} />
}

// ---------------------------------------------------------------- gate backing wall

function buildGateWall() {
  const rand = rng(31)
  const parts: THREE.BufferGeometry[] = []
  const b = (w: number, h: number, d: number, p: V3, col: string) => {
    const g = rbox(w, h, d, 0.08, 2)
    xf(g, p)
    boxUV(g, UVS.wall, rand() * 4, rand() * 4)
    parts.push(paint(g, col, 0.05, rand))
  }
  b(6.8, 5.6, 0.9, [0, 2.8, -1.05], '#ece3d6')
  b(7.2, 0.3, 1.2, [0, 5.75, -1.05], '#fff8ee')
  for (const sd of [-1, 1]) {
    b(1.3, 6.4, 1.3, [sd * 3.5, 3.2, -1.05], '#f4efe8')
    b(1.6, 0.3, 1.6, [sd * 3.5, 6.5, -1.05], '#fff8ee')
    b(1.0, 0.5, 1.0, [sd * 3.5, 6.9, -1.05], '#ffffff')
  }
  return merge(parts)
}

/** Stone backing for a portal (local -Z side). Place inside the portal's group. */
export function GateWall() {
  const m = useMats()
  const g = cached('gateWall', buildGateWall)
  return <mesh geometry={g} material={m.stone} castShadow receiveShadow />
}

// ---------------------------------------------------------------- unlock burst

const SPARKS = 28

/** Expanding rings + sparkles played once when the portal unlocks (after any open mission panel closes). */
export function UnlockBurst({ unlocked, color = '#5cb6ff', spark = '#9bd8ff' }: { unlocked: boolean; color?: string; spark?: string }) {
  const prev = useRef(unlocked)
  const pending = useRef(false)
  const t0 = useRef(-1)
  const ring1 = useRef<THREE.Mesh>(null)
  const ring2 = useRef<THREE.Mesh>(null)
  const floor = useRef<THREE.Mesh>(null)
  const sparks = useRef<THREE.InstancedMesh>(null)
  const dirs = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const a = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.4
        const sp = 1.8 + ((i * 37) % 10) / 4
        return { dx: Math.cos(a) * sp, dy: Math.sin(a) * sp * 0.9, dz: 0.8 + ((i * 17) % 7) / 5 }
      }),
    [],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const ringColor = useMemo(() => new THREE.Color(color).multiplyScalar(2.2), [color])
  const sparkColor = useMemo(() => new THREE.Color(spark).multiplyScalar(2.6), [spark])
  const hide = (o: THREE.Object3D | null) => {
    if (o) o.visible = false
  }

  useEffect(() => {
    if (unlocked && !prev.current) pending.current = true
    if (!unlocked) pending.current = false
    prev.current = unlocked
  }, [unlocked])

  useFrame(() => {
    if (pending.current && !isInputBlocked()) {
      pending.current = false
      t0.current = performance.now()
      showToast('Порталът е отворен!')
    }
    if (t0.current < 0) return
    const age = (performance.now() - t0.current) / 1000
    if (age > 1.9) {
      t0.current = -1
      hide(ring1.current)
      hide(ring2.current)
      hide(floor.current)
      hide(sparks.current)
      return
    }
    const setRing = (m: THREE.Mesh | null, a: number, max: number) => {
      if (!m) return
      m.visible = a > 0 && a < 1.3
      m.scale.setScalar(0.4 + a * max)
      ;(m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - a / 1.3)
    }
    setRing(ring1.current, age, 4.6)
    setRing(ring2.current, age - 0.25, 4.6)
    setRing(floor.current, age, 3.4)
    const s = sparks.current
    if (s) {
      s.visible = true
      for (let i = 0; i < SPARKS; i++) {
        const d = dirs[i]
        dummy.position.set(d.dx * age * 0.9, d.dy * age * 0.9 - age * age * 0.8, d.dz * age * 0.6)
        dummy.scale.setScalar(Math.max(0.001, 0.14 * (1 - age / 1.9)))
        dummy.updateMatrix()
        s.setMatrixAt(i, dummy.matrix)
      }
      s.instanceMatrix.needsUpdate = true
    }
  })

  const ringMat = (
    <meshBasicMaterial color={ringColor} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
  )
  return (
    <group position={[0, 1.7, 0.5]}>
      <mesh ref={ring1} visible={false}>
        <ringGeometry args={[0.85, 1.0, 48]} />
        {ringMat}
      </mesh>
      <mesh ref={ring2} visible={false}>
        <ringGeometry args={[0.85, 1.0, 48]} />
        {ringMat}
      </mesh>
      <mesh ref={floor} visible={false} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0.4]}>
        <ringGeometry args={[0.85, 1.0, 48]} />
        {ringMat}
      </mesh>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} visible={false} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color={sparkColor} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
      </instancedMesh>
    </group>
  )
}
