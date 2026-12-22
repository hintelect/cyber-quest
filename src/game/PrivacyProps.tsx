import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import * as THREE from 'three'
import { boxUV, merge, paint, rbox, ribbon, rng, xf } from './geo'
import { FONT_CYR } from './fonts'
import { cached, Instanced, type Placement } from './props'
import { UVS, useMats } from './materials'
import { radialGlow } from './glowTextures'
import { runtime } from './runtime'
import { BEDS, BOOTH, BOOTH_CAM, CHEST, FOUNTAIN, HEDGE_ITEMS, KIOSK, PADS, PATHS, VAULT } from '../data/privacyLayout'
import { useProgress } from '../state/progress'

const GOLD = '#ffc83d'
const TAU = Math.PI * 2
const SIDES = [-1, 1]

/** Wrap an angle into (-PI, PI]. */
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// Shared primitive geometry, cached per shape (never disposed).
const box = (w: number, h: number, d: number) => cached(`privacy:box:${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d))
const rb = (w: number, h: number, d: number, r: number) => cached(`privacy:rbox:${w},${h},${d},${r}`, () => rbox(w, h, d, r, 3))
const cyl = (rt: number, rbm: number, h: number, seg: number) => cached(`privacy:cyl:${rt},${rbm},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rbm, h, seg))
const sph = (r: number, w: number, h: number) => cached(`privacy:sph:${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h))
const tor = (r: number, t: number, rs: number, ts: number, arc = TAU) => cached(`privacy:tor:${r},${t},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc))
const pln = (w: number, h: number) => cached(`privacy:pln:${w},${h}`, () => new THREE.PlaneGeometry(w, h))

// ---------------------------------------------------------------- paths + paved pads

function buildPaths() {
  const edge = merge(PATHS.map((p, i) => ribbon(p.pts, p.w + 0.55, 0.025, '#c4b8a2', UVS.wall, 10 + i)))
  const top = merge(PATHS.map((p, i) => ribbon(p.pts, p.w, 0.05, '#ffffff', UVS.paving, 30 + i)))
  return { edge, top }
}

function buildPads() {
  const rand = rng(61)
  const disc: THREE.BufferGeometry[] = []
  const curb: THREE.BufferGeometry[] = []
  const inlay: THREE.BufferGeometry[] = []
  for (const p of PADS) {
    const d = new THREE.CylinderGeometry(p.r, p.r, 0.12, 48, 1)
    xf(d, [p.x, 0, p.z])
    boxUV(d, UVS.paving, 0.1, 0.4)
    disc.push(paint(d, '#ffffff'))
    const n = Math.max(12, Math.round((Math.PI * 2 * p.r) / 0.72))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const b = rbox(0.62, 0.2, 0.42, 0.06, 2)
      boxUV(b, UVS.wall, rand() * 4, rand() * 4)
      xf(b, [p.x + Math.sin(a) * (p.r + 0.12), 0.06, p.z + Math.cos(a) * (p.r + 0.12)], [0, a, 0])
      curb.push(paint(b, '#ffffff', 0.08, rand))
    }
    if (p.r > 3) {
      const t = new THREE.TorusGeometry(p.r * 0.84, 0.05, 6, 64)
      xf(t, [p.x, 0.07, p.z], [Math.PI / 2, 0, 0])
      inlay.push(paint(t, '#58c866'))
    }
  }
  return { disc: merge(disc), curb: merge(curb), inlay: merge(inlay) }
}

export function PathsAndPads() {
  const m = useMats()
  const p = cached('privacy:paths', buildPaths)
  const g = cached('privacy:pads', buildPads)
  return (
    <>
      <mesh geometry={p.edge} material={m.stone} receiveShadow />
      <mesh geometry={p.top} material={m.paving} receiveShadow />
      <mesh geometry={g.disc} material={m.paving} receiveShadow />
      <mesh geometry={g.curb} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.inlay} material={m.painted} />
    </>
  )
}
// ---------------------------------------------------------------- hedges + flower beds

const HEDGE_GREENS = ['#2f9a3a', '#38a535', '#4cbb3c', '#2a8a38']

function buildHedge(h: number, seed: number) {
  const rand = rng(seed)
  const parts: THREE.BufferGeometry[] = []
  const body = rbox(1.98, h, 0.86, 0.3, 4)
  xf(body, [0, h / 2, 0])
  parts.push(paint(body, HEDGE_GREENS[0], 0.06, rand))
  for (let i = 0; i < 5; i++) {
    const r = 0.3 + rand() * 0.14
    const s = new THREE.SphereGeometry(r, 9, 7)
    xf(s, [-0.8 + i * 0.4 + (rand() - 0.5) * 0.15, h - 0.02 + rand() * 0.1, (rand() - 0.5) * 0.3], [0, 0, 0], [1.1, 0.85, 1.1])
    parts.push(paint(s, HEDGE_GREENS[1 + Math.floor(rand() * 3)], 0.08, rand))
  }
  for (let i = 0; i < 4; i++) {
    const r = 0.26 + rand() * 0.1
    const s = new THREE.SphereGeometry(r, 8, 6)
    xf(s, [-0.6 + i * 0.4, h * 0.55 + (rand() - 0.5) * 0.3, (rand() > 0.5 ? 1 : -1) * 0.38])
    parts.push(paint(s, HEDGE_GREENS[Math.floor(rand() * 4)], 0.08, rand))
  }
  return merge(parts)
}

