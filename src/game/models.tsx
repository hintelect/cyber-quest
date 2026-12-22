import { useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { cached, type Placement } from './props'

/**
 * CC0 model library: Poly Haven props (metres) + the KayKit Rogue_Hooded NPC.
 * Files live in public/assets/models/<pack>/<file>.glb. `scale` is the default game scale; `pivot: 'center'` re-centres
 * sets that are authored off-origin. Credits: ASSET_CREDITS.md.
 */
type Pack = 'polyhaven' | 'characters'
interface Def {
  pack: Pack
  file: string
  /** default game scale (Poly Haven models are in metres) */
  scale: number
  /** re-centre on the bbox xz centre (sets of items / pieces authored off-origin) */
  pivot?: 'center'
}

const ph = (file: string, scale = 1, pivot?: 'center'): Def => ({ pack: 'polyhaven', file, scale, pivot })

export const MODELS = {
  streetLamp: ph('street_lamp_01', 1.05),
  bench: ph('painted_wooden_bench', 1.45),
  barrel: ph('wine_barrel_01', 1.2),
  crateA: ph('wooden_crate_01', 1.4),
  crateB: ph('wooden_crate_02', 1.4),
  chest: ph('treasure_chest', 1.5),
  lantern: ph('wooden_lantern_01', 1.6),
  planterBox: ph('planter_box_01', 1.6),
  clayPot: ph('planter_pot_clay', 2.4),
  pottedPlant: ph('potted_plant_02', 1.5),
  fern: ph('fern_02', 0.5, 'center'),
  gazania: ph('flower_gazania', 0.6, 'center'),
  ursinia: ph('flower_ursinia', 0.6, 'center'),
  empodium: ph('flower_empodium', 0.8, 'center'),
  firePit: ph('stone_fire_pit', 1.3, 'center'),
  pebbles: ph('sand_rocks_small_01', 0.6, 'center'),
  rocksA: ph('rock_moss_set_01', 0.4, 'center'),
  rocksB: ph('rock_moss_set_02', 0.4, 'center'),
  rogueHooded: { pack: 'characters', file: 'Rogue_Hooded', scale: 0.85 } as Def,
} satisfies Record<string, Def>

export type ModelKey = keyof typeof MODELS

export const modelUrl = (name: ModelKey) => `/assets/models/${MODELS[name].pack}/${MODELS[name].file}.glb`

/** Load a model (drei GLTFLoader with the Meshopt decoder enabled, no Draco). */
export function useModel(name: ModelKey) {
  const gltf = useGLTF(modelUrl(name), false, true)
  if (MODELS[name].pack === 'polyhaven') brighten(gltf.scene)
  return gltf
}

/** Photoreal Poly Haven textures read dark next to the stylized scene: lift albedo and reflections once per material. */
function brighten(scene: THREE.Object3D) {
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (!m || m.userData.bright) return
    m.userData.bright = true
    m.color.multiplyScalar(1.4)
    m.envMapIntensity = 1.5
  })
}

/** Fire-and-forget preload of a list of models (call at module level or before a scene mounts). */
export function preloadModels(names: ModelKey[]) {
  for (const n of names) useGLTF.preload(modelUrl(n), false, true)
}

function pivotOffset(scene: THREE.Object3D, pivot?: 'center') {
  if (!pivot) return new THREE.Vector3()
  const b = new THREE.Box3().setFromObject(scene)
  const c = b.getCenter(new THREE.Vector3())
  return new THREE.Vector3(-c.x, 0, -c.z)
}

function hasSkin(scene: THREE.Object3D) {
  let skinned = false
  scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned = true
  })
  return skinned
}

export function setShadows(root: THREE.Object3D, cast: boolean, receive: boolean) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh) {
      m.castShadow = cast
      m.receiveShadow = receive
    }
  })
}

