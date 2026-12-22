import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { SCENES, SCENE_DEFS } from './scenes/registry'
import { preloadAfter } from './scenes/preload'
import { MaterialsProvider } from './game/materials'
import { AdaptiveQuality, ClockKeeper, Lighting, PostFx, ShaderWarmup } from './game/SceneKit'
import { LoadingFlag, useLoading } from './state/loading'
import { useUI } from './state/ui'
import { useScreenSaver } from './state/screenSaver'
import { initAudio } from './audio'
import Hud from './ui/Hud'
import StartScreen from './ui/StartScreen'
import LoadErrorBoundary from './ui/LoadErrorBoundary'
import LoadingOverlay, { SceneMounted } from './ui/LoadingOverlay'
import ScreenSaver from './ui/idle/ScreenSaver'

// start fetching the first scene's code right away (in parallel with the vendor chunks and textures)
void SCENE_DEFS[useUI.getState().scene].load().catch(() => {})

export default function App() {
  const scene = useUI((s) => s.scene)
  const sceneNonce = useUI((s) => s.sceneNonce)
  // the 3D scene stops while the idle screen saver fully covers it
  const covering = useScreenSaver((s) => s.phase === 'on')
  const ready = useLoading((s) => s.started && s.pending === 0)
  // once the current scene is on screen, warm up the next likely scene
  useEffect(() => {
    if (ready) preloadAfter(scene)
  }, [ready, scene])
  useEffect(() => initAudio(), [])
  const Scene = SCENES[scene]
  return (
    <div className="fixed inset-0">
      <LoadErrorBoundary>
        <Canvas
          frameloop={covering ? 'never' : 'always'}
          shadows="percentage"
          dpr={[1, 1.75]}
          camera={{ fov: 52, near: 0.3, far: 600, position: [0, 2.5, 5.6] }}
          gl={{ antialias: false, toneMapping: NoToneMapping, powerPreference: 'high-performance' }}
        >
          <ClockKeeper />
          <AdaptiveQuality />
          <Suspense fallback={<LoadingFlag />}>
            <MaterialsProvider>
              <Lighting />
              <Suspense fallback={<LoadingFlag />}>
                <Scene key={`scene:${scene}:${sceneNonce}`} />
                <SceneMounted key={`mounted:${scene}:${sceneNonce}`} />
                <ShaderWarmup key={`warm:${scene}:${sceneNonce}`} />
              </Suspense>
              <PostFx />
            </MaterialsProvider>
          </Suspense>
        </Canvas>
      </LoadErrorBoundary>
      <Hud />
      <StartScreen />
      {/* host for the hero-picker canvas: above the StartScreen (60), below the loading overlay (90) */}
      <div id="hero-canvas-host" className="pointer-events-none fixed inset-0 z-[70]" />
      <LoadingOverlay />
      <ScreenSaver />
    </div>
  )
}
