import * as THREE from 'three'
import { merge, paint, rng } from './geo'
import { cached } from './props'
import { tone } from './tint'
import type { Gender } from '../state/profile'

/** Pure geometry builders for the player's head (03 §3.2-§3.4). Build/mount-time only, never per frame. */

export const HEAD_R = 0.2
export const HEAD_YS = 1.03
const SWEEP = 1
const deg = (d: number) => (d * Math.PI) / 180

/** Unit vector for polar angle theta (from +Y) and azimuth phi (0 = front +Z, towards +X). */
export function dirOf(theta: number, phi: number): THREE.Vector3 {
  return new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi))
}

/** Surface placement on the head: position plus an Euler (YXZ) whose +Z points out of the head. */
export function onHead(az: number, el: number, r: number): { pos: [number, number, number]; rot: THREE.Euler } {
  return {
    pos: [r * Math.sin(az) * Math.cos(el), r * Math.sin(el) * HEAD_YS, r * Math.cos(az) * Math.cos(el)],
    rot: new THREE.Euler(-el, az, 0, 'YXZ'),
  }
}

/** Unit sphere whose X/Z shrink towards the tip (+Y); root at y=-1 is wide. */
export function teardrop(seg = 12, rings = 9): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, rings)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const f = 1 - 0.5 * Math.pow((y + 1) / 2, 1.2)
    p.setX(i, p.getX(i) * f)
    p.setZ(i, p.getZ(i) * f)
  }
  g.computeVertexNormals()
  return g
}

const Y_AXIS = new THREE.Vector3(0, 1, 0)

interface TuftOpts {
  down?: number
  lift?: number
  flat?: number
}

/** Tuft builder shared by boy and girl hair; collects painted geometries. */
function tufts(out: THREE.BufferGeometry[], seg: number, rings: number) {
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()
  return (theta: number, phi: number, len: number, wid: number, sweep: number, color: string, o: TuftOpts = {}) => {
    const down = o.down ?? 1
    const lift = o.lift ?? 0.25
    const flat = o.flat ?? 0.85
    const n = dirOf(theta, phi)
    const tDown = new THREE.Vector3(Math.cos(theta) * Math.sin(phi), -Math.sin(theta), Math.cos(theta) * Math.cos(phi))
    const tAz = new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi))
    const d = tDown.multiplyScalar(down).addScaledVector(tAz, sweep * SWEEP).addScaledVector(n, lift).normalize()
    const anchor = n.clone().multiplyScalar(HEAD_R * 0.97)
    anchor.y *= HEAD_YS
    const center = anchor.addScaledVector(d, len * 0.5).addScaledVector(n, wid * 0.2)
    q.setFromUnitVectors(Y_AXIS, d)
    m.compose(center, q, s.set(wid, len * 0.5, wid * flat))
    const g = teardrop(seg, rings)
    g.applyMatrix4(m)
    out.push(paint(g, color))
  }
}

function buildBoyHair(base: string): THREE.BufferGeometry {
  const rand = rng(7)
  const parts: THREE.BufferGeometry[] = []
  const tones = [0.84, 0.93, 1, 1.09, 1.17, 1.26].map((k) => tone(base, k))
  const lights = [1.43, 1.57, 1.69].map((k) => tone(base, k))
  const pick = (a: string[]) => a[Math.floor(rand() * a.length) % a.length]
  const tuft = tufts(parts, 12, 9)
  const add = (th: number, ph: number, len: number, wid: number, sweep: number, down = 1, lift = 0.25, light = rand() < 0.18) =>
    tuft(th, ph, len, wid, sweep, light ? pick(lights) : pick(tones), { down, lift })

  const cap = new THREE.SphereGeometry(0.213, 36, 22, 0, Math.PI * 2, 0, deg(84))
  cap.scale(1, HEAD_YS, 1.02)
  cap.rotateX(-deg(30))
  parts.push(paint(cap, base))

  const rings = [
    { th: 52, n: 12, len: 0.1, wid: 0.06, sweep: 0.3, backOnly: false },
    { th: 70, n: 15, len: 0.11, wid: 0.058, sweep: 0.15, backOnly: false },
    { th: 88, n: 16, len: 0.11, wid: 0.056, sweep: 0.1, backOnly: false },
    { th: 104, n: 13, len: 0.1, wid: 0.05, sweep: 0.05, backOnly: true },
  ]
  for (const r of rings) {
    for (let i = 0; i < r.n; i++) {
      let phi = ((i + (rand() - 0.5) * 0.4) / r.n) * Math.PI * 2 - Math.PI
      const front = Math.abs(phi)
      if (r.th > 64 && front < deg(72)) continue
      if (r.th > 76 && front > deg(64) && front < deg(118)) continue
      if (r.backOnly && front < deg(105)) continue
      phi += (rand() - 0.5) * 0.1
      add(deg(r.th + (rand() - 0.5) * 6), phi, r.len * (0.85 + rand() * 0.35), r.wid * (0.9 + rand() * 0.25), r.sweep + (rand() - 0.5) * 0.3)
    }
  }

  for (let i = 0; i < 22; i++) {
    add(deg(6 + rand() * 30), rand() * Math.PI * 2, 0.09 + rand() * 0.05, 0.05 + rand() * 0.02, 0.7 + rand() * 0.4, 0.5, 0.45)
  }

  for (const sd of [-1, 1]) {
    add(deg(66), deg(sd * 78), 0.085, 0.05, 0, 1, 0.1)
    add(deg(56), deg(sd * 62), 0.1, 0.055, sd * 0.35, 1, 0.1)
    add(deg(78), deg(sd * 100), 0.07, 0.045, 0, 1, 0.1)
  }

  const fringe: [number, number, number, number, number][] = [
    [40, -64, 0.12, 0.05, 0.9],
    [38, -50, 0.13, 0.052, 0.95],
    [36, -34, 0.14, 0.054, 1.05],
    [36, -16, 0.15, 0.056, 1.15],
    [37, 2, 0.15, 0.056, 1.2],
    [38, 20, 0.14, 0.054, 1.0],
    [40, 38, 0.12, 0.05, 0.7],
    [44, 54, 0.1, 0.05, 0.45],
    [47, -30, 0.1, 0.05, 1.0],
    [46, -8, 0.1, 0.05, 1.1],
    [47, 14, 0.09, 0.05, 0.9],
    [50, 34, 0.085, 0.048, 0.5],
  ]
  for (const [th, ph, len, wid, sweep] of fringe) {
    add(deg(th), deg(ph), len, wid, sweep, 1, 0.3, rand() < (ph > -20 && ph < 20 ? 0.5 : 0.2))
  }

  add(deg(34), deg(-24), 0.2, 0.052, 1.6, 0.9, 0.3, true)
  return merge(parts)
}

