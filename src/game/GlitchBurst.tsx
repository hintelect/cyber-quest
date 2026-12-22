import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { cached, useDisposable } from './props'
import { rbox, rng } from './geo'
import { radialGlow } from './glowTextures'

/**
 * One-shot "Glitch scatters into harmless pixels" burst: pooled glowing cube shards + sparks (2 InstancedMeshes) and a flash quad.
 * Colours exceed 1 (toneMapped off) so the bloom picks them up; fading is done by scale so colours are written once.
 */
const SHARDS = 64
const SPARKS = 48
const LIFE = 1.6
const FLASH_T = 0.35
const GRAVITY = 1.2
const PALETTE = ['#8a3ffc', '#ff3dcb', '#2fe6ff', '#5a22c8'].map((c) => new THREE.Color(c))
const SPARK_PALETTE = ['#ffffff', '#7ff6ff', '#ff9ae6'].map((c) => new THREE.Color(c))

const DUMMY = new THREE.Object3D()
const TMP = new THREE.Color()

interface Pool {
  dir: Float32Array
  speed: Float32Array
  spin: Float32Array
  size: Float32Array
}

function buildPool(n: number, seed: number, speed: [number, number], size: [number, number], lift: number): Pool {
  const rand = rng(seed)
  const dir = new Float32Array(n * 3)
  const sp = new Float32Array(n)
  const spin = new Float32Array(n * 3)
  const sz = new Float32Array(n)
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2
    const r = Math.sqrt(1 - y * y)
    const a = i * golden + rand() * 0.4
    dir[i * 3] = Math.cos(a) * r
    dir[i * 3 + 1] = y + lift
    dir[i * 3 + 2] = Math.sin(a) * r
    sp[i] = speed[0] + rand() * (speed[1] - speed[0])
    spin[i * 3] = (rand() - 0.5) * 12
    spin[i * 3 + 1] = (rand() - 0.5) * 12
    spin[i * 3 + 2] = (rand() - 0.5) * 12
    sz[i] = size[0] + rand() * (size[1] - size[0])
  }
  return { dir, speed: sp, spin, size: sz }
}

function park(m: THREE.InstancedMesh, n: number) {
  DUMMY.position.set(0, -50, 0)
  DUMMY.rotation.set(0, 0, 0)
  DUMMY.scale.setScalar(0.0001)
  DUMMY.updateMatrix()
  for (let i = 0; i < n; i++) m.setMatrixAt(i, DUMMY.matrix)
  m.instanceMatrix.needsUpdate = true
}

export default function GlitchBurst({ position, onDone }: { position: [number, number, number]; onDone: () => void }) {
  const shardsRef = useRef<THREE.InstancedMesh>(null)
  const sparksRef = useRef<THREE.InstancedMesh>(null)
  const flashRef = useRef<THREE.Mesh>(null)
  const age = useRef(0)
  const done = useRef(false)
  const doneCb = useRef(onDone)
  doneCb.current = onDone

  const cubeGeo = cached('glitch:cube', () => rbox(1, 1, 1, 0.12, 2))
  const icoGeo = cached('fireworks:ico', () => new THREE.IcosahedronGeometry(1, 0))
  const glow = radialGlow()
  const shardMat = useDisposable(() => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), [])
  const sparkMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    [],
  )
  const flashMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ map: glow, color: '#d9a8ff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
    [glow],
  )
  const shards = useMemo(() => buildPool(SHARDS, 777, [2.2, 4.6], [0.16, 0.3], 0.35), [])
  const sparks = useMemo(() => buildPool(SPARKS, 999, [4, 8.5], [0.07, 0.14], 0), [])

  useLayoutEffect(() => {
    const a = shardsRef.current
    const b = sparksRef.current
    if (!a || !b) return
    park(a, SHARDS)
    park(b, SPARKS)
    for (let i = 0; i < SHARDS; i++) a.setColorAt(i, TMP.copy(PALETTE[i % PALETTE.length]).multiplyScalar(2.2 + (i % 4) * 0.2))
    for (let i = 0; i < SPARKS; i++) b.setColorAt(i, TMP.copy(SPARK_PALETTE[i % SPARK_PALETTE.length]).multiplyScalar(3 + (i % 3) * 0.2))
    if (a.instanceColor) a.instanceColor.needsUpdate = true
    if (b.instanceColor) b.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame(({ camera }, rawDt) => {
    if (done.current) return
    const a = shardsRef.current
    const b = sparksRef.current
    if (!a || !b) return
    age.current += Math.min(rawDt, 0.05)
    const t = age.current
    if (t >= LIFE) {
      done.current = true
      park(a, SHARDS)
      park(b, SPARKS)
      if (flashRef.current) flashRef.current.visible = false
      doneCb.current()
      return
    }
    const u = t / LIFE
    const fade = Math.max(0, 1 - u * u)
    const travel = (1 - Math.exp(-2.2 * t)) / 2.2

    for (let i = 0; i < SHARDS; i++) {
      const sp = shards.speed[i] * travel
      DUMMY.position.set(shards.dir[i * 3] * sp, shards.dir[i * 3 + 1] * sp + t * 0.6 - 0.15 * GRAVITY * t * t, shards.dir[i * 3 + 2] * sp)
      DUMMY.rotation.set(shards.spin[i * 3] * t, shards.spin[i * 3 + 1] * t, shards.spin[i * 3 + 2] * t)
      DUMMY.scale.setScalar(Math.max(0.0001, shards.size[i] * fade))
      DUMMY.updateMatrix()
      a.setMatrixAt(i, DUMMY.matrix)
    }
    a.instanceMatrix.needsUpdate = true

    const sTravel = (1 - Math.exp(-3 * t)) / 3
    for (let i = 0; i < SPARKS; i++) {
      const sp = sparks.speed[i] * sTravel
      DUMMY.position.set(sparks.dir[i * 3] * sp, sparks.dir[i * 3 + 1] * sp, sparks.dir[i * 3 + 2] * sp)
      DUMMY.rotation.set(0, 0, 0)
      const twinkle = 0.7 + 0.3 * Math.sin(t * 34 + i * 1.7)
      DUMMY.scale.setScalar(Math.max(0.0001, sparks.size[i] * fade * twinkle))
      DUMMY.updateMatrix()
      b.setMatrixAt(i, DUMMY.matrix)
    }
    b.instanceMatrix.needsUpdate = true

    const f = flashRef.current
    if (f) {
      const k = Math.min(1, t / FLASH_T)
      f.visible = k < 1
      f.scale.setScalar(2 + k * 7)
      flashMat.opacity = (1 - k) * (1 - k)
      f.quaternion.copy(camera.quaternion)
    }
  })

  return (
    <group position={position}>
      <mesh ref={flashRef} material={flashMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <instancedMesh ref={shardsRef} args={[cubeGeo, shardMat, SHARDS]} frustumCulled={false} />
      <instancedMesh ref={sparksRef} args={[icoGeo, sparkMat, SPARKS]} frustumCulled={false} />
    </group>
  )
}