const HEDGE_LOW: Placement[] = HEDGE_ITEMS.filter((h) => !h.tall).map((h) => ({ x: h.x, y: 0, z: h.z, rotY: h.rotY }))
const HEDGE_TALL: Placement[] = HEDGE_ITEMS.filter((h) => h.tall).map((h) => ({ x: h.x, y: 0, z: h.z, rotY: h.rotY }))

export function Hedges() {
  const m = useMats()
  const low = cached('privacy:hedgeLow', () => buildHedge(0.85, 5))
  const tall = cached('privacy:hedgeTall', () => buildHedge(1.35, 6))
  return (
    <>
      <Instanced geometry={low} material={m.foliage} items={HEDGE_LOW} />
      <Instanced geometry={tall} material={m.foliage} items={HEDGE_TALL} />
    </>
  )
}

function buildBeds() {
  const rand = rng(97)
  const soil: THREE.BufferGeometry[] = []
  const edge: THREE.BufferGeometry[] = []
  for (const b of BEDS) {
    const s = new THREE.CylinderGeometry(1, 1, 0.14, 28)
    xf(s, [0, 0.07, 0], [0, 0, 0], [b.rx, 1, b.rz])
    xf(s, [0, 0, 0], [0, b.rotY, 0])
    xf(s, [b.x, 0, b.z])
    soil.push(paint(s, '#5e3d25', 0.08, rand))
    const per = Math.PI * 2 * Math.sqrt((b.rx * b.rx + b.rz * b.rz) / 2)
    const n = Math.round(per / 0.55)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const lx = Math.cos(a) * (b.rx + 0.12)
      const lz = Math.sin(a) * (b.rz + 0.12)
      const tan = Math.atan2(Math.cos(a) * (b.rz + 0.12), -Math.sin(a) * (b.rx + 0.12))
      const blk = rbox(0.5, 0.26, 0.3, 0.06, 2)
      boxUV(blk, UVS.wall, rand() * 4, rand() * 4)
      xf(blk, [lx, 0.13, lz], [0, -tan, 0])
      xf(blk, [0, 0, 0], [0, b.rotY, 0])
      xf(blk, [b.x, 0, b.z])
      edge.push(paint(blk, '#ffffff', 0.1, rand))
    }
  }
  return { soil: merge(soil), edge: merge(edge) }
}

export function BedBases() {
  const m = useMats()
  const g = cached('privacy:beds', buildBeds)
  return (
    <>
      <mesh geometry={g.soil} material={m.painted} receiveShadow />
      <mesh geometry={g.edge} material={m.stone} castShadow receiveShadow />
    </>
  )
}

// ---------------------------------------------------------------- fountain

function buildFountain() {
  const rand = rng(72)
  const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg)
  const basin = lathe([[0, 0.02], [2.7, 0.02], [2.72, 0.6], [2.5, 0.72], [2.22, 0.72], [2.2, 0.46], [0, 0.46]], 56)
  boxUV(basin, UVS.wall, 0.2, 0.1)
  paint(basin, '#ece5d8')
  const stem = new THREE.CylinderGeometry(0.28, 0.42, 1.1, 18)
  xf(stem, [0, 0.95, 0])
  const bowl1 = lathe([[0.01, 1.2], [1.35, 1.6], [1.5, 1.72], [1.34, 1.74], [0.01, 1.4]], 36)
  const stem2 = new THREE.CylinderGeometry(0.16, 0.2, 0.8, 14)
  xf(stem2, [0, 1.6, 0])
  const bowl2 = lathe([[0.01, 2.0], [0.7, 2.25], [0.8, 2.34], [0.68, 2.36], [0.01, 2.14]], 28)
  const top = new THREE.SphereGeometry(0.2, 12, 10)
  xf(top, [0, 2.4, 0])
  const pieces = [stem, bowl1, stem2, bowl2, top].map((g) => paint(boxUV(g, UVS.wall, rand() * 3, rand() * 3), '#f1ebdf', 0.04, rand))
  return { basin, tower: merge(pieces) }
}

const DROPS = 34
const WATER_Y = 0.58
const RINGS = [0, 1, 2]

/** Per-drop constants as flat arrays: angle, max radius, arc height, phase, size. */
function buildDropData() {
  const rand = rng(5)
  const a = new Float32Array(DROPS)
  const rmax = new Float32Array(DROPS)
  const h = new Float32Array(DROPS)
  const ph = new Float32Array(DROPS)
  const s = new Float32Array(DROPS)
  for (let i = 0; i < DROPS; i++) {
    a[i] = i * 2.399 + rand()
    rmax[i] = 0.9 + rand() * 0.9
    h[i] = 0.35 + rand() * 0.55
    ph[i] = i / DROPS
    s[i] = 0.035 + rand() * 0.03
  }
  return { a, rmax, h, ph, s }
}

