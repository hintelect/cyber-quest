import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Small procedural-geometry toolkit: bevelled boxes, world-scale UVs, vertex painting, merging. */

export type V3 = [number, number, number]

export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Bevelled box (RoundedBoxGeometry). */
export function rbox(w: number, h: number, d: number, r = 0.04, seg = 2) {
  const rr = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
  return new RoundedBoxGeometry(w, h, d, seg, rr)
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()

/** Apply position / euler rotation / scale to a geometry (in place) and return it. */
export function xf(g: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1) {
  _p.set(...p)
  _q.setFromEuler(_e.set(r[0], r[1], r[2]))
  if (typeof s === 'number') _s.set(s, s, s)
  else _s.set(...s)
  _m.compose(_p, _q, _s)
  g.applyMatrix4(_m)
  return g
}

/** Box-projected UVs in the geometry's current space (1 uv unit == `scale` metres). */
export function boxUV(g: THREE.BufferGeometry, scale: number, ox = 0, oy = 0) {
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i))
    const ay = Math.abs(nor.getY(i))
    const az = Math.abs(nor.getZ(i))
    let u: number
    let v: number
    if (ay >= ax && ay >= az) {
      u = pos.getX(i)
      v = pos.getZ(i)
    } else if (ax >= az) {
      u = pos.getZ(i)
      v = pos.getY(i)
    } else {
      u = pos.getX(i)
      v = pos.getY(i)
    }
    uv[i * 2] = u / scale + ox
    uv[i * 2 + 1] = v / scale + oy
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

/** Multiply existing UVs (for cylinders / cones whose uv spans 0..1 around the shape). */
export function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  return g
}

/** Flat vertex colour with optional per-geometry brightness jitter. */
export function paint(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, jitter = 0, rand?: () => number) {
  const c = new THREE.Color(color)
  if (jitter && rand) {
    const k = 1 + (rand() - 0.5) * 2 * jitter
    c.multiplyScalar(k)
  }
  const n = g.attributes.position.count
  const a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r
    a[i * 3 + 1] = c.g
    a[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}

/** Per-vertex colour function. */
export function paintFn(
  g: THREE.BufferGeometry,
  fn: (x: number, y: number, z: number, nx: number, ny: number, nz: number, out: THREE.Color) => void,
) {
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const a = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), c)
    a[i * 3] = c.r
    a[i * 3 + 1] = c.g
    a[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}

/** Merge geometries (position/normal/uv/color only) into one. */
export function merge(list: THREE.BufferGeometry[]) {
  const prepared = list.map((src) => {
    const g = src.index ? src.toNonIndexed() : src
    const n = g.attributes.position.count
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k)
    }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
    if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3))
    return g
  })
  const out = mergeGeometries(prepared, false)!
  out.computeBoundingSphere()
  out.computeBoundingBox()
  return out
}

/** Map a compass-style angle (rad, 0 = -Z, positive towards +X) to the Shape plane (rotated -90deg about X later). */
export function polar(a: number, r: number): [number, number] {
  return [Math.sin(a) * r, Math.cos(a) * r]
}

/** Annular sector in the plane. Angles in rad, 0 = -Z, positive towards +X. */
export function sectorShape(r0: number, r1: number, a0: number, a1: number, steps = 48) {
  const s = new THREE.Shape()
  const [x0, y0] = polar(a0, r1)
  s.moveTo(x0, y0)
  for (let i = 1; i <= steps; i++) {
    const [x, y] = polar(a0 + ((a1 - a0) * i) / steps, r1)
    s.lineTo(x, y)
  }
  for (let i = steps; i >= 0; i--) {
    const [x, y] = polar(a0 + ((a1 - a0) * i) / steps, r0)
    s.lineTo(x, y)
  }
  s.closePath()
  return s
}

/** Extrude a flat shape (defined with polar()) upward: base y = 0, top y = height, small bevel. World-scale UVs. */
export function extrudeUp(shape: THREE.Shape, height: number, bevel = 0.04, uvScale = 3, uvOff: [number, number] = [0, 0]) {
  const b = Math.min(bevel, height / 2 - 0.001)
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, height - 2 * b),
    bevelEnabled: b > 0.002,
    bevelSegments: 2,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 24,
  })
  // shape (x, y, z) -> world (x, z, -y): world z = -shape y
  g.rotateX(-Math.PI / 2)
  g.translate(0, b, 0)
  g.computeVertexNormals()
  return boxUV(g, uvScale, uvOff[0], uvOff[1])
}

/** Extruded outline in local XY (depth along +Z), keeping its own scale; box UVs. */
export function extrudeXY(shape: THREE.Shape, depth: number, bevel = 0.03, uvScale = 3, uvOff: [number, number] = [0, 0], curveSegments = 16) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments,
  })
  g.translate(0, 0, -depth / 2)
  return boxUV(g, uvScale, uvOff[0], uvOff[1])
}

/**
 * Flat path strip in the XZ plane at height `y`. `pts` are [x, z] centre-line points; `w` is the full width.
 * Half-width wobbles `1 + 0.05 sin(0.8 i + seed)`, per-vertex brightness is 0.92-1.08, UV = xz / uvScale.
 */
export function ribbon(pts: [number, number][], w: number, y: number, color: THREE.ColorRepresentation, uvScale: number, seed: number) {
  const n = pts.length
  const pos = new Float32Array(n * 2 * 3)
  const nor = new Float32Array(n * 2 * 3)
  const uv = new Float32Array(n * 2 * 2)
  const col = new Float32Array(n * 2 * 3)
  const base = new THREE.Color(color)
  const rand = rng(seed + 1)
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    let dx = b[0] - a[0]
    let dz = b[1] - a[1]
    const len = Math.hypot(dx, dz) || 1
    dx /= len
    dz /= len
    const hw = (w / 2) * (1 + 0.05 * Math.sin(0.8 * i + seed))
    const [x, z] = pts[i]
    for (let side = 0; side < 2; side++) {
      const k = side === 0 ? -1 : 1
      const px = x - dz * hw * k
      const pz = z + dx * hw * k
      const v = i * 2 + side
      pos.set([px, y, pz], v * 3)
      nor.set([0, 1, 0], v * 3)
      uv.set([px / uvScale, pz / uvScale], v * 2)
      const br = 0.92 + rand() * 0.16
      col.set([base.r * br, base.g * br, base.b * br], v * 3)
    }
  }
  const index: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const l0 = i * 2
    const r0 = l0 + 1
    const l1 = l0 + 2
    const r1 = l0 + 3
    index.push(l0, r0, l1, r0, r1, l1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}
