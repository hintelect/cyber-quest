import { useCallback, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, PerformanceMonitor, useTexture } from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { create } from 'zustand'
import { useUI } from '../state/ui'
import { useInput } from '../state/input'
import { keepElapsed } from '../state/clockKeep.mjs'

/** Lighting + sky + post-processing shared by every scene (mounted once in App so scene switches don't reload them). */
const SUN: [number, number, number] = [22, 32, 14]
const HDRI_1K = '/assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr'
/** Visible sky: 2k LDR equirect (sRGB JPEG of radiance / SKY_SCALE, made by scripts/optimize-textures.mjs). */
const SKY_URL = '/assets/hdri/kloofendal_48d_partly_cloudy_puresky_2k.jpg'
const SKY_SCALE = 4
const SKY_ROT = new THREE.Euler(0, 2.2, 0)
/** Stage 6 (the castle courtyard) is lit by a low, warm golden-hour sun. */
const SUN_GOLDEN: [number, number, number] = [26, 22, 12]

/** Sets the sky texture as the scene background (kept apart from the 1k HDRI that only lights the scene). */
function SkyBackground() {
  const tex = useTexture(SKY_URL)
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    tex.mapping = THREE.EquirectangularReflectionMapping
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    scene.background = tex
    scene.backgroundIntensity = SKY_SCALE
    scene.backgroundRotation.copy(SKY_ROT)
    return () => {
      if (scene.background === tex) scene.background = null
    }
  }, [tex, scene])
  return null
}

export function Lighting() {
  const golden = useUI((s) => s.scene === 'final')
  return (
    <>
      <fog attach="fog" args={[golden ? '#f2d3a6' : '#c4def2', 120, 400]} />
      {/* image-based lighting from the 1k HDRI; the visible sky is the 2k LDR JPEG */}
      {/* drei writes its default background props to the scene, so the sky's intensity/rotation are repeated here */}
      <Environment files={HDRI_1K} environmentIntensity={golden ? 0.7 : 0.85} environmentRotation={SKY_ROT} backgroundIntensity={SKY_SCALE} backgroundRotation={SKY_ROT} />
      <SkyBackground />
      <directionalLight
        position={golden ? SUN_GOLDEN : SUN}
        intensity={golden ? 3.0 : 2.6}
        color={golden ? '#ffb25e' : '#fff0d2'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
        shadow-radius={4}
      />
      {golden && <hemisphereLight args={['#ffd9a8', '#b9803f', 0.55]} />}
    </>
  )
}

/** Quality flags read by PostFx; written by AdaptiveQuality. */
export const useQuality = create<{ ao: boolean }>(() => ({ ao: true }))

export function PostFx() {
  const ao = useQuality((s) => s.ao)
  return (
    <EffectComposer multisampling={0}>
      {ao ? <N8AO aoRadius={1.6} distanceFalloff={1} intensity={1.6} quality="medium" halfRes /> : <></>}
      <Bloom intensity={0.9} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur radius={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  )
}

/** Quality steps, best first: dpr ceiling and whether AO runs. */
const STEPS = [
  { dpr: 1.75, ao: true },
  { dpr: 1.25, ao: true },
  { dpr: 1, ao: false },
] as const

/** Steps quality down (never back up) when the frame rate stays low. Touch devices start at step 2. */
export function AdaptiveQuality() {
  const setDpr = useThree((s) => s.setDpr)
  const step = useRef(0)

  const apply = useCallback(
    (n: number) => {
      const i = Math.min(n, STEPS.length - 1)
      if (i <= step.current) return
      step.current = i
      const { dpr, ao } = STEPS[i]
      setDpr(Math.min(dpr, window.devicePixelRatio || 1))
      useQuality.setState({ ao })
      console.log(`[quality] step ${i + 1}`)
    },
    [setDpr],
  )

  useLayoutEffect(() => {
    if (useInput.getState().touchActive) apply(1)
  }, [apply])

  return (
    <PerformanceMonitor
      flipflops={3}
      onDecline={() => apply(step.current + 1)}
      onFallback={() => apply(STEPS.length - 1)}
    />
  )
}

/** Compiles every shader in the mounted scene once, up front, so the first frames don't hitch. */
export function ShaderWarmup() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    gl.compile(scene, camera)
  }, [gl, scene, camera])
  return null
}

/**
 * R3F's setFrameloop() resets `clock.elapsedTime` to 0 on every change (the idle screen saver pauses the loop).
 * Runs before every other frame subscriber and keeps the elapsed time monotonic, so absolute-time consumers
 * (blink schedules, fireworks) never stall after a resume.
 */
export function ClockKeeper(): null {
  const last = useRef(0)
  useFrame(({ clock }) => {
    clock.elapsedTime = keepElapsed(last.current, clock.elapsedTime)
    last.current = clock.elapsedTime
  }, -1000)
  return null
}
