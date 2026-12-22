import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { boxUV, merge, paint, paintFn, rbox, rng, scaleUV, xf, type V3 } from './geo'
import { cached, useDisposable } from './props'
import { box, clothMat, cylg, rod, sph, stripe } from './clothKit'
import { UVS, useMats } from './materials'
import { compassRoseTexture } from './BrowsingProps'
import { FONT_CYR } from './fonts'
import { COMPASS, KIOSK, TOWER } from '../data/browsingLayout'

/** Browsing harbour mission stations (02b §3.8): compass table (M14), lifeguard tower (M15), newsstand (M16). */

const RED = '#e8344f'
const WHITE = '#ffffff'
const BLUE = '#2a8fd8'
const GOLD = '#e0a83e'
const PEDESTAL = '#f1d3a8'

const ROSE_COLOR = new THREE.Color(1.15, 1.15, 1.15)
const HALO_COLOR = new THREE.Color(0.9, 1.9, 2.6)

// ---------------------------------------------------------------- M14: giant compass / map table

function buildCompassTable() {
  const wood: THREE.BufferGeometry[] = []
  const pts = [
    [0.8, 0],
    [0.8, 0.1],
    [0.55, 0.2],
    [0.34, 0.42],
    [0.3, 0.8],
    [0.46, 0.92],
    [0.5, 0.96],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const ped = new THREE.LatheGeometry(pts, 24)
  scaleUV(ped, 4, 1.4)
  wood.push(paint(ped, PEDESTAL))
  const top = new THREE.CylinderGeometry(COMPASS.r, COMPASS.r, 0.14, 48)
  xf(top, [0, 1.0, 0])
  boxUV(top, 1.8, 0.3, 0.1)
  wood.push(paint(top, PEDESTAL))

  const trim: THREE.BufferGeometry[] = [
    paint(xf(new THREE.TorusGeometry(COMPASS.r, 0.07, 8, 56), [0, 1.07, 0], [Math.PI / 2, 0, 0]), GOLD),
    paint(xf(new THREE.TorusGeometry(1.13, 0.03, 6, 56), [0, 1.085, 0], [Math.PI / 2, 0, 0]), GOLD),
    paint(xf(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), [0, 0.98, 0]), GOLD),
  ]

  // rolled maps, brass telescope and a lantern on the rim of the table
  const props: THREE.BufferGeometry[] = []
  for (const [x, z, ry] of [
    [0.62, 0.72, 0.55],
    [0.18, 0.95, 0.15],
  ] as V3[]) {
    props.push(paint(xf(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 12), [x, 1.17, z], [0, ry, Math.PI / 2]), '#f6e7bd'))
  }
  props.push(paint(xf(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), [-0.78, 1.16, 0.6], [0, 0, Math.PI / 2]), '#c98a2e'))
  props.push(paint(xf(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 10), [-1.05, 1.16, 0.6], [0, 0, Math.PI / 2]), GOLD))
  props.push(paint(xf(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 10), [-0.7, 1.19, -0.72]), '#3a4252'))
  props.push(sph(0.04, [-0.7, 1.32, -0.72], '#ffc83d'))

  // ship's wheel on a post, standing behind the table (outside the ring): world (-2.9, -6.8)
  const wheel: THREE.BufferGeometry[] = [cylg(0.07, 0.09, 1.4, [-2.9, 0.7, -1.2], '#a8794a', 8), box(0.5, 0.1, 0.5, [-2.9, 0.05, -1.2], '#7a5230', 0.02)]
  wheel.push(paint(xf(new THREE.TorusGeometry(0.5, 0.05, 8, 28), [-2.9, 1.55, -1.1]), '#a8794a'))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI
    wheel.push(rod([-2.9 - Math.cos(a) * 0.62, 1.55 - Math.sin(a) * 0.62, -1.1], [-2.9 + Math.cos(a) * 0.62, 1.55 + Math.sin(a) * 0.62, -1.1], 0.022, '#a8794a'))
  }
  wheel.push(sph(0.09, [-2.9, 1.55, -1.1], GOLD))
  return { wood: merge(wood), trim: merge(trim), props: merge(props), wheel: merge(wheel) }
}

