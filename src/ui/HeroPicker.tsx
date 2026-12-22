import { useEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerspectiveCamera, View } from '@react-three/drei'
import * as THREE from 'three'
import { play } from '../audio/sfx'
import Character from '../game/Character'
import { DEFAULT_COLORS, SWATCHES, useProfile, type Gender, type HeroColors } from '../state/profile'
import { closeModal } from '../state/ui'
import { Backdrop, Btn } from './Modals'

const GENDERS: readonly Gender[] = ['boy', 'girl']
const LABELS: Record<Gender, string> = { boy: 'Момче', girl: 'Момиче' }
const ROWS: { key: keyof HeroColors; label: string }[] = [
  { key: 'hoodie', label: 'Суитшърт' },
  { key: 'hair', label: 'Коса' },
  { key: 'skin', label: 'Кожа' },
  { key: 'shoes', label: 'Обувки' },
]

/** The shared light rig of the previews (04 §6.2). */
function Lights() {
  return (
    <>
      <ambientLight intensity={1.3} />
      <hemisphereLight args={['#cfe8ff', '#6a5a7a', 0.9]} />
      <directionalLight position={[2.5, 3.5, 3]} intensity={2.4} />
      <directionalLight position={[-3, 1.5, -2]} intensity={0.8} color="#9fc8ff" />
    </>
  )
}

/** Points the View's default camera at a target once it is mounted. */
function LookCam({ fov, position, target }: { fov: number; position: [number, number, number]; target: [number, number, number] }) {
  const ref = useRef<THREE.PerspectiveCamera>(null)
  useEffect(() => {
    ref.current?.lookAt(target[0], target[1], target[2])
  })
  return <PerspectiveCamera ref={ref} makeDefault fov={fov} position={position} />
}

function CardView({ gender, track, selectedGender }: { gender: Gender; track: RefObject<HTMLDivElement | null>; selectedGender: Gender }) {
  const stored = useProfile((s) => s.colors)
  const selected = selectedGender === gender
  return (
    <View track={track as RefObject<HTMLElement>}>
      <LookCam fov={30} position={[0, 0.95, 3.7]} target={[0, 0.74, 0]} />
      <Lights />
      <Character gender={gender} animate colors={selected ? stored : DEFAULT_COLORS[gender]} />
    </View>
  )
}

interface Drag {
  offset: number
  active: boolean
}

function Turntable({ drag, children }: { drag: MutableRefObject<Drag>; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const auto = useRef(0)
  useFrame((_, dt) => {
    if (!drag.current.active) auto.current += Math.min(dt, 0.05) * 0.6
    if (ref.current) ref.current.rotation.y = auto.current + drag.current.offset
  })
  return <group ref={ref}>{children}</group>
}

function BigView({ gender, track, drag }: { gender: Gender; track: RefObject<HTMLDivElement | null>; drag: MutableRefObject<Drag> }) {
  const stored = useProfile((s) => s.colors)
  return (
    <View track={track as RefObject<HTMLElement>}>
      <LookCam fov={28} position={[0, 0.9, 4.2]} target={[0, 0.72, 0]} />
      <Lights />
      <Turntable drag={drag}>
        <Character gender={gender} animate rotate={false} colors={stored} />
      </Turntable>
    </View>
  )
}

function HeroCards({
  value,
  onPick,
  onDoubleClick,
  tracks,
}: {
  value: Gender
  onPick: (g: Gender) => void
  onDoubleClick?: () => void
  tracks: Record<Gender, RefObject<HTMLDivElement | null>>
}) {
  return (
    <div role="radiogroup" aria-label="Герой" className="flex flex-col items-center justify-center" style={{ gap: '.9em' }}>
      {GENDERS.map((gd) => (
        <button
          key={gd}
          type="button"
          role="radio"
          aria-checked={value === gd}
          className="hero-card flex flex-col overflow-hidden"
          style={{ width: '8.6em', paddingBottom: '.4em', color: '#fff' }}
          onClick={() => onPick(gd)}
          onDoubleClick={onDoubleClick}
        >
          <div ref={tracks[gd]} style={{ height: '8.2em', width: '100%' }} />
          <span className="hud-text" style={{ fontSize: '1.2em', fontWeight: 900, textAlign: 'center' }}>
            {LABELS[gd]}
          </span>
        </button>
      ))}
    </div>
  )
}

function BigPreview({ track, drag }: { track: RefObject<HTMLDivElement | null>; drag: MutableRefObject<Drag> }) {
  const last = useRef(0)
  const end = () => {
    drag.current.active = false
  }
  return (
    <div
      ref={track}
      className="hero-big touch-none"
      style={{ width: '15em', height: '100%', borderRadius: '1.2em', cursor: 'grab' }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        last.current = e.clientX
        drag.current.active = true
        e.currentTarget.style.cursor = 'grabbing'
      }}
      onPointerMove={(e) => {
        if (!drag.current.active) return
        drag.current.offset += (e.clientX - last.current) * 0.012
        last.current = e.clientX
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
      }}
      onLostPointerCapture={(e) => {
        end()
        e.currentTarget.style.cursor = 'grab'
      }}
    />
  )
}

