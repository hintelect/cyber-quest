import { useEffect, useRef, useState } from 'react'
import { resetJoystick, useInput } from '../state/input'
import { useProfile } from '../state/profile'
import { useUI } from '../state/ui'
import { triggerInteract } from '../game/interaction'

const BASE = 120
const KNOB = 56
const TRAVEL = 48
const DEAD = 0.12

function Joystick() {
  const zone = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const pid = useRef<number | null>(null)
  const origin = useRef({ x: 0, y: 0 })

  useEffect(() => () => resetJoystick(), [])

  const release = (e: React.PointerEvent) => {
    if (pid.current !== e.pointerId) return
    pid.current = null
    resetJoystick()
    if (knob.current) knob.current.style.transform = 'translate(0px, 0px)'
    if (base.current) base.current.style.opacity = '0.35'
  }

  const move = (e: React.PointerEvent) => {
    if (pid.current !== e.pointerId) return
    let dx = e.clientX - origin.current.x
    let dy = e.clientY - origin.current.y
    const len = Math.hypot(dx, dy)
    if (len > TRAVEL) {
      dx = (dx / len) * TRAVEL
      dy = (dy / len) * TRAVEL
    }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
    const mag = Math.min(1, len / TRAVEL)
    const joy = useInput.getState().joy
    if (mag < DEAD || len === 0) {
      joy.x = 0
      joy.y = 0
      return
    }
    const k = (mag - DEAD) / (1 - DEAD)
    joy.x = (dx / Math.max(len, 1e-6)) * Math.min(len, TRAVEL) / TRAVEL
    joy.y = -(dy / Math.max(len, 1e-6)) * Math.min(len, TRAVEL) / TRAVEL
    const m = Math.hypot(joy.x, joy.y)
    if (m > 0) {
      joy.x = (joy.x / m) * k
      joy.y = (joy.y / m) * k
    }
  }

  const down = (e: React.PointerEvent) => {
    if (pid.current !== null) return
    pid.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = zone.current?.getBoundingClientRect()
    const x = e.clientX
    const y = e.clientY
    origin.current = { x, y }
    if (base.current && r) {
      base.current.style.left = `${x - r.left - BASE / 2}px`
      base.current.style.top = `${y - r.top - BASE / 2}px`
      base.current.style.bottom = 'auto'
      base.current.style.opacity = '0.8'
    }
    if (knob.current) knob.current.style.transform = 'translate(0px, 0px)'
  }

  return (
    <div
      ref={zone}
      className="touch-none pointer-events-auto absolute left-0 bottom-0"
      style={{ width: '46%', height: '62%' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <div
        ref={base}
        className="absolute rounded-full border-2 border-white/60 bg-white/10 flex items-center justify-center"
        style={{
          width: BASE,
          height: BASE,
          left: 'calc(var(--sa-l) + 1.4em + 19em + 14px - 19em)',
          bottom: 'calc(1.4em + 14px)',
          opacity: 0.35,
        }}
      >
        <div
          ref={knob}
          className="rounded-full bg-white/70 shadow-lg"
          style={{ width: KNOB, height: KNOB }}
        />
      </div>
    </div>
  )
}

function ActionButton({ compact }: { compact: boolean }) {
  const nearby = useUI((s) => s.nearby)
  const size = compact ? 68 : 84
  return (
    <div
      className="absolute pointer-events-none flex flex-col items-center"
      style={{
        right: 'calc(var(--sa-r, 0px) + 1.4em)',
        bottom: `calc(1.4em + ${compact ? '4.8em' : '6.2em'} + 12px)`,
      }}
    >
      {nearby && (
        <div className="mb-2 rounded-full bg-black/70 px-3 py-1 text-sm font-bold text-white whitespace-nowrap">
          {nearby.label}
        </div>
      )}
      <button
        type="button"
        aria-label="E"
        className={`pointer-events-auto touch-none select-none rounded-full border-2 border-white/80 bg-cyan-500 text-white font-black shadow-lg ${nearby ? 'e-pulse' : ''}`}
        style={{ width: size, height: size, fontSize: size * 0.4, opacity: nearby ? 1 : 0.45 }}
        onPointerDown={(e) => {
          e.preventDefault()
          triggerInteract()
        }}
      >
        E
      </button>
    </div>
  )
}

export function canFullscreen(): boolean {
  if (typeof document === 'undefined') return false
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  return !!(el.requestFullscreen || el.webkitRequestFullscreen)
}

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void }
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void }

const fsElement = () => {
  const d = document as FsDoc
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null
}

export function FullscreenButton({ className }: { className?: string }) {
  const [on, setOn] = useState(() => typeof document !== 'undefined' && !!fsElement())
  useEffect(() => {
    const sync = () => setOn(!!fsElement())
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [])
  if (!canFullscreen()) return null
  const toggle = () => {
    const d = document as FsDoc
    const el = document.documentElement as FsEl
    if (fsElement()) {
      Promise.resolve(d.exitFullscreen?.() ?? d.webkitExitFullscreen?.()).catch(() => {})
    } else {
      Promise.resolve(el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.()).catch(() => {})
    }
  }
  return (
    <button
      type="button"
      className={`hud-btn pointer-events-auto grid h-[3.2em] w-[3.2em] min-h-[44px] min-w-[44px] place-items-center rounded-full border-[0.14em] border-[rgba(130,200,255,0.6)] bg-[linear-gradient(180deg,rgba(40,64,120,0.92),rgba(16,30,66,0.94))] text-[1.3em] leading-none text-white shadow-[0_0_0.9em_rgba(70,160,255,0.4)] ${className ?? ''}`}
      aria-label={on ? 'Изход от цял екран' : 'Цял екран'}
      onClick={toggle}
    >
      {on ? '🗗' : '⛶'}
    </button>
  )
}

const isPortrait = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth
let hintDismissed = false

export function RotateHint() {
  const touchActive = useInput((s) => s.touchActive)
  const [portrait, setPortrait] = useState(isPortrait)
  const [dismissed, setDismissed] = useState(hintDismissed)
  useEffect(() => {
    const sync = () => setPortrait(isPortrait())
    sync()
    window.addEventListener('resize', sync)
    window.addEventListener('orientationchange', sync)
    return () => {
      window.removeEventListener('resize', sync)
      window.removeEventListener('orientationchange', sync)
    }
  }, [])
  if (!touchActive || !portrait || dismissed) return null
  return (
    <div className="fixed inset-0 z-[55] flex flex-col items-center justify-center gap-6 bg-slate-900/95 p-6 text-center text-white pointer-events-auto">
      <div className="text-2xl font-bold">Завърти устройството хоризонтално 🔄</div>
      <button
        type="button"
        className="rounded-xl bg-cyan-500 px-6 py-3 text-lg font-bold text-white"
        onClick={() => {
          hintDismissed = true
          setDismissed(true)
        }}
      >
        Играй така
      </button>
    </div>
  )
}

export default function TouchControls() {
  const touchActive = useInput((s) => s.touchActive)
  const chosen = useProfile((s) => s.gender !== null)
  const busy = useUI((s) => s.modal !== null || s.activeMission !== null)
  const compact = typeof window !== 'undefined' && window.innerHeight < 480
  if (!touchActive || !chosen || busy) return null
  return (
    <div className="absolute inset-0 pointer-events-none">
      <Joystick />
      <ActionButton compact={compact} />
    </div>
  )
}
