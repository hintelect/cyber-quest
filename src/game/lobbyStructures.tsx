import * as THREE from 'three'
import { boxUV, extrudeUp, merge, paint, polar, rbox, rng, sectorShape, xf } from './geo'
import { cached } from './props'
import { UVS, useMats } from './materials'
import { shieldShape } from './shapes'
import { BannerPole } from './structures'
import { arcPoint, WALL_RADIUS } from '../data/layout'

const rad = (d: number) => (d * Math.PI) / 180

// ---------------------------------------------------------------- plaza

const PLAZA_TOP = 0.1
const SECTOR_DEG = 92
const SECTOR_R = 15.65
const STEP_R = 16.15
const PLATFORM_TOP = 0.28
const STEP_TOP = 0.19

function plazaShape() {
  const s = new THREE.Shape()
  const th = (aDeg: number) => rad(90 - aDeg)
  const [sx, sy] = polar(rad(-SECTOR_DEG), SECTOR_R)
  s.moveTo(sx, sy)
  s.absarc(0, 0, SECTOR_R, th(-SECTOR_DEG), th(SECTOR_DEG), true)
  const [ex, ey] = polar(rad(SECTOR_DEG), 12)
  s.lineTo(ex, ey)
  s.absarc(0, 0, 12, th(SECTOR_DEG), th(360 - SECTOR_DEG), true)
  s.closePath()
  return s
}

function discShape(r: number) {
  const s = new THREE.Shape()
  s.absarc(0, 0, r, 0, Math.PI * 2, false)
  return s
}

function ringShape(r0: number, r1: number) {
  const s = discShape(r1)
  const h = new THREE.Path()
  h.absarc(0, 0, r0, 0, Math.PI * 2, true)
  s.holes.push(h)
  return s
}

function shieldLayer(scale: number, thick: number, y: number, uvScale: number) {
  const g = extrudeUp(shieldShape(), thick, Math.min(0.02, thick / 3), uvScale)
  xf(g, [0, y, 0], [0, 0, 0], [scale, 1, scale])
  return boxUV(g, uvScale)
}

function layer(shape: THREE.Shape, thick: number, y: number, uvScale: number) {
  return xf(extrudeUp(shape, thick, Math.min(0.015, thick / 3), uvScale), [0, y, 0])
}

function buildPlaza() {
  const rand = rng(3)
  const slab = extrudeUp(plazaShape(), PLAZA_TOP, 0.03, UVS.paving)
  const curb: THREE.BufferGeometry[] = []
  const a0 = SECTOR_DEG + 3
  const a1 = 360 - SECTOR_DEG - 3
  const n = 44
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n)
    const b = rbox(1.05, 0.26, 0.55, 0.06, 2)
    boxUV(b, UVS.wall, rand() * 4, rand() * 4)
    paint(b, '#ffffff', 0.1, rand)
    const [x, y] = polar(a, 12.32)
    xf(b, [x, 0.13, -y], [0, -a, 0])
    curb.push(b)
  }
  const stepA = extrudeUp(sectorShape(SECTOR_R - 0.05, STEP_R, rad(-86), rad(86), 80), STEP_TOP, 0.03, UVS.slab)
  const platform = extrudeUp(sectorShape(STEP_R - 0.05, 17.98, rad(-86), rad(86), 80), PLATFORM_TOP, 0.03, UVS.slab)
  const trim = extrudeUp(sectorShape(SECTOR_R - 0.28, SECTOR_R - 0.03, rad(-86), rad(86), 80), 0.115, 0.02, UVS.slab)
  const stoneBits = merge([stepA, platform, trim])
  const dark = merge([layer(discShape(4.9), 0.03, PLAZA_TOP, UVS.slab), shieldLayer(4.0, 0.05, PLAZA_TOP + 0.03, UVS.slab)])
  const light = merge([
    layer(ringShape(4.55, 4.9), 0.055, PLAZA_TOP + 0.03, UVS.slab),
    layer(ringShape(3.95, 4.12), 0.055, PLAZA_TOP + 0.03, UVS.slab),
    shieldLayer(3.5, 0.075, PLAZA_TOP + 0.03, UVS.slab),
    layer(ringShape(10.12, 10.34), 0.02, PLAZA_TOP, UVS.slab),
  ])
  const emblem = shieldLayer(2.1, 0.095, PLAZA_TOP + 0.03, UVS.slab)
  return { slab, curb: merge(curb), stoneBits, dark, light, emblem }
}

