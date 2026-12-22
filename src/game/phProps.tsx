import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { InstancedModel, MODELS, Model, preloadModels, useModel, type ModelKey } from './models'
import { Instanced, cached, type Placement } from './props'
import type { DecorItem, Planter, PlanterPlant } from '../data/phDecor'

/** Poly Haven (CC0) props: street lamps, benches, planters, barrels/crates, lanterns, mossy rocks. */

/** Preload only the models a scene uses (call at the top of the scene component). */
export function usePhPreload(keys: ModelKey[]) {
  preloadModels(keys)
}

// ---------------------------------------------------------------- street lamp (glass lit warm for the bloom pass)

const GLOW = new THREE.Color('#ffb454')

function useLampGlass() {
  const { scene } = useModel('streetLamp')
  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const mat = m.material as THREE.MeshStandardMaterial
      if (mat.userData.lit) return
      mat.userData.lit = true
      if (/glass/.test(mat.name)) {
        mat.color.set('#ffe2a8')
        mat.emissive = GLOW.clone()
        mat.emissiveIntensity = 1.6
        mat.metalness = 0
        mat.roughness = 0.4
        mat.toneMapped = false
        mat.needsUpdate = true
      } else if (/bulb/.test(mat.name)) {
        mat.emissive = new THREE.Color('#fff3d0')
        mat.emissiveIntensity = 3
        mat.toneMapped = false
        mat.needsUpdate = true
      }
    })
  }, [scene])
}

/** Victorian street lamp (4 m). Standing on the ground at `position`. */
export function PhLamp({ position }: { position: [number, number, number] }) {
  useLampGlass()
  return <Model name="streetLamp" position={position} />
}

// ---------------------------------------------------------------- bench

export function PhBench({ x, z, rotY: rot }: { x: number; z: number; rotY?: number }) {
  const rotY = rot ?? Math.atan2(-x, -z) // default: face the plaza centre
  return <Model name="bench" position={[x, 0.1, z]} rotation={[0, rotY, 0]} />
}

// ---------------------------------------------------------------- decor (instanced per model)

const lanternGlowGeo = () => cached('ph:lantern-glow-geo', () => new THREE.SphereGeometry(0.07, 10, 8))
const lanternGlowMat = () =>
  cached('ph:lantern-glow-mat', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb454').multiplyScalar(2.6), toneMapped: false }))

/** Instanced decorative props (barrels, crates, chest, pots, lanterns, rocks). */
export function PhDecor({ items }: { items: DecorItem[] }) {
  const groups = useMemo(() => {
    const g = new Map<ModelKey, Placement[]>()
    items.forEach((p) => {
      if (!g.has(p.name)) g.set(p.name, [])
      g.get(p.name)!.push({ x: p.x, y: p.y, z: p.z, rotY: p.rotY, s: p.s })
    })
    return [...g.entries()]
  }, [items])
  const lanterns = items.filter((i) => i.name === 'lantern')
  const lanternGlow = useMemo<Placement[]>(
    () => lanterns.map((l) => ({ x: l.x, y: (l.y ?? 0) + 0.3 * MODELS.lantern.scale * (l.s ?? 1), z: l.z })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items],
  )
  const pits = items.filter((i) => i.name === 'firePit')
  return (
    <>
      {groups.map(([k, its]) => (
        <InstancedModel key={k} name={k} items={its} castShadow={!/^(rocks|fern|gazania|ursinia|empodium|pebbles)/.test(k)} />
      ))}
      {/* a warm glow inside every lantern (bloom) */}
      {lanterns.length > 0 && <Instanced geometry={lanternGlowGeo()} material={lanternGlowMat()} items={lanternGlow} castShadow={false} receiveShadow={false} />}
      {/* fire pits: soft emissive flames */}
      {pits.map((p, i) => (
        <group key={i} position={[p.x, p.y ?? 0, p.z]} scale={p.s ?? 1}>
          <mesh position={[0, 0.34, 0]}>
            <coneGeometry args={[0.28, 0.75, 10]} />
            <meshBasicMaterial color={new THREE.Color('#ff8a2a').multiplyScalar(2.2)} toneMapped={false} transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <coneGeometry args={[0.15, 0.5, 8]} />
            <meshBasicMaterial color={new THREE.Color('#ffe08a').multiplyScalar(2.6)} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  )
}

/** Planter boxes with ferns / gazanias on top. */
export function PhPlanters({ items, y = 0 }: { items: Planter[]; y?: number }) {
  const { boxes, plants } = useMemo(() => {
    const boxes: Placement[] = []
    const plants: Record<string, Placement[]> = { fern: [], gazania: [], ursinia: [], empodium: [] }
    items.forEach(([x, z, rotY, plant], i) => {
      boxes.push({ x, y, z, rotY })
      plants[plant].push({ x, y: y + 0.52, z, rotY: rotY + (i % 2) * Math.PI, s: plant === 'fern' ? 1.5 : plant === 'empodium' ? 1.4 : 1.55 })
    })
    return { boxes, plants }
  }, [items, y])
  return (
    <>
      <InstancedModel name="planterBox" items={boxes} />
      {(Object.keys(plants) as PlanterPlant[]).map((k) => (plants[k].length ? <InstancedModel key={k} name={k} items={plants[k]} castShadow={false} /> : null))}
    </>
  )
}