export function Fountain() {
  const m = useMats()
  const g = cached('privacy:fountain', buildFountain)
  const dd = cached('privacy:dropData', buildDropData)
  const ringGroup = useRef<THREE.Group>(null)
  const jet = useRef<THREE.Mesh>(null)
  const water = useRef<THREE.MeshPhysicalMaterial>(null)
  const drops = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const time = useRef(0)
  useFrame((_, rawDt) => {
    time.current += Math.min(rawDt, 0.05)
    const t = time.current
    const rg = ringGroup.current
    if (rg) {
      for (let i = 0; i < RINGS.length; i++) {
        const r = rg.children[i] as THREE.Mesh
        const ph = (t * 0.32 + i / 3) % 1
        r.scale.setScalar(0.5 + ph * 1.5)
        ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.55
      }
    }
    const j = jet.current
    if (j) {
      j.scale.y = 1 + Math.sin(t * 5.5) * 0.08
      j.position.y = 2.52 + (j.scale.y - 1) * 0.3
    }
    if (water.current) water.current.emissiveIntensity = 0.28 + Math.sin(t * 1.4) * 0.05
    const im = drops.current
    if (im) {
      for (let i = 0; i < DROPS; i++) {
        const p = (t * 0.75 + dd.ph[i]) % 1
        const r = 0.12 + dd.rmax[i] * p
        const y0 = 2.5
        const y = y0 + (WATER_Y - y0) * p * p + dd.h[i] * 4 * p * (1 - p) * 1.4
        dummy.position.set(Math.sin(dd.a[i]) * r, Math.max(WATER_Y, y), Math.cos(dd.a[i]) * r)
        dummy.scale.setScalar(dd.s[i] * (0.8 + 0.4 * (1 - p)))
        dummy.updateMatrix()
        im.setMatrixAt(i, dummy.matrix)
      }
      im.instanceMatrix.needsUpdate = true
    }
  })
  return (
    <group position={[FOUNTAIN.x, 0.06, FOUNTAIN.z]}>
      <mesh geometry={g.basin} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.tower} material={m.stone} castShadow receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, 0]}>
        <circleGeometry args={[2.24, 48]} />
        <meshPhysicalMaterial ref={water} color="#41b9ec" emissive="#0a7bb5" emissiveIntensity={0.3} roughness={0.05} metalness={0.05} clearcoat={1} transparent opacity={0.88} />
      </mesh>
      <group ref={ringGroup}>
        {RINGS.map((i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y + 0.012, 0]}>
            <ringGeometry args={[0.92, 1.0, 40]} />
            <meshBasicMaterial color="#d8f4ff" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh ref={jet} geometry={cyl(0.05, 0.1, 0.4, 10)} position={[0, 2.52, 0]}>
        <meshStandardMaterial color="#bfeaff" emissive="#8fd6ff" emissiveIntensity={0.7} transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <instancedMesh ref={drops} args={[sph(1, 6, 5), undefined, DROPS]} frustumCulled={false}>
        <meshStandardMaterial color="#d8f4ff" emissive="#8fd6ff" emissiveIntensity={0.9} transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

// ---------------------------------------------------------------- vault ("Трезор")

function buildVault() {
  const rand = rng(44)
  const { r: R, h: H } = VAULT
  const body = new THREE.CylinderGeometry(R, R, H, 56, 1)
  xf(body, [0, H / 2 + 0.35, 0])
  const base = new THREE.CylinderGeometry(R + 0.55, R + 0.62, 0.35, 56)
  xf(base, [0, 0.175, 0])
  const step = new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.22, 56)
  xf(step, [0, 0.46, 0])
  const cornice = new THREE.CylinderGeometry(R + 0.34, R + 0.3, 0.34, 56)
  xf(cornice, [0, H + 0.52, 0])
  const lip = new THREE.CylinderGeometry(R + 0.18, R + 0.34, 0.18, 56)
  xf(lip, [0, H + 0.78, 0])
  const parts: THREE.BufferGeometry[] = [body, base, step, cornice, lip].map((g) => paint(boxUV(g, UVS.wall, rand() * 3, rand() * 3), '#ebe4d6', 0.03, rand))
  // a = 0 at the door (+Z); position is (sin a, cos a). Pilasters skip the door arc.
  const N = 14
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU
    if (Math.abs(wrapPi(a)) < 0.62) continue
    const p = rbox(0.62, H, 0.55, 0.08, 2)
    boxUV(p, UVS.wall, rand() * 4, rand() * 4)
    xf(p, [Math.sin(a) * (R + 0.05), H / 2 + 0.35, Math.cos(a) * (R + 0.05)], [0, a, 0])
    parts.push(paint(p, '#f4efe5', 0.05, rand))
  }
  const glass: THREE.BufferGeometry[] = []
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU
    if (Math.abs(wrapPi(a)) < 0.9) continue
    const g = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14)
    xf(g, [Math.sin(a) * (R + 0.02), H * 0.62 + 0.35, Math.cos(a) * (R + 0.02)], [Math.PI / 2, 0, -a])
    glass.push(g)
  }
  const ribs: THREE.BufferGeometry[] = []
  const domeR = R + 0.18
  for (let i = 0; i < 10; i++) {
    const t = new THREE.TorusGeometry(domeR + 0.04, 0.07, 6, 28, Math.PI)
    xf(t, [0, 0, 0], [0, 0, 0], [1, 0.58, 1])
    xf(t, [0, 0, 0], [0, (i / 10) * Math.PI, 0])
    xf(t, [0, H + 0.87, 0])
    ribs.push(paint(t, '#f1ebdf'))
  }
  return { stone: merge(parts), glass: merge(glass), ribs: merge(ribs) }
}