export function Plaza() {
  const m = useMats()
  const g = cached('lobby:plaza', buildPlaza)
  return (
    <group>
      <mesh geometry={g.slab} material={m.paving} receiveShadow />
      <mesh geometry={g.curb} material={m.stone} castShadow receiveShadow />
      <mesh geometry={g.stoneBits} material={m.slateLight} castShadow receiveShadow />
      <mesh geometry={g.dark} material={m.slate} receiveShadow />
      <mesh geometry={g.light} material={m.slateLight} receiveShadow />
      <mesh geometry={g.emblem} material={m.slateDark} receiveShadow />
    </group>
  )
}

// ---------------------------------------------------------------- wall

const WALL_STEP = 2.9
const WALL_SEG_LEN = ((2 * Math.PI * WALL_RADIUS * WALL_STEP) / 360) * 1.02
const WALL_SEGMENTS = 56

function buildWall() {
  const rand = rng(21)
  const parts: THREE.BufferGeometry[] = []
  const h = 3.2
  const place = (g: THREE.BufferGeometry, a: number, r: number, lx: number, y: number) => {
    const p = arcPoint(a, r)
    const c = Math.cos(p.rotY)
    const s = Math.sin(p.rotY)
    xf(g, [p.x + lx * c, y, p.z - lx * s], [0, p.rotY, 0])
    parts.push(g)
  }
  for (let i = 0; i < WALL_SEGMENTS; i++) {
    const a = -79.75 + WALL_STEP * i
    const body = rbox(WALL_SEG_LEN, h, 1.2, 0.07, 2)
    boxUV(body, UVS.wall, rand() * 5, rand() * 5)
    paint(body, '#ffffff', 0.1, rand)
    place(body, a, WALL_RADIUS, 0, h / 2)
    const cap = rbox(WALL_SEG_LEN + 0.03, 0.24, 1.5, 0.06, 2)
    boxUV(cap, UVS.wall, rand() * 5, rand() * 5)
    paint(cap, '#fff8ee', 0.06, rand)
    place(cap, a, WALL_RADIUS, 0, h + 0.12)
    for (const sd of [-1, 1]) {
      const mer = rbox(0.95, 0.78, 0.85, 0.07, 2)
      boxUV(mer, UVS.wall, rand() * 5, rand() * 5)
      paint(mer, '#ffffff', 0.08, rand)
      place(mer, a, WALL_RADIUS, (sd * WALL_SEG_LEN) / 4, h + 0.24 + 0.39)
    }
  }
  for (const a of [-84, 84]) {
    const pil = rbox(1.7, 4.8, 1.7, 0.1, 2)
    boxUV(pil, UVS.wall, rand() * 5, rand() * 5)
    paint(pil, '#f4efe8')
    place(pil, a, WALL_RADIUS - 0.2, 0, 2.4)
    const cap = rbox(2.1, 0.3, 2.1, 0.07, 2)
    boxUV(cap, UVS.wall, 1, 1)
    paint(cap, '#fff8ee')
    place(cap, a, WALL_RADIUS - 0.2, 0, 4.95)
    const top = rbox(1.3, 0.5, 1.3, 0.1, 2)
    boxUV(top, UVS.wall, 2, 1)
    paint(top, '#ffffff')
    place(top, a, WALL_RADIUS - 0.2, 0, 5.35)
  }
  return merge(parts)
}

export function Wall() {
  const m = useMats()
  return <mesh geometry={cached('lobby:wall', buildWall)} material={m.stone} castShadow receiveShadow />
}

/** Tall blue shield banners on poles just behind the wall, rising above the portal row. */
export function WallBanners() {
  return (
    <>
      {[-20, 0, 20].map((a) => {
        const p = arcPoint(a, WALL_RADIUS + 1.2)
        return (
          <group key={a} position={[p.x, 0, p.z]} rotation={[0, p.rotY, 0]}>
            <BannerPole />
          </group>
        )
      })}
    </>
  )
}