export function CompassTable() {
  const m = useMats()
  const g = cached('browsing:compassTable', buildCompassTable)
  const tex = compassRoseTexture()
  const needle = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (needle.current) needle.current.rotation.y = t * 0.7 + Math.sin(t * 2.2) * 0.25
    if (halo.current) {
      halo.current.rotation.z = t * 0.4
      halo.current.position.y = 1.5 + Math.sin(t * 1.6) * 0.04
    }
  })

  return (
    <group position={[COMPASS.x, 0, COMPASS.z]}>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.trim} material={m.painted} castShadow />
      <mesh geometry={g.props} material={m.painted} castShadow />
      <mesh geometry={g.wheel} material={m.painted} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.082, 0]}>
        <circleGeometry args={[1.1, 48]} />
        <meshBasicMaterial map={tex} color={ROSE_COLOR} toneMapped={false} />
      </mesh>
      {/* spinning needle: red points -Z, pale points +Z */}
      <group ref={needle} position={[0, 1.13, 0]}>
        <mesh position={[0, 0, -0.42]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.28]}>
          <coneGeometry args={[0.1, 0.84, 4]} />
          <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.28]}>
          <coneGeometry args={[0.1, 0.84, 4]} />
          <meshStandardMaterial color="#eaf2ff" emissive="#cfe0ff" emissiveIntensity={1.0} toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.07, 14, 10]} />
          <meshStandardMaterial color="#ffd23a" emissive="#ffb300" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
      </group>
      {/* floating glow ring above the rose */}
      <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.5, 0]}>
        <torusGeometry args={[1.0, 0.018, 6, 64]} />
        <meshBasicMaterial color={HALO_COLOR} toneMapped={false} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------- M15: lifeguard tower

function buildTower() {
  const wood: THREE.BufferGeometry[] = []
  const paintd: THREE.BufferGeometry[] = []
  const cloth: THREE.BufferGeometry[] = []
  const rand = rng(61)
  const leg = (y: number) => 1.15 - 0.25 * (y / 3.0)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) paintd.push(rod([sx * 1.15, 0, sz * 1.15], [sx * 0.9, 3.05, sz * 0.9], 0.085, WHITE))
  }
  // red X cross-bracing on the four sides
  for (const sx of [-1, 1]) {
    paintd.push(rod([sx * leg(0.3), 0.3, leg(0.3)], [-sx * leg(2.6), 2.6, leg(2.6)], 0.04, RED))
    paintd.push(rod([sx * leg(0.3), 0.3, -leg(0.3)], [-sx * leg(2.6), 2.6, -leg(2.6)], 0.04, RED))
    paintd.push(rod([leg(0.3), 0.3, sx * leg(0.3)], [leg(2.6), 2.6, -sx * leg(2.6)], 0.04, RED))
    paintd.push(rod([-leg(0.3), 0.3, sx * leg(0.3)], [-leg(2.6), 2.6, -sx * leg(2.6)], 0.04, RED))
  }
  // platform
  const plat = rbox(2.5, 0.16, 2.5, 0.02, 1)
  boxUV(xf(plat, [0, 3.1, 0]), UVS.wood, 0.4, 0.2)
  wood.push(paint(plat, PEDESTAL))
  // cabin: corner posts, back + side half walls with red top rails, front rail + bars
  for (const [x, z] of [
    [-0.98, -0.98],
    [0.98, -0.98],
    [-0.98, 0.98],
    [0.98, 0.98],
  ]) paintd.push(box(0.12, 1.7, 0.12, [x, 4.0, z], WHITE, 0.02))
  paintd.push(box(2.0, 0.85, 0.08, [0, 3.6, -0.98], WHITE, 0.02))
  paintd.push(box(2.0, 0.14, 0.1, [0, 3.88, -0.98], RED, 0.02))
  for (const sx of [-1, 1]) {
    paintd.push(box(0.08, 0.85, 2.0, [sx * 0.98, 3.6, 0], WHITE, 0.02))
    paintd.push(box(0.1, 0.14, 2.0, [sx * 0.98, 3.88, 0], RED, 0.02))
  }
  paintd.push(rod([-0.98, 3.75, 0.98], [0.98, 3.75, 0.98], 0.04, WHITE))
  paintd.push(rod([-0.98, 3.4, 0.98], [0.98, 3.4, 0.98], 0.03, RED))
  // eight-stripe roof + finial
  const roof = new THREE.ConeGeometry(1.95, 0.95, 8, 1, true)
  xf(roof, [0, 5.35, 0])
  cloth.push(stripe(roof, 8, RED, WHITE))
  paintd.push(sph(0.1, [0, 5.88, 0], '#ffc83d'))
  // flag pole at the back corner
  paintd.push(cylg(0.035, 0.045, 3.2, [0.98, 4.6, -0.98], '#f5ead0', 8))
  // front stairs: two stringers + 8 treads
  for (const sx of [-1, 1]) paintd.push(rod([sx * 0.58, 0, 2.55], [sx * 0.58, 3.05, 1.2], 0.05, WHITE))
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8
    const s = rbox(1.2, 0.05, 0.3, 0.01, 1)
    boxUV(xf(s, [0, 0.12 + t * 2.85, 2.5 - t * 1.28]), UVS.wood, rand() * 3, rand() * 3)
    wood.push(paint(s, PEDESTAL))
  }
  // life ring on the rail (four red/white quarters)
  for (let i = 0; i < 4; i++) {
    const q = new THREE.TorusGeometry(0.3, 0.095, 8, 8, Math.PI / 2)
    xf(q, [0.62, 3.78, 1.04], [0, 0, (i * Math.PI) / 2])
    paintd.push(paint(q, i % 2 ? WHITE : RED))
  }
  // two surfboards leaning on the back-left legs
  for (const [x, z, col, ry] of [
    [-1.55, -0.9, '#ffd23a', 0.6],
    [-1.85, -0.5, BLUE, 0.9],
  ] as [number, number, string, number][]) {
    const b = new THREE.SphereGeometry(1, 14, 10)
    xf(b, [0, 0, 0], [0, 0, 0], [0.2, 1.05, 0.045])
    paintd.push(paint(xf(b, [x, 1.05, z], [-0.12, ry, 0.08]), col))
  }
  return { wood: merge(wood), paint: merge(paintd), cloth: merge(cloth) }
}