function buildVaultMats() {
  return {
    domeMat: new THREE.MeshStandardMaterial({ color: '#58bd8f', metalness: 0.55, roughness: 0.38 }),
    steel: new THREE.MeshStandardMaterial({ color: '#aab6c4', metalness: 0.92, roughness: 0.28 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: '#4a5566', metalness: 0.85, roughness: 0.35 }),
    recess: new THREE.MeshStandardMaterial({ color: '#0b1d14', roughness: 0.6, metalness: 0.2 }),
    // one pulsing material for the fingerprint ring, its arcs and the dot
    fp: new THREE.MeshStandardMaterial({ color: '#6dff7a', emissive: '#3ddc4a', emissiveIntensity: 3.4, toneMapped: false }),
    // one pulsing material for both pillar orbs
    orb: new THREE.MeshStandardMaterial({ color: '#8dff98', emissive: '#3ddc4a', emissiveIntensity: 2.6, toneMapped: false }),
  }
}

/** Fingerprint: concentric, partly broken arcs (8 rings + 3 short ridge-break arcs = 11). */
const FP_ARCS = (() => {
  const out: { r: number; arc: number; rot: number; tube: number }[] = []
  for (let i = 0; i < 8; i++) {
    const r = 0.2 + i * 0.125
    const gap = 0.45 + ((i * 37) % 7) * 0.09
    const rot = 1.1 + i * 0.83
    out.push({ r, arc: TAU - gap, rot, tube: i % 3 === 0 ? 0.04 : 0.03 })
    if (i % 2 === 1 && i > 1) out.push({ r: r + 0.045, arc: gap * 0.45, rot: rot + TAU - gap * 0.72, tube: 0.025 })
  }
  return out
})()
const BOLTS = Array.from({ length: 12 }, (_, i) => (i / 12) * TAU)

export function Vault() {
  const m = useMats()
  const g = cached('privacy:vault', buildVault)
  const vm = cached('privacy:vaultMats', buildVaultMats)
  const { r: R, h: H } = VAULT
  const glowTex = radialGlow()
  const halo = useRef<THREE.MeshBasicMaterial>(null)
  const floor = useRef<THREE.MeshBasicMaterial>(null)
  const sign = useRef<THREE.MeshStandardMaterial>(null)
  const time = useRef(0)

  useFrame((_, rawDt) => {
    time.current += Math.min(rawDt, 0.05)
    const t = time.current
    const p = Math.sin(t * 2)
    vm.fp.emissiveIntensity = 3.4 + p * 0.8
    vm.orb.emissiveIntensity = 2.6 + p * 0.6
    if (halo.current) halo.current.opacity = 0.5 + p * 0.1
    if (floor.current) floor.current.opacity = 0.55 + p * 0.1
    if (sign.current) sign.current.emissiveIntensity = 1.5 + Math.sin(t * 1.6) * 0.3
  })

  return (
    <group position={[VAULT.x, 0, VAULT.z]}>
      <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.glass} material={m.windowLit} />
      <mesh
        geometry={cached('privacy:vaultDome', () => new THREE.SphereGeometry(R + 0.18, 56, 20, 0, TAU, 0, Math.PI / 2))}
        position={[0, H + 0.87, 0]}
        scale={[1, 0.58, 1]}
        material={vm.domeMat}
        castShadow
      />
      <mesh geometry={g.ribs} material={m.stone} castShadow />
      <mesh geometry={sph(0.36, 16, 12)} position={[0, H + 0.87 + (R + 0.18) * 0.58 + 0.25, 0]} material={m.brass} castShadow />
      <mesh geometry={cached('privacy:vaultSpire', () => new THREE.ConeGeometry(0.16, 1.1, 10))} position={[0, H + 0.87 + (R + 0.18) * 0.58 + 0.9, 0]} material={m.brass} castShadow />

      {/* big round vault door on the front (+Z) */}
      <group position={[0, 2.75, R]}>
        <mesh geometry={cyl(2.5, 2.5, 1.4, 48)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} material={m.stone} castShadow receiveShadow />
        <mesh geometry={tor(2.42, 0.17, 12, 56)} position={[0, 0, 0.62]} material={m.brass} castShadow />
        <mesh geometry={cyl(2.18, 2.18, 0.4, 56)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.55]} material={vm.steel} castShadow />
        <mesh geometry={tor(2.1, 0.09, 8, 56)} position={[0, 0, 0.77]} material={vm.darkSteel} />
        {BOLTS.map((a, i) => (
          <mesh key={i} geometry={cyl(0.1, 0.1, 0.12, 10)} rotation={[Math.PI / 2, 0, 0]} position={[Math.cos(a) * 1.82, Math.sin(a) * 1.82, 0.8]} material={m.brass} />
        ))}
        {SIDES.map((s) => (
          <mesh key={s} geometry={box(0.34, 0.62, 0.3)} position={[-2.3, s * 1.05, 0.75]} material={m.iron} castShadow />
        ))}
        <mesh geometry={cyl(1.48, 1.48, 0.1, 48)} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.78]} material={vm.recess} />
        <mesh geometry={tor(1.42, 0.05, 8, 56)} position={[0, 0, 0.84]} material={vm.fp} />
        <group position={[0, 0, 0.86]}>
          {FP_ARCS.map((a, i) => (
            <mesh key={i} geometry={tor(a.r, a.tube, 6, 40, a.arc)} rotation={[0, 0, a.rot]} material={vm.fp} />
          ))}
          <mesh geometry={sph(0.07, 10, 8)} position={[0, -0.02, 0]} material={vm.fp} />
        </group>
        <mesh geometry={pln(4.6, 4.6)} position={[0, 0, 0.95]} renderOrder={3}>
          <meshBasicMaterial ref={halo} map={glowTex} color="#3ddc4a" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      {/* green spill on the plaza in front of the door */}
      <mesh geometry={pln(6.4, 5.2)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.095, R + 2.2]}>
        <meshBasicMaterial ref={floor} map={glowTex} color="#3ddc4a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* pillars with glowing orbs */}
      {SIDES.map((s) => (
        <group key={s} position={[s * 3.5, 0, 4.0]}>
          <mesh geometry={cyl(0.68, 0.78, 0.6, 20)} position={[0, 0.3, 0]} material={m.stone} castShadow />
          <mesh geometry={cyl(0.42, 0.5, 3.8, 20)} position={[0, 2.45, 0]} material={m.stone} castShadow />
          <mesh geometry={cyl(0.62, 0.46, 0.4, 20)} position={[0, 4.5, 0]} material={m.stone} castShadow />
          <mesh geometry={sph(0.34, 16, 12)} position={[0, 5.05, 0]} material={vm.orb} />
        </group>
      ))}

      {/* name plaque */}
      <group position={[0, H + 1.55, R + 0.5]}>
        <mesh geometry={box(4.5, 1.3, 0.2)} position={[0, 0, -0.04]}>
          <meshStandardMaterial ref={sign} color="#7dff8c" emissive="#3ddc4a" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
        <mesh geometry={rb(4.26, 1.06, 0.3, 0.1)}>
          <meshStandardMaterial color="#12502a" emissive="#12502a" emissiveIntensity={0.4} roughness={0.5} />
        </mesh>
        <Text font={FONT_CYR} position={[0, 0.02, 0.17]} fontSize={0.62} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#0b2f19">
          Трезор
        </Text>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- M7: treasure chest

