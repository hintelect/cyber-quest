import { Suspense, lazy, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import CameraController from '../game/CameraController'
import { createCameraRig } from '../game/cameraRig'
import { InteractionSystem, useInteractable } from '../game/interaction'
import Player from '../game/Player'
import { GrassField } from '../game/props'
import { Ground } from '../game/structures'
import type { World } from '../data/layout'

const KitPreview = import.meta.env.DEV ? lazy(() => import('./KitPreview')) : null

const showKit = import.meta.env.DEV && new URLSearchParams(window.location.search).get('kit') === '1'

export default function PlaceholderScene({ world, label }: { world: World; label: string }) {
  const rig = useMemo(() => createCameraRig(), [])
  const player = useRef<THREE.Group>(null)

  useInteractable({
    id: 'placeholder',
    x: 0,
    z: -4,
    radius: 2.5,
    label,
    onInteract: () => console.info('[placeholder]', label),
  })

  return (
    <>
      <Ground />
      <GrassField />
      {showKit && KitPreview && (
        <Suspense fallback={null}>
          <KitPreview />
        </Suspense>
      )}
      <InteractionSystem />
      <Player ref={player} rig={rig} world={world} />
      <CameraController target={player} rig={rig} world={world} />
    </>
  )
}
