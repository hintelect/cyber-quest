import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import * as THREE from 'three'
import { boxUV, merge, paint, rbox, scaleUV, xf } from './geo'
import { cached, useDisposable } from './props'
import { UVS, useMats } from './materials'
import { shieldShape } from './shapes'
import { holoGradient, radialGlow } from './glowTextures'
import { FONT_CYR, FONT_LAT } from './fonts'
import { useInteractable } from './interaction'
import { useOnTop } from './onTop'
import { COURT_Y, type StationDef } from '../data/academyLayout'
import { openMission } from '../state/ui'
import { useProgress } from '../state/progress'

const GOLD = '#ffc83d'
const OUTLINE = '#10182b'
const RING_Y = 0.78
const COLUMN_H = 2.4
const SYMBOL_Y = 1.95
const SIGN_Y = 3.8

type SymbolKind = StationDef['symbol'] | 'check'
type Role = 'body' | 'face' | 'dark' | 'badge'
type SymbolGeos = Partial<Record<Role, THREE.BufferGeometry>>

// ---------------------------------------------------------------- floating symbols (symmetric: fine from every side while spinning)

const SHIELD_OPTS = { depth: 0.14, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3 }

/** Collects painted parts per material role and merges each role once. */
class SymbolBuilder {
  private parts: Record<Role, THREE.BufferGeometry[]> = { body: [], face: [], dark: [], badge: [] }
  add(role: Role, g: THREE.BufferGeometry, col: string) {
    this.parts[role].push(paint(g, col))
  }
  /** Add the part on the +Z face and, mirrored through a half turn about Y, on the -Z face. */
  both(role: Role, g: THREE.BufferGeometry, col: string) {
    this.add(role, g.clone(), col)
    this.add(role, g.rotateY(Math.PI), col)
  }
  build(scale: number, y = 0): SymbolGeos {
    const out: SymbolGeos = {}
    for (const role of Object.keys(this.parts) as Role[]) {
      if (this.parts[role].length) out[role] = xf(merge(this.parts[role]), [0, y, 0], [0, 0, 0], scale)
    }
    return out
  }
}

/** The tick, centred on the origin, as two bevelled bars. */
function checkBars(b: SymbolBuilder, role: Role, col: string, z: number) {
  b.add(role, xf(rbox(0.14, 0.4, 0.09, 0.04, 3), [-0.2, -0.12, z], [0, 0, 0.82]), col)
  b.add(role, xf(rbox(0.14, 0.78, 0.09, 0.04, 3), [0.13, 0, z], [0, 0, -0.72]), col)
}

function shieldGeo() {
  return cached('station:shieldShape', () => {
    const g = new THREE.ExtrudeGeometry(shieldShape(), SHIELD_OPTS)
    g.translate(0, 0, -0.07)
    return g
  })
}

function buildSymbol(kind: SymbolKind): SymbolGeos {
  const b = new SymbolBuilder()
  switch (kind) {
    case 'padlock': {
      const c = '#9fd4ff'
      b.add('body', xf(rbox(0.98, 0.76, 0.3, 0.1, 4), [0, -0.2, 0]), c)
      b.add('body', xf(new THREE.TorusGeometry(0.28, 0.09, 14, 32, Math.PI), [0, 0.16, 0]), c)
      for (const x of [-0.28, 0.28]) b.add('body', xf(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 14), [x, 0.07, 0]), c)
      for (const sd of [-1, 1]) {
        b.add('dark', xf(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16), [0, -0.2, sd * 0.155], [Math.PI / 2, 0, 0]), '#17315e')
        b.add('dark', xf(new THREE.BoxGeometry(0.07, 0.2, 0.02), [0, -0.33, sd * 0.155]), '#17315e')
      }
      return b.build(1.05)
    }
    case 'shield': {
      b.add('body', shieldGeo().clone(), '#4aa6ff')
      checkBars(b, 'face', '#ffffff', 0.14)
      checkBars(b, 'face', '#ffffff', -0.14)
      return b.build(1.5, 0.12)
    }
    case 'envelope': {
      const flap = new THREE.Shape()
      flap.moveTo(-0.72, 0.46)
      flap.lineTo(0.72, 0.46)
      flap.lineTo(0, -0.08)
      flap.closePath()
      b.add('body', rbox(1.5, 1.0, 0.12, 0.05, 3), '#fff1d6')
      b.add('body', xf(new THREE.ShapeGeometry(flap), [0, 0, 0.065]), '#f4d09c')
      b.add('body', xf(new THREE.ShapeGeometry(flap), [0, 0, -0.065], [0, Math.PI, 0]), '#f4d09c')
      // red "!" badge
      const badge = xf(new THREE.SphereGeometry(0.25, 24, 16), [0, 0, 0], [0, 0, 0], [1, 1, 0.55])
      b.add('badge', xf(badge, [0.62, 0.42, 0]), '#ff3b3b')
      for (const sd of [-1, 1]) {
        b.add('face', xf(new THREE.BoxGeometry(0.07, 0.19, 0.03), [0.62, 0.42 + 0.045, sd * 0.15]), '#ffffff')
        b.add('face', xf(new THREE.SphereGeometry(0.04, 10, 8), [0.62, 0.42 - 0.12, sd * 0.15]), '#ffffff')
      }
      return b.build(1.15)
    }
    case 'phone': {
      b.add('body', rbox(0.82, 1.45, 0.14, 0.12, 4), '#241a52')
      b.both('face', xf(new THREE.PlaneGeometry(0.68, 1.3), [0, 0, 0.075]), '#2a1c68')
      for (let i = 0; i < 6; i++) {
        b.both('face', xf(new THREE.SphereGeometry(0.065, 12, 10), [-0.25 + (i % 3) * 0.25, 0.46 - Math.floor(i / 3) * 0.2, 0.085]), '#ffffff')
      }
      // two overlapping shields (the "second lock")
      b.both('body', xf(shieldGeo().clone(), [-0.12, -0.3, 0.095], [0, 0, 0], 0.48), '#4aa6ff')
      b.both('body', xf(shieldGeo().clone(), [0.12, -0.34, 0.145], [0, 0, 0], 0.48), '#9b82ff')
      return b.build(1.0)
    }
    case 'check': {
      checkBars(b, 'face', '#2fd06a', 0)
      return b.build(1.55)
    }
  }
}