function buildChest() {
  const rand = rng(81)
  const wood: THREE.BufferGeometry[] = []
  const iron: THREE.BufferGeometry[] = []
  const body = rbox(1.6, 0.7, 1.0, 0.07, 3)
  boxUV(body, UVS.wood, rand() * 2, rand() * 2)
  xf(body, [0, 0.45, 0])
  wood.push(paint(body, '#ffffff', 0.04, rand))
  const base = rbox(1.68, 0.12, 1.08, 0.04, 2)
  boxUV(base, UVS.wood, 1, 1)
  xf(base, [0, 0.1, 0])
  wood.push(paint(base, '#b88a5c'))
  for (const x of [-0.58, 0, 0.58]) {
    iron.push(xf(rbox(0.13, 0.76, 1.08, 0.03), [x, 0.45, 0]))
  }
  for (const sx of [-0.8, 0.8]) for (const sz of [-0.5, 0.5]) iron.push(xf(rbox(0.12, 0.16, 0.12, 0.03), [sx, 0.15, sz]))
  // lid (pivot at the back top edge, local origin there)
  const lidW: THREE.BufferGeometry[] = []
  const lidI: THREE.BufferGeometry[] = []
  const arch = new THREE.CylinderGeometry(0.5, 0.5, 1.6, 24, 1, false, 0, Math.PI)
  xf(arch, [0, 0, 0], [0, 0, Math.PI / 2])
  xf(arch, [0, 0.0, 0.5])
  boxUV(arch, UVS.wood, 0.3, 0.7)
  lidW.push(paint(arch, '#ffffff', 0.04, rand))
  const under = rbox(1.6, 0.05, 1.0, 0.02)
  xf(under, [0, 0.0, 0.5])
  lidW.push(paint(under, '#5e3a1c'))
  for (const x of [-0.58, 0, 0.58]) {
    const band = new THREE.CylinderGeometry(0.535, 0.535, 0.13, 24, 1, true, 0, Math.PI)
    xf(band, [0, 0, 0], [0, 0, Math.PI / 2])
    xf(band, [x, 0, 0.5])
    lidI.push(band)
  }
  return {
    wood: merge(wood),
    iron: merge(iron),
    lidWood: merge(lidW),
    lidIron: merge(lidI),
    goldMat: new THREE.MeshStandardMaterial({ color: '#ffd34d', emissive: '#ff9d1a', emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.3 }),
    coinMat: new THREE.MeshStandardMaterial({ color: '#ffd34d', emissive: '#ffb21a', emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.25 }),
  }
}

const GOLD_COIN_SPOTS: [number, number, number][] = [[-0.35, 0.99, 0.1], [0.25, 1.0, -0.05], [0.05, 1.02, 0.18], [-0.1, 1.0, -0.15]]

export function TreasureChest() {
  const m = useMats()
  const g = cached('privacy:chest', buildChest)
  const lid = useRef<THREE.Group>(null)
  const gold = useRef<THREE.MeshBasicMaterial>(null)
  const glowTex = radialGlow()
  const open = useRef(0)
  const time = useRef(0)
  const done = useProgress((s) => s.missions[7])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    time.current += dt
    const d = Math.hypot(runtime.player.x - CHEST.x, runtime.player.z - CHEST.z)
    const target = done || d < 6.5 ? 1 : 0
    open.current += (target - open.current) * (1 - Math.exp(-4 * dt))
    if (lid.current) lid.current.rotation.x = -open.current * 0.62
    if (gold.current) gold.current.opacity = open.current * (0.55 + Math.sin(time.current * 3) * 0.12)
  })
  return (
    <group position={[CHEST.x, 0.1, CHEST.z]} rotation={[0, CHEST.rotY, 0]}>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.iron} material={m.iron} castShadow />
      {/* gold inside */}
      <mesh geometry={sph(0.72, 18, 12)} position={[0, 0.8, 0]} scale={[1, 0.28, 0.62]} material={g.goldMat} castShadow />
      {GOLD_COIN_SPOTS.map(([x, y, z], i) => (
        <mesh key={i} geometry={cyl(0.1, 0.1, 0.03, 12)} position={[x, y - 0.06, z]} rotation={[Math.PI / 2 - 0.3 + i * 0.2, 0, i]} material={g.coinMat} />
      ))}
      <mesh geometry={pln(2.4, 2.0)} position={[0, 1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshBasicMaterial ref={gold} map={glowTex} color="#ffd34d" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={lid} position={[0, 0.8, -0.5]}>
        <mesh geometry={g.lidWood} material={m.wood} castShadow receiveShadow />
        <mesh geometry={g.lidIron} material={m.iron} castShadow />
        <mesh geometry={box(0.24, 0.3, 0.1)} position={[0, 0, 1.03]} material={m.brass} castShadow />
      </group>
      {/* front lock plate */}
      <mesh geometry={box(0.26, 0.26, 0.06)} position={[0, 0.72, 0.53]} material={m.brass} castShadow />
    </group>
  )
}

