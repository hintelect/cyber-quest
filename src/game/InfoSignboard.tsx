import * as THREE from 'three'
import { boxUV, merge, paint, rbox, rng, xf, type V3 } from './geo'
import { cached } from './props'
import { UVS, useMats } from './materials'
import { shieldShape } from './shapes'

function buildSignboard() {
  const rand = rng(404)
  const wood: THREE.BufferGeometry[] = []
  const panel: THREE.BufferGeometry[] = []
  const blue: THREE.BufferGeometry[] = []
  const ticks: THREE.BufferGeometry[] = []
  const w = (g: THREE.BufferGeometry, p: V3) => {
    boxUV(xf(g, p), UVS.wood, rand() * 3, rand() * 3)
    wood.push(paint(g, '#ffffff', 0.1, rand))
  }
  for (const sx of [-1.0, 1.0]) w(rbox(0.16, 2.35, 0.16, 0.03, 2), [sx, 1.175, 0])
  // frame
  w(rbox(2.5, 0.16, 0.2, 0.03, 2), [0, 2.25, 0.04])
  w(rbox(2.5, 0.16, 0.2, 0.03, 2), [0, 0.85, 0.04])
  w(rbox(0.16, 1.56, 0.2, 0.03, 2), [-1.17, 1.55, 0.04])
  w(rbox(0.16, 1.56, 0.2, 0.03, 2), [1.17, 1.55, 0.04])
  w(rbox(2.9, 0.12, 0.5, 0.03, 1), [0, 2.5, 0.04]) // cap

  const add = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, pos: V3, col: string) => {
    xf(g, pos)
    list.push(paint(g, col))
  }
  add(panel, rbox(2.2, 1.4, 0.08, 0.02, 1), [0, 1.55, 0.0], '#f3e3bd')
  // shield + lock block
  const sh = new THREE.ExtrudeGeometry(shieldShape(), { depth: 0.04, bevelEnabled: false })
  xf(sh, [-0.62, 1.52, 0.04], [0, 0, 0], 0.7)
  blue.push(paint(sh, '#2f8cff'))
  const sh2 = new THREE.ExtrudeGeometry(shieldShape(), { depth: 0.04, bevelEnabled: false })
  xf(sh2, [-0.62, 1.52, 0.075], [0, 0, 0], 0.5)
  blue.push(paint(sh2, '#d7ecff'))
  add(blue, rbox(0.2, 0.17, 0.03, 0.02, 1), [-0.62, 1.47, 0.12], '#1d56b8')
  // checklist rows: green box + white tick + brown bar
  for (let i = 0; i < 3; i++) {
    const y = 1.88 - i * 0.34
    add(ticks, rbox(0.2, 0.2, 0.03, 0.02, 1), [0.0, y, 0.05], '#3fbf55')
    add(ticks, rbox(0.06, 0.12, 0.03, 0.01, 1), [-0.025, y - 0.02, 0.075], '#ffffff')
    add(ticks, rbox(0.12, 0.05, 0.03, 0.01, 1), [0.03, y + 0.02, 0.075], '#ffffff')
    add(ticks, rbox(0.82 - i * 0.12, 0.09, 0.03, 0.02, 1), [0.62 - i * 0.05, y, 0.05], '#7a5a3a')
  }
  return { wood: merge(wood), panel: merge(panel), blue: merge(blue), ticks: merge(ticks) }
}

export function InfoSignboard({ x, z, rotY, y = 0.1, scale = 1 }: { x: number; z: number; rotY: number; y?: number; scale?: number }) {
  const m = useMats()
  const g = cached('signboard', buildSignboard)
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]} scale={scale}>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.panel} material={m.painted} castShadow />
      <mesh geometry={g.blue} material={m.painted} castShadow />
      <mesh geometry={g.ticks} material={m.painted} castShadow />
    </group>
  )
}