const symbolGeos = (kind: SymbolKind) => cached(`station:sym:${kind}`, () => buildSymbol(kind))

// ---------------------------------------------------------------- pedestal

function buildBase() {
  const wallUV = (r: number, h: number) => [(2 * Math.PI * r) / UVS.wall, h / UVS.wall] as const
  const parts: THREE.BufferGeometry[] = []
  const cyl = (r0: number, r1: number, h: number, y: number, col: string) => {
    const g = new THREE.CylinderGeometry(r0, r1, h, 40, 1)
    scaleUV(g, ...wallUV(r1, h))
    xf(g, [0, y, 0])
    parts.push(paint(g, col))
  }
  cyl(1.82, 1.9, 0.3, 0.15, '#efe6da')
  cyl(1.6, 1.74, 0.26, 0.43, '#e2d7cc')
  cyl(1.5, 1.5, 0.1, 0.61, '#f6eee2')
  cyl(1.42, 1.46, 0.1, 0.71, '#e8dfd2')
  // rounded block bevel ring under the top: little stone studs
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const b = rbox(0.5, 0.22, 0.34, 0.06, 1)
    boxUV(b, UVS.wall, i * 0.3, 0)
    xf(b, [Math.sin(a) * 1.82, 0.43, Math.cos(a) * 1.82], [0, a, 0])
    parts.push(paint(b, i % 2 ? '#f3ebe0' : '#e4d9cc'))
  }
  return merge(parts)
}

const stationGeo = {
  base: () => cached('station:base', buildBase),
  glass: () => cached('station:glass', () => new THREE.CircleGeometry(1.38, 40)),
  ring: () => cached('station:ring', () => new THREE.TorusGeometry(1.22, 0.075, 12, 64)),
  ring2: () => cached('station:ring2', () => new THREE.TorusGeometry(0.92, 0.035, 10, 64)),
  col: () => cached('station:col', () => new THREE.CylinderGeometry(1.12, 1.12, COLUMN_H, 40, 1, true)),
  col2: () => cached('station:col2', () => new THREE.CylinderGeometry(0.72, 0.9, COLUMN_H, 32, 1, true)),
  spill: () => cached('station:spill', () => new THREE.PlaneGeometry(6.4, 6.4)),
  signBack: () => cached('station:signBack', () => new THREE.BoxGeometry(3.3, 1.28, 0.08)),
  signFace: () => cached('station:signFace', () => rbox(3.14, 1.12, 0.12, 0.12, 4)),
}

/** One material set per station look (colour, done). Disposed together. */
function stationMaterials(colour: string, done: boolean) {
  const color = new THREE.Color(colour)
  const k = done ? 0.45 : 1
  const holo = holoGradient()
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }
  const mats = {
    glass: new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.16), emissive: color, emissiveIntensity: 0.25 * k, roughness: 0.25, metalness: 0.3 }),
    ring: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3.2 * k, toneMapped: false }),
    ring2: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 * k, toneMapped: false }),
    col: new THREE.MeshBasicMaterial({ map: holo, color: color.clone().multiplyScalar(1.6), opacity: 0.22, side: THREE.DoubleSide, ...additive }),
    col2: new THREE.MeshBasicMaterial({ map: holo, color: color.clone().multiplyScalar(1.8), opacity: 0.1, side: THREE.DoubleSide, ...additive }),
    spill: new THREE.MeshBasicMaterial({ map: radialGlow(), color, opacity: 0.55, ...additive }),
    signBack: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4 * (done ? 0.6 : 1), toneMapped: false }),
    signFace: new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.22), emissive: color, emissiveIntensity: 0.18, roughness: 0.6 }),
    // symbol roles (vertex coloured): lit body, unlit bright face, dark detail, glowing badge
    body: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: color, emissiveIntensity: 0.5 * k, roughness: 0.35, metalness: 0.15 }),
    face: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false }),
    dark: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.5 }),
    badge: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: '#ff2020', emissiveIntensity: 1.1 * k, roughness: 0.35 }),
  }
  return {
    ...mats,
    dispose() {
      for (const m of Object.values(mats)) m.dispose()
    },
  }
}