// ---------------------------------------------------------------- M8: profile kiosk with a big glowing screen

const KIOSK_FONT = '800 70px Nunito'
const TEX_W = 1024
const TEX_H = 600

function drawProfile(c: HTMLCanvasElement) {
  const W = TEX_W
  const H = TEX_H
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, W, H)
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#0a2a3a')
    bg.addColorStop(1, '#0b4a33')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    // grid
    ctx.strokeStyle = 'rgba(80,255,170,0.07)'
    ctx.lineWidth = 2
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      ctx.closePath()
    }
    // card
    rr(40, 40, W - 80, H - 80, 36)
    ctx.fillStyle = 'rgba(8,30,28,0.88)'
    ctx.fill()
    ctx.strokeStyle = '#4dffa0'
    ctx.lineWidth = 6
    ctx.stroke()
    // header
    ctx.fillStyle = '#4dffa0'
    ctx.font = '800 44px "Nunito", "Segoe UI", Arial, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillText('МОЯТ ПРОФИЛ', 90, 100)
    // shield + check (top right)
    ctx.fillStyle = '#2fd06a'
    ctx.beginPath()
    ctx.moveTo(W - 150, 66)
    ctx.lineTo(W - 100, 82)
    ctx.lineTo(W - 100, 112)
    ctx.quadraticCurveTo(W - 100, 140, W - 150, 150)
    ctx.quadraticCurveTo(W - 200, 140, W - 200, 112)
    ctx.lineTo(W - 200, 82)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#0a2a1f'
    ctx.lineWidth = 9
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(W - 175, 108)
    ctx.lineTo(W - 156, 128)
    ctx.lineTo(W - 124, 92)
    ctx.stroke()
    // avatar
    const ax = 230
    const ay = 335
    const grad = ctx.createRadialGradient(ax - 40, ay - 50, 20, ax, ay, 150)
    grad.addColorStop(0, '#ffe58a')
    grad.addColorStop(1, '#ffae2e')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(ax, ay, 140, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 8
    ctx.strokeStyle = '#4dffa0'
    ctx.stroke()
    ctx.fillStyle = '#2b1b00'
    ctx.beginPath()
    ctx.arc(ax - 48, ay - 22, 15, 0, Math.PI * 2)
    ctx.arc(ax + 48, ay - 22, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#2b1b00'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(ax, ay + 12, 62, 0.2, Math.PI - 0.2)
    ctx.stroke()
    ctx.fillStyle = '#ff6a6a'
    ctx.beginPath()
    ctx.moveTo(ax - 70, ay - 118)
    ctx.lineTo(ax - 20, ay - 150)
    ctx.lineTo(ax + 30, ay - 118)
    ctx.closePath()
    ctx.fill()
    // name + lines
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 70px "Nunito", "Segoe UI", Arial, sans-serif'
    ctx.fillText('СинДракон77', 430, 245)
    ctx.fillStyle = 'rgba(160,255,210,0.55)'
    rr(430, 295, 420, 26, 13)
    ctx.fill()
    rr(430, 345, 300, 26, 13)
    ctx.fill()
    // visibility pill
    rr(430, 410, 330, 70, 35)
    ctx.fillStyle = '#2fd06a'
    ctx.fill()
    ctx.fillStyle = '#06210f'
    ctx.font = '800 36px "Nunito", "Segoe UI", Arial, sans-serif'
    ctx.fillText('Само приятели', 480, 446)
    // lock icon
    ctx.fillStyle = '#06210f'
    rr(447, 437, 22, 18, 4)
    ctx.fill()
    ctx.strokeStyle = '#06210f'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(458, 435, 7, Math.PI, 0)
    ctx.stroke()
    // safety meter
    for (let i = 0; i < 5; i++) {
      rr(800, 440 - i * 50, 130, 36, 10)
      ctx.fillStyle = i < 4 ? '#4dffa0' : 'rgba(160,255,210,0.2)'
      ctx.fill()
    }
}

const KIOSK_SAMPLE = 'МОЯТ ПРОФИЛ'

function profileTexture() {
  return cached('privacy:profileTex', () => {
    const c = document.createElement('canvas')
    c.width = TEX_W
    c.height = TEX_H
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    drawProfile(c)
    if (fonts && !fonts.check(KIOSK_FONT, KIOSK_SAMPLE)) {
      // the fallback font is baked in now; redraw once Nunito arrives
      void fonts
        .load(KIOSK_FONT, KIOSK_SAMPLE)
        .then(() => {
          drawProfile(c)
          t.needsUpdate = true
        })
        .catch(() => {})
    }
    return t
  })
}

const kioskMats = () =>
  cached('privacy:kioskMats', () => ({
    frame: new THREE.MeshStandardMaterial({ color: '#232b3d', roughness: 0.45, metalness: 0.6 }),
    tablet: new THREE.MeshBasicMaterial({ color: '#58ffa8', toneMapped: false }),
  }))

export function ProfileKiosk() {
  const m = useMats()
  const km = kioskMats()
  const tex = profileTexture()
  const glowTex = radialGlow()
  const scan = useRef<THREE.Mesh>(null)
  const screen = useRef<THREE.MeshBasicMaterial>(null)
  const halo = useRef<THREE.MeshBasicMaterial>(null)
  const strip = useRef<THREE.MeshStandardMaterial>(null)
  const time = useRef(0)
  useFrame((_, rawDt) => {
    time.current += Math.min(rawDt, 0.05)
    const t = time.current
    if (scan.current) scan.current.position.y = 2.75 + (((t * 0.35) % 1) - 0.5) * 2.3
    if (screen.current) screen.current.color.setScalar(0.92 + Math.sin(t * 2.1) * 0.06)
    if (halo.current) halo.current.opacity = 0.34 + Math.sin(t * 2.1) * 0.05
    if (strip.current) strip.current.emissiveIntensity = 2.4 + Math.sin(t * 2.4) * 0.5
  })
  return (
    <group position={[KIOSK.x, 0, KIOSK.z]} rotation={[0, KIOSK.rotY, 0]}>
      <mesh geometry={box(5.0, 0.34, 1.7)} position={[0, 0.17, 0]} material={m.stone} castShadow receiveShadow />
      {SIDES.map((s) => (
        <mesh key={s} geometry={box(0.3, 3.4, 0.3)} position={[s * 2.15, 1.9, 0]} material={km.frame} castShadow />
      ))}
      <mesh geometry={box(4.7, 2.9, 0.32)} position={[0, 2.95, 0]} material={km.frame} castShadow />
      <mesh geometry={pln(4.3, 2.52)} position={[0, 2.95, 0.17]}>
        <meshBasicMaterial ref={screen} map={tex} toneMapped={false} />
      </mesh>
      <mesh ref={scan} geometry={pln(4.3, 0.07)} position={[0, 2.75, 0.19]}>
        <meshBasicMaterial color="#7dffb4" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={box(4.7, 0.14, 0.45)} position={[0, 4.5, 0.05]}>
        <meshStandardMaterial ref={strip} color="#3ddc4a" emissive="#3ddc4a" emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      <mesh geometry={pln(7.2, 4.8)} position={[0, 2.95, 0.6]} renderOrder={3}>
        <meshBasicMaterial ref={halo} map={glowTex} color="#3ddc90" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* small control podium with a tablet */}
      <group position={[0, 0, 1.55]}>
        <mesh geometry={box(1.5, 1.0, 0.7)} position={[0, 0.6, 0]} material={m.stone} castShadow receiveShadow />
        <group position={[0, 1.2, 0.02]} rotation={[-0.45, 0, 0]}>
          <mesh geometry={box(1.3, 0.1, 0.8)} material={km.frame} castShadow />
          <mesh geometry={pln(1.14, 0.64)} position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]} material={km.tablet} />
        </group>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- M9: photo booth + blinking camera

