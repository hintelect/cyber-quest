import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { merge, paint, xf, type V3 } from './geo'
import { cached } from './props'
import { clothMat } from './clothKit'
import { useMats } from './materials'
import { useNpcFacing } from './npc'
import { runtime } from './runtime'

/** Friendly lifeguard "Спасителя" (03 §5.4): same proportions as the player, waves when the player is near. Local +Z is forward. */

const RED = '#e8344f'
const SKIN = '#e0a67c'
const WHITE = '#ffffff'
const NEAR = 9

const part = (g: THREE.BufferGeometry, color: string, p: V3, r: V3 = [0, 0, 0], s: number | V3 = 1) => paint(xf(g, p, r, s), color)
const capsule = (rad: number, len: number, a: number, b: number) => new THREE.CapsuleGeometry(rad, len, a, b)
const sphere = (r: number, a: number, b: number) => new THREE.SphereGeometry(r, a, b)

/** Body parts that never animate on their own: legs, tank top, cross, cord. */
function buildBody() {
  const list: THREE.BufferGeometry[] = []
  for (const x of [-0.1, 0.1]) {
    list.push(part(capsule(0.098, 0.12, 8, 14), RED, [x, 0.48, 0]))
    list.push(part(capsule(0.062, 0.2, 8, 14), SKIN, [x, 0.24, 0]))
    list.push(part(sphere(1, 16, 12), '#ffd23a', [x, 0.06, 0.04], [0, 0, 0], [0.085, 0.045, 0.15]))
  }
  list.push(part(capsule(0.17, 0.26, 10, 18), RED, [0, 0.82, 0], [0, 0, 0], [1.12, 1, 0.82]))
  list.push(part(new THREE.BoxGeometry(0.04, 0.14, 0.012), WHITE, [0, 0.88, 0.14]))
  list.push(part(new THREE.BoxGeometry(0.14, 0.04, 0.012), WHITE, [0, 0.88, 0.14]))
  list.push(part(new THREE.TorusGeometry(0.1, 0.01, 6, 20), WHITE, [0, 0.97, 0.1], [Math.PI / 2.4, 0, 0]))
  return merge(list)
}

/** One arm in its shoulder frame: red sleeve, skin forearm and hand. */
function buildArm() {
  return merge([
    part(capsule(0.07, 0.07, 8, 12), RED, [0, -0.07, 0]),
    part(capsule(0.052, 0.14, 8, 12), SKIN, [0, -0.24, 0]),
    part(sphere(0.055, 14, 10), SKIN, [0, -0.375, 0]),
  ])
}

/** Head in its own frame: skin, ears, eyes, brows, nose stripe, smile. */
function buildHead() {
  const list: THREE.BufferGeometry[] = [part(sphere(0.2, 28, 20), SKIN, [0, 0, 0.03])]
  for (const sd of [-1, 1]) {
    list.push(part(sphere(0.04, 10, 8), SKIN, [sd * 0.2, -0.01, 0.02], [0, 0, 0], [0.5, 1, 0.8]))
    list.push(part(sphere(0.03, 12, 10), WHITE, [sd * 0.07, 0.02, 0.215]))
    list.push(part(sphere(0.017, 10, 8), '#2a1a0c', [sd * 0.07, 0.02, 0.24]))
    list.push(part(new THREE.BoxGeometry(0.07, 0.016, 0.016), '#4a2e14', [sd * 0.07, 0.075, 0.222], [0, 0, sd * 0.12]))
  }
  list.push(part(sphere(0.032, 12, 10), WHITE, [0, -0.01, 0.245]))
  list.push(part(new THREE.TorusGeometry(0.055, 0.0085, 6, 16, Math.PI * 0.9), '#8a2a1f', [0, -0.075, 0.2], [0, 0, Math.PI]))
  return merge(list)
}

function buildCheeks() {
  return merge([-1, 1].map((sd) => part(sphere(0.03, 10, 8), '#ff9a8a', [sd * 0.12, -0.07, 0.2])))
}

/** Red cap: dome, white band, visor and badge (double-sided cloth material). */
function buildCap() {
  const tilt: V3 = [-0.12, 0, 0]
  return merge([
    part(new THREE.SphereGeometry(0.215, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), RED, [0, 0.045, 0.02], tilt),
    part(new THREE.CylinderGeometry(0.218, 0.218, 0.035, 28, 1, true), WHITE, [0, 0.07, 0.02], tilt),
    part(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20, 1, false, -Math.PI / 2, Math.PI), RED, [0, 0.05, 0.2], [0.08, 0, 0], [1, 0.2, 1]),
    part(new THREE.BoxGeometry(0.05, 0.05, 0.02), WHITE, [0, 0.165, 0.12], tilt),
  ])
}

const whistleGeo = () => cached('lifeguard:whistle', () => new THREE.BoxGeometry(0.06, 0.035, 0.04))

export default function LifeguardNpc({ pos, lookAt }: { pos: { x: number; z: number }; lookAt: { x: number; z: number } }) {
  const m = useMats()
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const t = useRef(1.3)
  const wave = useRef(0)

  const bodyGeo = cached('lifeguard:body', buildBody)
  const armGeo = cached('lifeguard:arm', buildArm)
  const headGeo = cached('lifeguard:head', buildHead)
  const cheekGeo = cached('lifeguard:cheeks', buildCheeks)
  const capGeo = cached('lifeguard:cap', buildCap)

  useNpcFacing(root, pos, lookAt, { near: NEAR })

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    t.current += dt
    const time = t.current
    const near = Math.hypot(runtime.player.x - pos.x, runtime.player.z - pos.z) < NEAR
    wave.current += ((near ? 1 : 0.15) - wave.current) * (1 - Math.exp(-4 * dt))
    const w = wave.current
    const r = armR.current
    if (r) {
      r.rotation.z = -0.15 * (1 - w) + (2.55 + Math.sin(time * 6.5) * 0.28) * w
      r.rotation.x = 0
    }
    const l = armL.current
    if (l) {
      l.rotation.z = -0.35 + Math.sin(time * 1.4) * 0.05
      l.rotation.x = 0.25
    }
    const b = body.current
    if (b) {
      b.position.y = Math.abs(Math.sin(time * 2.2)) * 0.02 * w
      b.rotation.z = Math.sin(time * 1.0) * 0.025
    }
    const h = head.current
    if (h) {
      h.rotation.y = Math.sin(time * 0.7) * 0.25
      h.rotation.x = Math.sin(time * 1.1) * 0.04
    }
  })

  return (
    <group ref={root} position={[pos.x, 0.05, pos.z]}>
      <group ref={body}>
        <mesh geometry={bodyGeo} material={m.painted} castShadow />
        <mesh geometry={whistleGeo()} position={[0.02, 0.84, 0.165]}>
          <meshStandardMaterial color="#ffd23a" emissive="#ffb300" emissiveIntensity={0.5} roughness={0.4} />
        </mesh>
        <group ref={armL} position={[-0.235, 0.99, 0]}>
          <mesh geometry={armGeo} material={m.painted} castShadow />
        </group>
        <group ref={armR} position={[0.235, 0.99, 0]}>
          <mesh geometry={armGeo} material={m.painted} castShadow />
        </group>
        <group ref={head} position={[0, 1.17, 0]}>
          <mesh geometry={headGeo} material={m.painted} castShadow />
          <mesh geometry={cheekGeo}>
            <meshStandardMaterial color={WHITE} vertexColors roughness={0.7} transparent opacity={0.6} />
          </mesh>
          <mesh geometry={capGeo} material={clothMat()} castShadow />
        </group>
      </group>
    </group>
  )
}