const FLAG_SEG = 12
const _flagBase = (() => {
  const g = new THREE.PlaneGeometry(1.3, 0.8, FLAG_SEG, 1)
  g.translate(0.65, 0, 0)
  const base = Float32Array.from(g.attributes.position.array)
  g.dispose()
  return base
})()

/** Waving red/white flag: z = sin(5x - 5t) * 0.1x; normals refreshed every second frame so the lighting follows the ripple. */
function WaveFlag() {
  const geo = useDisposable(() => {
    const g = new THREE.PlaneGeometry(1.3, 0.8, FLAG_SEG, 1)
    g.translate(0.65, 0, 0)
    paintFn(g, (_x, y, _z, _nx, _ny, _nz, out) => out.set(y > 0 ? RED : WHITE))
    return g
  }, [])
  const frame = useRef(0)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(_flagBase[i * 3] * 5 - t * 5) * 0.1 * _flagBase[i * 3])
    pos.needsUpdate = true
    frame.current++
    if (frame.current % 2 === 0) geo.computeVertexNormals()
  })

  return <mesh geometry={geo} material={clothMat()} position={[0.98, 5.7, -0.98]} castShadow />
}

export function LifeguardTower() {
  const m = useMats()
  const g = cached('browsing:lifeTower', buildTower)
  return (
    <group position={[TOWER.x, 0, TOWER.z]} rotation={[0, TOWER.rotY, 0]}>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.paint} material={m.painted} castShadow receiveShadow />
      <mesh geometry={g.cloth} material={clothMat()} castShadow />
      <WaveFlag />
    </group>
  )
}

// ---------------------------------------------------------------- M16: newsstand kiosk

const MASTHEADS = [RED, BLUE, '#2fa84f', '#ff8a1f', '#9b4dff']