const CURTAIN = ['#e8344f', '#c9243f', '#f0485f']
const BULB_X = [-1.0, -0.5, 0, 0.5, 1.0]
const CURTAIN_STRIPS = [0, 1, 2, 3, 4]
const TRIPOD = [0, 1, 2]

function buildBoothMats() {
  const std = (color: string, roughness = 0.45, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
  return {
    shell: std('#4a3f6e', 0.6),
    back: std('#19b8b0'),
    left: std('#ff5fa2'),
    right: std('#ffb62e'),
    roof: std('#7a4dff', 0.4),
    roofStripe: std('#ffe14a', 0.4),
    panel: new THREE.MeshStandardMaterial({ color: '#fff1c8', emissive: '#ffd27a', emissiveIntensity: 0.75, toneMapped: false }),
    stool: std('#e8344f', 0.5),
    curtains: CURTAIN.map((c) => std(c, 0.8)),
    knob: std(GOLD, 0.3, 0.7),
    signBox: std('#2a1a5c', 0.5),
    camBody: std('#2b3144', 0.4, 0.4),
    lens: std('#10141f', 0.3, 0.6),
    lensGlass: new THREE.MeshStandardMaterial({ color: '#4aa3ff', emissive: '#2f8cff', emissiveIntensity: 0.9, metalness: 0.8, roughness: 0.1 }),
    // all five roof bulbs share this one pulsing material
    bulb: new THREE.MeshStandardMaterial({ color: '#fff6c8', emissive: '#ffd84a', emissiveIntensity: 2, toneMapped: false }),
    flash: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6, toneMapped: false }),
    led: new THREE.MeshStandardMaterial({ color: '#ff4a4a', emissive: '#ff2020', emissiveIntensity: 0.4, toneMapped: false }),
  }
}

