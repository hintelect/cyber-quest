import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { cached } from './props'

/**
 * Game-complete celebration for the lobby: periodic firework bursts in the sky above the castle.
 * One InstancedMesh of tiny glowing spheres (colours > 1 so the bloom picks them up), SLOTS bursts at a time.
 * Only active slots write matrices/colours; a finished slot is parked once and then skipped.
 */
const SLOTS = 7
const P = 72 // sparks per burst
const ROCKET_T = 0.85
const BURST_T = 2.6
const GRAVITY = 3.4
const SPEED = 20
const DRAG = 1.7
const PALETTE = ['#ffd24a', '#ff4fa3', '#4fd8ff', '#ffffff', '#7dff8a', '#c28bff', '#ff8a3a'].map((c) => new THREE.Color(c))
const ROCKET_COLOR = new THREE.Color('#ffe9a8').multiplyScalar(3.4)

interface Slot {
  active: boolean
  t0: number
  ox: number
  oy: number
  oz: number
  sx: number
  sz: number
  c1: THREE.Color
  c2: THREE.Color
  ring: boolean
  tilt: number
}

const pick = () => PALETTE[Math.floor(Math.random() * PALETTE.length)]

const LOBBY_SKY = { x: 0, y: 24, z: -50 }

export default function Fireworks({
  center = LOBBY_SKY,
  spread = 32,
}: {
  center?: { x: number; y: number; z: number }
  spread?: number
}) {
  const cx = center.x
  const cy = center.y
  const cz = center.z
  const k = spread / 32
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geo = cached('fireworks:ico', () => new THREE.IcosahedronGeometry(1, 0))
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const tmp = useMemo(() => new THREE.Color(), [])
  const slots = useMemo<Slot[]>(
    () => Array.from({ length: SLOTS }, () => ({ active: false, t0: 0, ox: 0, oy: 0, oz: 0, sx: 0, sz: 0, c1: new THREE.Color(), c2: new THREE.Color(), ring: false, tilt: 0 })),
    [],
  )
  // unit directions + speed factor for every spark (shared by all bursts)
  const dirs = useMemo(() => {
    const out: { x: number; y: number; z: number; k: number; rx: number; rz: number }[] = []
    const golden = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < P; i++) {
      const y = 1 - ((i + 0.5) / P) * 2
      const r = Math.sqrt(1 - y * y)
      const a = i * golden
      const ra = (i / P) * Math.PI * 2
      out.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, k: 0.82 + ((i * 37) % 11) / 55, rx: Math.cos(ra), rz: Math.sin(ra) })
    }
    return out
  }, [])
  const state = useRef({ next: 0.4 })

  const park = (m: THREE.InstancedMesh, from: number, to: number) => {
    dummy.position.set(0, -50, 0)
    dummy.scale.setScalar(0.0001)
    dummy.updateMatrix()
    for (let i = from; i < to; i++) m.setMatrixAt(i, dummy.matrix)
  }

  // every instance starts parked, with an instance colour buffer allocated
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    park(m, 0, SLOTS * (P + 1))
    m.setColorAt(0, tmp.set('#ffffff'))
    m.instanceMatrix.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    const s = state.current
    let wrote = false
    let wroteColor = false
    if (t >= s.next) {
      const slot = slots.find((x) => !x.active)
      if (slot) {
        slot.active = true
        slot.t0 = t
        const left = Math.random() < 0.5 ? -1 : 1
        slot.ox = cx + (Math.random() * 0.9 + 0.1) * spread * left
        slot.oy = cy + Math.random() * 15 * k
        slot.oz = cz - Math.random() * 16 * k
        slot.sx = slot.ox + (Math.random() - 0.5) * 8
        slot.sz = slot.oz - 8
        slot.c1.copy(pick())
        slot.c2.copy(pick())
        slot.ring = Math.random() < 0.3
        slot.tilt = (Math.random() - 0.5) * 1.2
        // sparks stay parked through the rocket phase
        const base = slots.indexOf(slot) * (P + 1)
        park(m, base + 1, base + P + 1)
        wrote = true
      }
      s.next = t + 0.7 + Math.random() * 1.1
    }
    for (let si = 0; si < SLOTS; si++) {
      const slot = slots[si]
      if (!slot.active) continue
      const base = si * (P + 1)
      const age = t - slot.t0
      if (age > ROCKET_T + BURST_T) {
        park(m, base, base + P + 1)
        slot.active = false
        wrote = true
        continue
      }
      if (age < ROCKET_T) {
        const u = age / ROCKET_T
        const e = 1 - (1 - u) * (1 - u)
        dummy.position.set(slot.sx + (slot.ox - slot.sx) * e, 6 + (slot.oy - 6) * e, slot.sz + (slot.oz - slot.sz) * e)
        dummy.scale.setScalar(0.5 + (1 - u) * 0.15)
        dummy.updateMatrix()
        m.setMatrixAt(base, dummy.matrix)
        m.setColorAt(base, ROCKET_COLOR)
        wrote = true
        wroteColor = true
        continue
      }
      const b = age - ROCKET_T
      const u = b / BURST_T
      dummy.position.set(0, -50, 0)
      dummy.scale.setScalar(0.0001)
      dummy.updateMatrix()
      m.setMatrixAt(base, dummy.matrix)
      const travel = (1 - Math.exp(-DRAG * b)) / DRAG
      const fade = Math.max(0, 1 - u * u * 1.05)
      const ca = Math.cos(slot.tilt)
      const sa = Math.sin(slot.tilt)
      for (let i = 0; i < P; i++) {
        const dd = dirs[i]
        let dx = dd.x
        let dy = dd.y
        let dz = dd.z
        if (slot.ring) {
          dx = dd.rx
          dy = dd.rz * sa
          dz = dd.rz * ca
        }
        const sp = SPEED * dd.k * travel
        dummy.position.set(slot.ox + dx * sp, slot.oy + dy * sp - 0.5 * GRAVITY * b * b, slot.oz + dz * sp)
        const twinkle = 0.75 + 0.25 * Math.sin(t * 30 + i * 1.7)
        dummy.scale.setScalar(Math.max(0.0001, 0.85 * fade * twinkle))
        dummy.updateMatrix()
        m.setMatrixAt(base + 1 + i, dummy.matrix)
        tmp.copy(i % 3 === 0 ? slot.c2 : slot.c1).multiplyScalar(2.6 * (0.6 + 0.4 * fade))
        m.setColorAt(base + 1 + i, tmp)
      }
      wrote = true
      wroteColor = true
    }
    if (wrote) m.instanceMatrix.needsUpdate = true
    if (wroteColor && m.instanceColor) m.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[geo, undefined, SLOTS * (P + 1)]} frustumCulled={false}>
      <meshBasicMaterial color="#ffffff" toneMapped={false} fog={false} />
    </instancedMesh>
  )
}