function Swatches() {
  const colors = useProfile((s) => s.colors)
  const setColor = useProfile((s) => s.setColor)
  const setColors = useProfile((s) => s.setColors)
  const rand = (a: string[]) => a[Math.floor(Math.random() * a.length)]
  return (
    <div className="hero-swatches flex flex-col justify-between" style={{ width: '20.5em', gap: '.7em' }}>
      {ROWS.map(({ key, label }) => (
        <div key={key}>
          <div style={{ fontSize: '1.05em', fontWeight: 900, color: '#cfe3ff', marginBottom: '.3em' }}>{label}</div>
          <div role="radiogroup" aria-label={label} className="swatch-row flex flex-wrap" style={{ gap: '.5em' }}>
            {SWATCHES[key].map((hex) => {
              const selected = colors[key].toLowerCase() === hex
              return (
                <button
                  key={hex}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={hex}
                  className="swatch"
                  style={{ background: hex, ['--c' as string]: hex }}
                  onClick={() => {
                    if (!selected) play('tap')
                    setColor(key, hex)
                  }}
                />
              )
            })}
          </div>
        </div>
      ))}
      <button
        type="button"
        className="hud-btn self-start"
        style={{
          borderRadius: 999,
          border: '.14em solid rgba(255,255,255,.4)',
          background: 'linear-gradient(180deg, rgba(255,255,255,.22), rgba(255,255,255,.08))',
          padding: '.35em 1em',
          fontSize: '1.05em',
          fontWeight: 900,
          color: '#fff',
          cursor: 'pointer',
        }}
        onClick={() => {
          setColors({ hoodie: rand(SWATCHES.hoodie), hair: rand(SWATCHES.hair), skin: rand(SWATCHES.skin), shoes: rand(SWATCHES.shoes) })
          play('tap')
        }}
      >
        🎲 Изненадай ме
      </button>
    </div>
  )
}

export function HeroCustomizer({
  gender,
  onPick,
  onDoubleClick,
}: {
  gender: Gender
  onPick: (g: Gender) => void
  onDoubleClick?: () => void
}) {
  const boy = useRef<HTMLDivElement>(null)
  const girl = useRef<HTMLDivElement>(null)
  const big = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag>({ offset: 0, active: false })
  const tracks = { boy, girl }
  // the App root's canvas host (z between StartScreen and loading overlay); fall back to <body>
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => setHost(document.getElementById('hero-canvas-host') ?? document.body), [])
  return (
    <div className="hero-customizer relative flex items-stretch justify-center" style={{ gap: '1.2em', height: '22.5em' }}>
      <HeroCards value={gender} onPick={onPick} onDoubleClick={onDoubleClick} tracks={tracks} />
      <BigPreview track={big} drag={drag} />
      <Swatches />
      {/* One WebGL context for all three previews: each View draws into its tracked div.
          Full-viewport and portalled to <body>: drei's View culling assumes the canvas sits at 0,0 of the viewport. */}
      {host && createPortal(
        <Canvas
          className="!pointer-events-none"
          style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.NoToneMapping
          }}
          eventSource={undefined}
        >
          <CardView gender="boy" track={boy} selectedGender={gender} />
          <CardView gender="girl" track={girl} selectedGender={gender} />
          <BigView gender={gender} track={big} drag={drag} />
          <View.Port />
        </Canvas>,
        host,
      )}
    </div>
  )
}

/** ←/→ pick boy/girl, Enter confirms. One listener for the component's life; handlers live in a ref. */
export function useHeroKeys(value: Gender, onPick: (g: Gender) => void, onConfirm: () => void): void {
  const h = useRef({ value, onPick, onConfirm })
  h.current = { value, onPick, onConfirm }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft') {
        e.preventDefault()
        h.current.onPick('boy')
      } else if (e.code === 'ArrowRight' || e.key === 'ArrowRight') {
        e.preventDefault()
        h.current.onPick('girl')
      } else if (e.key === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault()
        h.current.onConfirm()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function HeroModal() {
  const gender = useProfile((s) => s.gender)
  const setGender = useProfile((s) => s.setGender)
  const current: Gender = gender ?? 'boy'
  const pick = (gd: Gender) => {
    if (gd === useProfile.getState().gender) return
    play('tap')
    setGender(gd)
  }
  useHeroKeys(current, pick, closeModal)
  return (
    <Backdrop title="Смени героя" wide>
      <div className="flex flex-col" style={{ gap: '1em' }}>
        <HeroCustomizer gender={current} onPick={pick} />
        <Btn autoFocus onClick={closeModal}>
          Готово
        </Btn>
      </div>
    </Backdrop>
  )
}
