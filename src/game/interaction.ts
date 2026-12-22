import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { runtime } from './runtime'
import { isInputBlocked, useUI } from '../state/ui'
import { play } from '../audio/sfx'

export interface Interactable {
  id: string
  x: number
  z: number
  radius: number
  label: string
  onInteract: () => void
}

const registry = new Map<string, Interactable>()

export function registerInteractable(i: Interactable): () => void {
  registry.set(i.id, i)
  return () => {
    if (registry.get(i.id) === i) registry.delete(i.id)
  }
}

export const hasInteractable = (id: string): boolean => registry.has(id)

/** Register an interactable for the lifetime of the component. */
export function useInteractable(i: Interactable): void {
  const cb = useRef(i.onInteract)
  cb.current = i.onInteract
  useEffect(
    () => registerInteractable({ id: i.id, x: i.x, z: i.z, radius: i.radius, label: i.label, onInteract: () => cb.current() }),
    [i.id, i.x, i.z, i.radius, i.label],
  )
}

export function triggerInteract(): void {
  if (isInputBlocked()) return
  const n = useUI.getState().nearby
  if (n) {
    play('interact')
    registry.get(n.id)?.onInteract()
  }
}

const scan = { best: null as Interactable | null, bestD: Infinity, px: 0, pz: 0 }
const scanOne = (i: Interactable) => {
  const d = Math.hypot(i.x - scan.px, i.z - scan.pz)
  if (d <= i.radius && d < scan.bestD) {
    scan.best = i
    scan.bestD = d
  }
}

/** Finds the nearest interactable in range every frame; handles the E key. Mount inside <Canvas>. */
export function InteractionSystem(): null {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !e.repeat) triggerInteract()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  useFrame(() => {
    const p = runtime.player
    scan.best = null
    scan.bestD = Infinity
    scan.px = p.x
    scan.pz = p.z
    registry.forEach(scanOne)
    const best = scan.best as Interactable | null
    const cur = useUI.getState().nearby
    if (best) {
      if (!cur || cur.id !== best.id || cur.label !== best.label) {
        useUI.setState({ nearby: { id: best.id, label: best.label } })
      }
    } else if (cur) {
      useUI.setState({ nearby: null })
    }
  })
  return null
}