/** A single cloned model. `scale` multiplies the model's default game scale. */
export function Model({
  name,
  position,
  rotation,
  scale = 1,
  castShadow = true,
  receiveShadow = true,
}: {
  name: ModelKey
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  const def = MODELS[name]
  const { scene } = useModel(name)
  const obj = useMemo(() => (hasSkin(scene) ? cloneSkinned(scene) : scene.clone(true)), [scene])
  const off = useMemo(() => pivotOffset(scene, def.pivot), [scene, def.pivot])
  useLayoutEffect(() => setShadows(obj, castShadow, receiveShadow), [obj, castShadow, receiveShadow])
  return (
    <group position={position} rotation={rotation} scale={def.scale * scale}>
      <primitive object={obj} position={off} />
    </group>
  )
}

interface Part {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  base: THREE.Matrix4
}

// Shared scratch objects: instance matrices are written synchronously, so one set serves every part.
const place = new THREE.Matrix4()
const out = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const p = new THREE.Vector3()
const s = new THREE.Vector3()

/**
 * Many copies of one model as InstancedMesh (one draw call per mesh in the model, all share the atlas material).
 * `items` are placements (x, y, z, rotY, s); s multiplies the model's default game scale.
 */
export function InstancedModel({
  name,
  items,
  castShadow = true,
  receiveShadow = true,
  colors,
}: {
  name: ModelKey
  items: Placement[]
  castShadow?: boolean
  receiveShadow?: boolean
  /** optional per-instance colour multipliers (cycled) */
  colors?: THREE.Color[]
}) {
  const def = MODELS[name]
  const { scene } = useModel(name)
  const parts = cached<Part[]>(`model-parts:${name}`, () => {
    scene.updateWorldMatrix(true, true)
    const off = pivotOffset(scene, def.pivot)
    const list: Part[] = []
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const base = new THREE.Matrix4().makeTranslation(off.x, off.y, off.z).multiply(m.matrixWorld)
      list.push({ geometry: m.geometry, material: m.material as THREE.Material, base })
    })
    return list
  })
  if (items.length === 0) return null
  return (
    <>
      {parts.map((part, i) => (
        <InstancedPart key={`${i}-${items.length}`} part={part} items={items} defScale={def.scale} castShadow={castShadow} receiveShadow={receiveShadow} colors={colors} />
      ))}
    </>
  )
}

function InstancedPart({
  part,
  items,
  defScale,
  castShadow,
  receiveShadow,
  colors,
}: {
  part: Part
  items: Placement[]
  defScale: number
  castShadow: boolean
  receiveShadow: boolean
  colors?: THREE.Color[]
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      q.setFromEuler(e.set(0, it.rotY ?? 0, 0))
      s.setScalar(defScale * (it.s ?? 1))
      place.compose(p.set(it.x, it.y ?? 0, it.z), q, s)
      out.multiplyMatrices(place, part.base)
      m.setMatrixAt(i, out)
      if (colors) m.setColorAt(i, colors[i % colors.length])
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items, defScale, part, colors])
  return (
    <instancedMesh ref={ref} args={[part.geometry, part.material, items.length]} castShadow={castShadow} receiveShadow={receiveShadow} frustumCulled={false} />
  )
}

/** Remap a texture's pixels through an HSL function (returns a new texture), e.g. to recolour a character's cloak. */
export function tintTexture(src: THREE.Texture, fn: (h: number, s: number, l: number) => [number, number, number]) {
  const img = src.image as CanvasImageSource & { width: number; height: number }
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, c.width, c.height)
  const col = new THREE.Color()
  const hsl = { h: 0, s: 0, l: 0 }
  const rgb = { r: 0, g: 0, b: 0 }
  for (let i = 0; i < data.data.length; i += 4) {
    col.setRGB(data.data[i] / 255, data.data[i + 1] / 255, data.data[i + 2] / 255, THREE.SRGBColorSpace)
    col.getHSL(hsl, THREE.SRGBColorSpace)
    const [h, sat, l] = fn(hsl.h, hsl.s, hsl.l)
    col.setHSL(h, sat, l, THREE.SRGBColorSpace)
    col.getRGB(rgb, THREE.SRGBColorSpace)
    data.data[i] = Math.round(rgb.r * 255)
    data.data[i + 1] = Math.round(rgb.g * 255)
    data.data[i + 2] = Math.round(rgb.b * 255)
  }
  ctx.putImageData(data, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.flipY = src.flipY
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = src.wrapS
  tex.wrapT = src.wrapT
  tex.anisotropy = 4
  return tex
}
