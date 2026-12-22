import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Shared stylized-PBR material library (Poly Haven CC0 textures, tinted warm and bright).
 * All textures use repeat 1: geometries are UV-mapped in world metres (see geo.ts boxUV) and the
 * constants below say how many metres one texture tile spans.
 */
export const UVS = {
  paving: 6, // patterned_paving_02: ~9 stones per tile -> stones ~0.65 m
  slab: 3.4, // rectangular_paving
  wall: 3.4, // castle_wall_varriation: course ~0.35 m
  grass: 3.2,
  wood: 1.5,
  roof: 2.0,
  bark: 0.9,
}

const BASE = '/assets/textures'
type TexName = 'patterned_paving_02' | 'rectangular_paving' | 'castle_wall_varriation' | 'leafy_grass' | 'brown_planks_05' | 'roof_slates_02'
const TEX: { name: TexName; res: '1k' | '2k' }[] = [
  { name: 'patterned_paving_02', res: '2k' },
  { name: 'rectangular_paving', res: '1k' },
  { name: 'castle_wall_varriation', res: '1k' },
  { name: 'leafy_grass', res: '1k' },
  { name: 'brown_planks_05', res: '1k' },
  { name: 'roof_slates_02', res: '1k' },
]
export const TEX_URLS = TEX.flatMap(({ name, res }) => [
  `${BASE}/${name}/${name}_diff_${res}.webp`,
  `${BASE}/${name}/${name}_nor_gl_${res}.webp`,
  `${BASE}/${name}/${name}_arm_${res}.webp`,
])

export interface PbrSet {
  d: THREE.Texture
  n: THREE.Texture
  a: THREE.Texture
}

function configure(tex: THREE.Texture[], anisotropy: number): Record<TexName, PbrSet> {
  const out = {} as Record<TexName, PbrSet>
  tex.forEach((t, i) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = anisotropy
    t.colorSpace = i % 3 === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
  })
  TEX.forEach(({ name }, i) => {
    out[name] = { d: tex[i * 3], n: tex[i * 3 + 1], a: tex[i * 3 + 2] }
  })
  return out
}

export interface PbrOpts {
  color: THREE.ColorRepresentation
  gain?: number
  normal?: number
  vertexColors?: boolean
  side?: THREE.Side
  envMapIntensity?: number
}

export function pbr(set: PbrSet, o: PbrOpts) {
  const color = new THREE.Color(o.color).multiplyScalar(o.gain ?? 1)
  return new THREE.MeshStandardMaterial({
    map: set.d,
    normalMap: set.n,
    normalScale: new THREE.Vector2(o.normal ?? 0.8, o.normal ?? 0.8),
    aoMap: set.a,
    roughnessMap: set.a,
    metalnessMap: set.a,
    roughness: 1,
    metalness: 0,
    color,
    vertexColors: o.vertexColors ?? false,
    side: o.side ?? THREE.FrontSide,
    envMapIntensity: o.envMapIntensity ?? 1,
  })
}