function buildGirlHair(base: string): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const light = tone(base, 1.14)
  const dark = tone(base, 0.86)
  const tuft = tufts(parts, 16, 10)
  const add = (th: number, ph: number, len: number, wid: number, sweep: number, color: string, down = 1, lift = 0.3) =>
    tuft(deg(th), deg(ph), len, wid, sweep, color, { down, lift, flat: 0.55 })

  const cap = new THREE.SphereGeometry(0.215, 44, 30, 0, Math.PI * 2, 0, deg(92))
  cap.scale(1, HEAD_YS, 1.02)
  cap.rotateX(-deg(26))
  parts.push(paint(cap, base))

  const back = new THREE.SphereGeometry(1, 36, 24)
  back.scale(0.205, 0.2, 0.105)
  back.translate(0, -0.06, -0.085)
  parts.push(paint(back, dark))

  const fringe: [number, number, number, number, number][] = [
    [40, -66, 0.13, 0.085, 0.5],
    [37, -46, 0.15, 0.085, 0.75],
    [35, -26, 0.16, 0.085, 0.9],
    [35, -6, 0.165, 0.085, 1.0],
    [35, 14, 0.16, 0.085, 1.0],
    [37, 34, 0.15, 0.085, 0.85],
    [40, 54, 0.13, 0.085, 0.6],
  ]
  fringe.forEach(([th, ph, len, wid, sweep], i) => add(th, ph, len, wid, sweep, i % 2 ? light : base))
  add(34, -18, 0.2, 0.07, 1.5, light, 0.9, 0.3)
  for (const sd of [-1, 1]) add(66, sd * 80, 0.15, 0.06, 0, base, 1, 0.1)
  return merge(parts)
}

/** Merged, vertex-coloured hair, cached per gender+colour (deterministic layout from rng(7)). */
export function hairGeometry(gender: Gender, hair: string): THREE.BufferGeometry {
  return cached(`hair:${gender}:${hair.toLowerCase()}`, () => (gender === 'girl' ? buildGirlHair(hair) : buildBoyHair(hair)))
}

/** Open-smile shapes (03 §3.2), shared for the session. */
export function mouthShapes(): { mouth: THREE.ShapeGeometry; teeth: THREE.ShapeGeometry; tongue: THREE.ShapeGeometry } {
  return cached('char:mouth', () => {
    const W = 0.05
    const top = (x: number) => -0.004 + 0.008 * (x / W) * (x / W)
    const m = new THREE.Shape()
    m.moveTo(-W, top(-W))
    m.quadraticCurveTo(0, -0.012, W, top(W))
    m.bezierCurveTo(W * 0.85, -0.06, -W * 0.85, -0.06, -W, top(-W))
    const tw = 0.04
    const t = new THREE.Shape()
    t.moveTo(-tw, top(-tw) + 0.0006)
    t.quadraticCurveTo(0, -0.0071, tw, top(tw) + 0.0006)
    t.lineTo(tw - 0.004, top(tw) - 0.009)
    t.quadraticCurveTo(0, -0.0165, -tw + 0.004, top(tw) - 0.009)
    t.closePath()
    const tg = new THREE.Shape()
    tg.absellipse(0, -0.031, 0.02, 0.0095, 0, Math.PI * 2, false, 0)
    return {
      mouth: new THREE.ShapeGeometry(m, 24).translate(0, 0.02, 0),
      teeth: new THREE.ShapeGeometry(t, 16).translate(0, 0.02, 0),
      tongue: new THREE.ShapeGeometry(tg, 20).translate(0, 0.02, 0),
    }
  })
}