// ---------------------------------------------------------------- station

export default function MissionStation({ def }: { def: StationDef }) {
  const m = useMats()
  const done = useProgress((s) => s.missions[def.id] === true)
  const mats = useDisposable(() => stationMaterials(done ? GOLD : def.color, done), [done ? GOLD : def.color, done])
  const geos = symbolGeos(done ? 'check' : def.symbol)

  const symbol = useRef<THREE.Group>(null)
  const signRef = useRef<THREE.Group>(null)
  useOnTop(signRef, done)
  const t = useRef(def.id * 1.7)

  useInteractable({
    id: `station-${def.id}`,
    x: def.x,
    z: def.z,
    radius: 3.1,
    label: `Мисия ${def.num}: ${def.name}`,
    onInteract: () => openMission(def.id),
  })

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    t.current += dt
    const time = t.current
    const k = done ? 0.45 : 1
    const pulse = Math.sin(time * 2.4)
    mats.ring.emissiveIntensity = (3.2 + pulse * 0.8) * k
    mats.ring2.emissiveIntensity = (2 + Math.sin(time * 2.4 + 1.2) * 0.5) * k
    mats.col.opacity = (0.22 + pulse * 0.04) * (done ? 0.55 : 1)
    mats.col2.opacity = (0.1 + Math.sin(time * 3.1) * 0.03) * (done ? 0.5 : 1)
    mats.spill.opacity = (0.55 + pulse * 0.1) * (done ? 0.5 : 1)
    const s = symbol.current
    if (s) {
      s.rotation.y = time * 1.15
      s.position.y = SYMBOL_Y + Math.sin(time * 1.8) * 0.1
    }
  })

  const nameSize = Math.min(0.33, 2.85 / (def.name.length * 0.56))
  const textProps = { color: '#ffffff', anchorX: 'center', anchorY: 'middle', outlineWidth: 0.012, outlineColor: OUTLINE } as const

  return (
    <group position={[def.x, COURT_Y, def.z]}>
      {/* soft light spill on the pavement around the pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} geometry={stationGeo.spill()} material={mats.spill} />
      <mesh geometry={stationGeo.base()} material={m.stone} castShadow receiveShadow />
      <mesh position={[0, 0.77, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={stationGeo.glass()} material={mats.glass} />
      <mesh position={[0, RING_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={stationGeo.ring()} material={mats.ring} />
      <mesh position={[0, RING_Y + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={stationGeo.ring2()} material={mats.ring2} />
      <mesh position={[0, RING_Y + COLUMN_H / 2, 0]} renderOrder={2} geometry={stationGeo.col()} material={mats.col} />
      <mesh position={[0, RING_Y + COLUMN_H / 2, 0]} renderOrder={2} geometry={stationGeo.col2()} material={mats.col2} />

      {/* floating symbol (the big check once the mission is done); no shadows */}
      <group ref={symbol} position={[0, SYMBOL_Y, 0]}>
        {geos.body && <mesh geometry={geos.body} material={mats.body} />}
        {geos.face && <mesh geometry={geos.face} material={mats.face} />}
        {geos.dark && <mesh geometry={geos.dark} material={mats.dark} />}
        {geos.badge && <mesh geometry={geos.badge} material={mats.badge} />}
      </group>

      {/* floating title sign (always faces the camera around Y) */}
      <Billboard ref={signRef} follow lockX lockZ position={[0, SIGN_Y, 0]}>
        <mesh position={[0, 0, -0.03]} geometry={stationGeo.signBack()} material={mats.signBack} />
        <mesh geometry={stationGeo.signFace()} material={mats.signFace} />
        <Text font={FONT_CYR} position={[-0.24, 0.27, 0.08]} fontSize={0.3} {...textProps}>
          Мисия
        </Text>
        <Text font={FONT_LAT} position={[0.5, 0.27, 0.08]} fontSize={0.3} {...textProps}>
          {String(def.num)}
        </Text>
        <Text font={FONT_CYR} position={[0, -0.2, 0.08]} fontSize={nameSize} maxWidth={3.0} textAlign="center" {...textProps}>
          {def.name}
        </Text>
      </Billboard>
    </group>
  )
}