/** Large-scale colour variation in world space so surfaces don't look uniform / tiled. */
export function addVariation(
  m: THREE.Material,
  key: string,
  o: { scale: number; amount: number; tint?: [number, number, number] },
) {
  const tint = o.tint ?? [1, 1, 1]
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWp;
float vh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(vh(i), vh(i+vec2(1.0,0.0)), f.x), mix(vh(i+vec2(0.0,1.0)), vh(i+vec2(1.0,1.0)), f.x), f.y);
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec2 q = vWp.xz * ${o.scale.toFixed(4)} + vWp.y * 0.37;
  float n = vn(q) * 0.6 + vn(q * 2.7 + 11.0) * 0.4;
  diffuseColor.rgb *= mix(vec3(1.0), vec3(${tint[0].toFixed(3)}, ${tint[1].toFixed(3)}, ${tint[2].toFixed(3)}), n) * (1.0 + ${o.amount.toFixed(3)} * (n - 0.5));
}`,
      )
  }
  m.customProgramCacheKey = () => key
}

function buildMaterials(t: Record<TexName, PbrSet>) {
  const paving = pbr(t.patterned_paving_02, { color: '#ebd2c0', gain: 2.75, normal: 0.9 })
  addVariation(paving, 'paving', { scale: 0.09, amount: 0.22, tint: [1.08, 0.95, 0.9] })

  const slate = pbr(t.rectangular_paving, { color: '#8ea0d0', gain: 3.4, normal: 0.8 })
  const slateLight = pbr(t.rectangular_paving, { color: '#f2e6d6', gain: 3.8, normal: 0.8 })

  const slateDark = pbr(t.rectangular_paving, { color: '#566090', gain: 3.0, normal: 0.8 })

  const stone = pbr(t.castle_wall_varriation, { color: '#e4dfd8', gain: 4.8, normal: 0.9, vertexColors: true })
  addVariation(stone, 'stone', { scale: 0.18, amount: 0.12 })

  const grass = pbr(t.leafy_grass, { color: '#5dd22a', gain: 2.6, normal: 0.7 })
  addVariation(grass, 'grass', { scale: 0.055, amount: 0.35, tint: [1.3, 1.15, 0.55] })

  const wood = pbr(t.brown_planks_05, { color: '#e08a3c', gain: 3.2, normal: 0.8, vertexColors: true })
  const woodDark = pbr(t.brown_planks_05, { color: '#8f5a2c', gain: 2.6, normal: 0.8, vertexColors: true })
  const bark = pbr(t.brown_planks_05, { color: '#8a5a34', gain: 2.2, normal: 1, vertexColors: true })

  const roofBlue = pbr(t.roof_slates_02, { color: '#3f78ee', gain: 3.4, normal: 0.9, vertexColors: true })
  const roofClay = pbr(t.roof_slates_02, { color: '#e2663a', gain: 3.4, normal: 0.9, vertexColors: true })

  const plaster = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0, vertexColors: true })
  addVariation(plaster, 'plaster', { scale: 0.35, amount: 0.1 })

  const iron = new THREE.MeshStandardMaterial({ color: '#2e3445', roughness: 0.42, metalness: 0.55 })
  const brass = new THREE.MeshStandardMaterial({ color: '#e0a83e', roughness: 0.35, metalness: 0.7 })
  const glow = new THREE.MeshStandardMaterial({
    color: '#ffd58a',
    emissive: '#ffb347',
    emissiveIntensity: 3,
    roughness: 0.4,
    toneMapped: false,
  })
  const emblem = new THREE.MeshStandardMaterial({ color: '#e3efff', emissive: '#7fb4ff', emissiveIntensity: 0.45, roughness: 0.5, metalness: 0.1 })
  const windowDark = new THREE.MeshStandardMaterial({ color: '#27324f', roughness: 0.25, metalness: 0.2 })
  const windowLit = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb347', emissiveIntensity: 1.4, roughness: 0.4 })
  const cloth = new THREE.MeshStandardMaterial({ color: '#2b6bff', roughness: 0.75, side: THREE.DoubleSide, vertexColors: true })
  const foliage = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0, vertexColors: true })
  const painted = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0, vertexColors: true })

  return {
    paving, slate, slateDark, slateLight, stone, grass, wood, woodDark, bark, roofBlue, roofClay,
    plaster, iron, brass, glow, windowDark, windowLit, emblem, cloth, foliage, painted,
  }
}

export type Mats = ReturnType<typeof buildMaterials>
const Ctx = createContext<Mats | null>(null)

export function MaterialsProvider({ children }: { children: ReactNode }) {
  const tex = useTexture(TEX_URLS)
  const gl = useThree((s) => s.gl)
  // Built once for the app lifetime and never disposed. Textures are uploaded now, while the loader is still up.
  const mats = useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
    const sets = configure(tex, aniso)
    for (const t of tex) gl.initTexture(t)
    return buildMaterials(sets)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <Ctx.Provider value={mats}>{children}</Ctx.Provider>
}

export function useMats() {
  const m = useContext(Ctx)
  if (!m) throw new Error('useMats must be used inside <MaterialsProvider>')
  return m
}
