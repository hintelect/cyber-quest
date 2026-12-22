import * as THREE from 'three'
import { paint, rbox, xf, type V3 } from './geo'
import { cached } from './props'

/** Fabric materials and strut helpers shared by the scams fair and the browsing harbour. */

export const clothMat = () =>
  cached('mat:cloth', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide, vertexColors: true }))

export const flagMat = () =>
  cached('mat:flag', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide }))

/** Painted copy of a geometry with alternating stripes by the triangle's angle (plane 'xz': around Y, 'xy': around Z). */
export function stripe(g: THREE.BufferGeometry, n: number, a: string, b: string, plane: 'xz' | 'xy' = 'xz') {
  const ng = g.index ? g.toNonIndexed() : g
  const pos = ng.attributes.position
  const out = new Float32Array(pos.count * 3)
  const ca = new THREE.Color(a)
  const cb = new THREE.Color(b)
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3
    const cv = plane === 'xz' ? (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3 : (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
    const k = Math.floor((Math.atan2(cx, cv) / (Math.PI * 2) + 0.5) * n) % 2
    const c = k ? cb : ca
    for (let j = 0; j < 3; j++) out.set([c.r, c.g, c.b], (i + j) * 3)
  }
  ng.setAttribute('color', new THREE.BufferAttribute(out, 3))
  return ng
}

/** Cylinder strut between two points. */
export function strut(a: V3, b: V3, r: number) {
  const va = new THREE.Vector3(...a)
  const vb = new THREE.Vector3(...b)
  const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 8)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()))
  const mid = va.add(vb).multiplyScalar(0.5)
  g.translate(mid.x, mid.y, mid.z)
  return g
}

// Painted-shorthand geometry builders (02b §0.1).
export const box = (w: number, h: number, d: number, p: V3, color: string, r = 0.03, r3: V3 = [0, 0, 0]) =>
  paint(xf(rbox(w, h, d, r, 1), p, r3), color)
export const sph = (r: number, p: V3, color: string, s: V3 | number = 1) =>
  paint(xf(new THREE.SphereGeometry(r, 14, 10), p, [0, 0, 0], s), color)
export const cylg = (r0: number, r1: number, h: number, p: V3, color: string, seg = 14) =>
  paint(xf(new THREE.CylinderGeometry(r0, r1, h, seg), p), color)
export const rod = (a: V3, b: V3, r: number, color: string) => paint(strut(a, b, r), color)
export const plane = (w: number, h: number, p: V3, color: string) => paint(xf(new THREE.PlaneGeometry(w, h), p), color)