function newspaper(p: V3, r3: V3, head: string) {
  const plane = (w: number, h: number, x: number, y: number, z: number, c: string) => paint(xf(new THREE.PlaneGeometry(w, h), [x, y, z]), c)
  const parts = [
    plane(0.26, 0.34, 0, 0, 0, '#f7f6ee'),
    plane(0.23, 0.05, 0, 0.13, 0.003, head),
    plane(0.1, 0.1, -0.055, 0.04, 0.003, '#9db4c8'),
    plane(0.08, 0.012, 0.07, 0.065, 0.003, '#8d939c'),
    plane(0.08, 0.012, 0.07, 0.04, 0.003, '#8d939c'),
    plane(0.08, 0.012, 0.07, 0.015, 0.003, '#8d939c'),
    plane(0.22, 0.012, 0, -0.07, 0.003, '#8d939c'),
    plane(0.22, 0.012, 0, -0.1, 0.003, '#8d939c'),
    plane(0.16, 0.012, -0.03, -0.13, 0.003, '#8d939c'),
  ]
  return xf(merge(parts), p, r3)
}

function buildKiosk() {
  const { w, d } = KIOSK
  const rand = rng(23)
  const body: THREE.BufferGeometry[] = []
  const wood: THREE.BufferGeometry[] = []
  const roofP: THREE.BufferGeometry[] = []
  const cloth: THREE.BufferGeometry[] = []
  const papers: THREE.BufferGeometry[] = []
  // floor board + walls + counter front + header strip + posts + slats
  wood.push(paint(boxUV(xf(rbox(w + 0.5, 0.14, d + 0.5, 0.02, 1), [0, 0.07, 0.05]), UVS.wood, 0.2, 0.7), PEDESTAL))
  body.push(box(w, 2.5, 0.14, [0, 1.35, -d / 2], BLUE, 0.02))
  for (const sx of [-1, 1]) body.push(box(0.14, 2.5, d, [sx * (w / 2 - 0.07), 1.35, 0], BLUE, 0.02))
  body.push(box(w, 1.0, 0.2, [0, 0.64, d / 2 - 0.1], BLUE, 0.02))
  body.push(box(w, 0.72, 0.2, [0, 2.2, d / 2 - 0.1], WHITE, 0.02))
  for (const sx of [-1, 1]) body.push(box(0.22, 2.7, 0.22, [sx * (w / 2), 1.4, d / 2 - 0.1], WHITE, 0.02))
  for (let i = 0; i < 5; i++) body.push(box(0.1, 0.85, 0.03, [-w / 2 + 0.6 + i * ((w - 1.2) / 4), 0.64, d / 2 + 0.02], WHITE, 0.01))
  // counter ledge
  wood.push(paint(boxUV(xf(rbox(w + 0.3, 0.09, 0.75, 0.02, 1), [0, 1.14, d / 2 + 0.12]), UVS.wood, 0.5, 0.1), PEDESTAL))
  // interior shelves with newspapers (9 + 9)
  for (const y of [1.45, 2.0]) wood.push(paint(boxUV(xf(rbox(w - 0.5, 0.05, 0.42, 0.01, 1), [0, y, -d / 2 + 0.32]), UVS.wood, 0, 0), '#e8c9a2'))
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 9; i++) {
      papers.push(newspaper([-1.8 + i * 0.45, (r ? 1.7 : 1.15) + 0.17 + (r ? 0.12 : 0.0), -d / 2 + 0.5], [-0.08, 0, 0], MASTHEADS[(i + r) % 5]))
    }
  }
  // roof: two slate panels + white gable ends + red ridge beam
  const eave = d / 2 + 0.6
  const rise = 0.8
  const len = Math.hypot(eave, rise)
  const slope = Math.atan2(rise, eave)
  for (const sd of [-1, 1]) {
    const p = rbox(w + 0.9, 0.1, len, 0.02, 1)
    xf(p, [0, 2.5 + rise / 2 + 0.05, (sd * eave) / 2], [sd * slope, 0, 0])
    boxUV(p, UVS.roof, rand() * 2, rand() * 2)
    roofP.push(paint(p, WHITE))
  }
  const gable = new THREE.Shape()
  gable.moveTo(-eave + 0.1, 0)
  gable.lineTo(eave - 0.1, 0)
  gable.lineTo(0, rise - 0.05)
  gable.closePath()
  for (const sx of [-1, 1]) {
    const g = new THREE.ShapeGeometry(gable)
    g.rotateY(Math.PI / 2)
    body.push(paint(xf(g, [sx * (w / 2 + 0.02), 2.5, 0]), WHITE))
  }
  body.push(box(w + 1.0, 0.1, 0.16, [0, 2.5 + rise + 0.1, 0], RED, 0.03))
  // striped awning over the window + scallops (10 planks, y 1.85 -> 1.5)
  const yBack = 1.85
  const yFront = 1.5
  const zBack = d / 2
  const zFront = d / 2 + 0.95
  const alen = Math.hypot(zFront - zBack, yFront - yBack)
  const aslope = Math.atan2(yBack - yFront, zFront - zBack)
  const n = 10
  const sw = (w + 0.2) / n
  for (let i = 0; i < n; i++) {
    const x = -(w + 0.2) / 2 + sw * (i + 0.5)
    const col = i % 2 ? WHITE : BLUE
    cloth.push(paint(xf(new THREE.BoxGeometry(sw, 0.04, alen), [x, (yBack + yFront) / 2, (zBack + zFront) / 2], [aslope, 0, 0]), col))
    cloth.push(paint(xf(new THREE.ConeGeometry(sw * 0.7, 0.3, 4, 1), [x, yFront - 0.14, zFront], [Math.PI, Math.PI / 4, 0]), col))
  }
  // two A-frame newspaper racks beside the kiosk (3x3 papers each)
  for (const sx of [-1, 1]) {
    const rx = sx * (w / 2 + 1.25)
    const rz = d / 2 + 0.55
    wood.push(paint(xf(rbox(1.1, 1.25, 0.05, 0.01, 1), [rx, 0.95, rz], [-0.18, sx * 0.2, 0]), '#c98a2e'))
    body.push(rod([rx - 0.45, 0.0, rz + 0.3], [rx - 0.45, 1.5, rz - 0.05], 0.03, '#7a5230'))
    body.push(rod([rx + 0.45, 0.0, rz + 0.3], [rx + 0.45, 1.5, rz - 0.05], 0.03, '#7a5230'))
    body.push(rod([rx - 0.45, 0.0, rz - 0.3], [rx - 0.45, 1.4, rz - 0.06], 0.03, '#7a5230'))
    body.push(rod([rx + 0.45, 0.0, rz - 0.3], [rx + 0.45, 1.4, rz - 0.06], 0.03, '#7a5230'))
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        papers.push(newspaper([rx - 0.34 + c * 0.34, 0.5 + r * 0.38, rz + 0.1 - r * 0.02], [-0.18, sx * 0.2, 0], MASTHEADS[(r * 3 + c + (sx > 0 ? 2 : 0)) % 5]))
      }
    }
  }
  // a bundle on the counter
  for (let i = 0; i < 3; i++) papers.push(newspaper([-1.4 + i * 0.5, 1.2 + i * 0.012, d / 2 + 0.2], [-Math.PI / 2 + 0.05, 0.1 * i, 0], MASTHEADS[i]))
  return { body: merge(body), wood: merge(wood), roof: merge(roofP), cloth: merge(cloth), papers: merge(papers) }
}

const newsMat = () => cached('mat:news', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }))

export function Newsstand() {
  const m = useMats()
  const g = cached('browsing:newsstand', buildKiosk)
  return (
    <group position={[KIOSK.x, 0, KIOSK.z]} rotation={[0, KIOSK.rotY, 0]}>
      <mesh geometry={g.body} material={m.painted} castShadow receiveShadow />
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.roof} material={m.roofBlue} castShadow receiveShadow />
      <mesh geometry={g.cloth} material={clothMat()} castShadow />
      <mesh geometry={g.papers} material={newsMat()} />
      <Text font={FONT_CYR} position={[0, 2.2, KIOSK.d / 2 + 0.03]} fontSize={0.4} color="#10203f" anchorX="center" anchorY="middle">
        ВЕСТНИЦИ
      </Text>
    </group>
  )
}