export function PhotoBooth() {
  const m = useMats()
  const bm = cached('privacy:boothMats', buildBoothMats)
  const glowTex = radialGlow()
  const flashGlow = useRef<THREE.MeshBasicMaterial>(null)
  const time = useRef(0)
  useFrame((_, rawDt) => {
    time.current += Math.min(rawDt, 0.05)
    const t = time.current
    const ph = t % 3.4
    const f = ph < 0.45 ? Math.exp(-ph * 8) : 0
    bm.flash.emissiveIntensity = 0.6 + 9 * f
    bm.bulb.emissiveIntensity = 1.6 + Math.sin(t * 6) * 0.9 + 5 * f
    bm.led.emissiveIntensity = ph > 2.4 && ph < 3.4 && Math.floor(ph * 8) % 2 === 0 ? 4 : 0.4
    if (flashGlow.current) flashGlow.current.opacity = Math.min(1, f * 1.1)
  })
  return (
    <>
      <group position={[BOOTH.x, 0, BOOTH.z]} rotation={[0, BOOTH.rotY, 0]}>
        {/* shell */}
        <mesh geometry={rb(3.2, 0.24, 2.5, 0.06)} position={[0, 0.12, 0]} material={bm.shell} castShadow receiveShadow />
        <mesh geometry={rb(2.9, 3.3, 0.22, 0.06)} position={[0, 1.9, -1.0]} material={bm.back} castShadow />
        <mesh geometry={rb(0.24, 3.3, 2.2, 0.06)} position={[-1.45, 1.9, 0]} material={bm.left} castShadow />
        <mesh geometry={rb(0.24, 3.3, 2.2, 0.06)} position={[1.45, 1.9, 0]} material={bm.right} castShadow />
        <mesh geometry={rb(3.5, 0.34, 2.8, 0.1)} position={[0, 3.7, 0.1]} material={bm.roof} castShadow />
        {[-1, 0, 1].map((i) => (
          <mesh key={i} geometry={box(0.5, 0.04, 2.6)} position={[i * 1.1, 3.88, 0.1]} material={bm.roofStripe} />
        ))}
        {/* warm interior light panel + stool */}
        <mesh geometry={pln(2.4, 2.6)} position={[0, 1.95, -0.88]} material={bm.panel} />
        <mesh geometry={cyl(0.36, 0.3, 0.6, 18)} position={[0, 0.6, -0.15]} material={m.woodDark} castShadow />
        <mesh geometry={cyl(0.42, 0.42, 0.1, 18)} position={[0, 0.92, -0.15]} material={bm.stool} />
        {/* curtain rod + pulled-aside curtains */}
        <mesh geometry={cyl(0.04, 0.04, 3.1, 8)} position={[0, 3.2, 1.1]} rotation={[0, 0, Math.PI / 2]} material={m.brass} />
        {SIDES.map((s) => (
          <group key={s} position={[s * 1.05, 0, 1.12]}>
            {CURTAIN_STRIPS.map((i) => (
              <mesh key={i} geometry={box(0.16, 3.0 - Math.abs(i - 2) * 0.12, 0.1)} position={[-s * (i - 2) * 0.13 - s * 0.05, 1.7, Math.sin(i * 1.7) * 0.07]} material={bm.curtains[i % 3]} castShadow />
            ))}
            <mesh geometry={sph(0.07, 8, 6)} position={[-s * 0.1, 3.18, 0]} material={bm.knob} />
          </group>
        ))}
        {/* sign on the roof */}
        <group position={[0, 4.4, 0.1]}>
          <mesh geometry={rb(2.5, 0.78, 0.3, 0.1)} material={bm.signBox} castShadow />
          <Text font={FONT_CYR} position={[0, 0, 0.17]} fontSize={0.48} color="#ffe14a" anchorX="center" anchorY="middle" outlineWidth={0.015} outlineColor="#3a1a00">
            ФОТО
          </Text>
          {BULB_X.map((x) => (
            <mesh key={x} geometry={sph(0.06, 8, 6)} position={[x, 0.5, 0.05]} material={bm.bulb} />
          ))}
        </group>
      </group>

      {/* camera on a tripod, aimed at the booth front, with a blinking flash (emissive only: no point light) */}
      <group position={[BOOTH_CAM.x, 0, BOOTH_CAM.z]} rotation={[0, BOOTH_CAM.rotY, 0]}>
        {TRIPOD.map((i) => {
          const a = (i / 3) * TAU + 0.4
          return <mesh key={i} geometry={cyl(0.025, 0.035, 1.4, 6)} position={[Math.sin(a) * 0.3, 0.68, Math.cos(a) * 0.3]} rotation={[Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]} material={m.iron} />
        })}
        <mesh geometry={cyl(0.07, 0.07, 0.12, 8)} position={[0, 1.4, 0]} material={m.iron} />
        <group position={[0, 1.65, 0]}>
          <mesh geometry={rb(0.62, 0.42, 0.36, 0.05)} material={bm.camBody} castShadow />
          <mesh geometry={cyl(0.15, 0.17, 0.28, 18)} position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]} material={bm.lens} />
          <mesh geometry={cyl(0.11, 0.11, 0.02, 16)} position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]} material={bm.lensGlass} />
          <mesh geometry={box(0.22, 0.14, 0.12)} position={[-0.2, 0.3, 0.05]} material={bm.flash} />
          <mesh geometry={sph(0.03, 8, 6)} position={[0.22, 0.14, 0.19]} material={bm.led} />
          <Billboard position={[-0.2, 0.3, 0.2]}>
            <mesh geometry={pln(3.2, 3.2)} renderOrder={4}>
              <meshBasicMaterial ref={flashGlow} map={glowTex} color="#ffffff" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          </Billboard>
        </group>
      </group>
    </>
  )
}
