import { useEffect, useState, type ReactNode } from 'react'
import { play } from '../audio/sfx'
import { setInputMode, useInput, type InputMode } from '../state/input'
import { useProgress } from '../state/progress'
import { useG } from '../state/profile'
import { closeModal, openModal, showToast, useUI } from '../state/ui'
import { AudioSettingsRows } from './AudioSettings'

export function Backdrop({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  // Captured during render: autoFocus runs at commit, before any effect, so an effect would see the modal's own button.
  const [prev] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)))
  useEffect(() => {
    return () => {
      if (useUI.getState().modal === null && prev?.isConnected) prev.focus?.()
    }
  }, [prev])
  return (
    <div
      className="absolute inset-0 z-40 grid place-items-center pointer-events-auto"
      style={{ background: 'rgba(4,10,30,.55)' }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) closeModal()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-pop hud-panel"
        style={{ width: wide ? '52em' : '26em', maxWidth: '92vw', maxHeight: '92vh', overflowY: 'auto', padding: '1.2em 1.4em' }}
      >
        <h2 className="title-gold" style={{ fontSize: '1.9em', margin: '0 0 .5em', textAlign: 'center' }}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

const TONES = {
  blue: 'linear-gradient(#4aa3ff,#1f6fe0)',
  red: 'linear-gradient(#ff6b6b,#d62f2f)',
  ghost: 'rgba(255,255,255,.12)',
} as const

export function Btn({
  children,
  onClick,
  tone = 'blue',
  autoFocus,
}: {
  children: ReactNode
  onClick: () => void
  tone?: 'blue' | 'red' | 'ghost'
  autoFocus?: boolean
}) {
  return (
    <button
      type="button"
      autoFocus={autoFocus}
      onClick={onClick}
      className="min-h-[44px] w-full cursor-pointer rounded-xl px-4 font-bold text-white"
      style={{ background: TONES[tone], border: '2px solid rgba(255,255,255,.35)', fontSize: '1em' }}
    >
      {children}
    </button>
  )
}

const MODES: { id: InputMode; label: string }[] = [
  { id: 'auto', label: 'Автоматично' },
  { id: 'keyboard', label: 'Клавиатура и мишка' },
  { id: 'touch', label: 'Докосване' },
]

function ControlsRow() {
  const mode = useInput((s) => s.mode)
  return (
    <div role="radiogroup" aria-label="Управление" style={{ margin: '.5em 0' }}>
      <div style={{ fontWeight: 700, marginBottom: '.3em' }}>Управление</div>
      <div style={{ display: 'flex', gap: '.4em', flexWrap: 'wrap' }}>
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => {
              if (mode !== m.id) {
                setInputMode(m.id)
                play('tap')
              }
            }}
            className="min-h-[44px] flex-1 cursor-pointer rounded-xl px-2 font-bold text-white"
            style={{ background: mode === m.id ? TONES.blue : TONES.ghost, border: '2px solid rgba(255,255,255,.35)' }}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SettingsModal() {
  return (
    <Backdrop title="Настройки">
      <div className="settings-grid">
        <style>{`@media (max-height: 500px) { .settings-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: .6em; align-items: start; } }`}</style>
        <AudioSettingsRows />
        <ControlsRow />
      </div>
      <div style={{ display: 'grid', gap: '.5em', marginTop: '.8em' }}>
        <Btn tone="red" onClick={() => openModal('confirmReset')}>
          Нулирай прогреса
        </Btn>
        <Btn tone="ghost" onClick={() => openModal('about')}>
          За играта и лицензи
        </Btn>
        <Btn autoFocus onClick={() => closeModal()}>
          Затвори
        </Btn>
      </div>
    </Backdrop>
  )
}

export function ConfirmResetModal() {
  const g = useG()
  return (
    <Backdrop title={g('Сигурен ли си?', 'Сигурна ли си?')}>
      <p style={{ textAlign: 'center', margin: '0 0 .8em' }}>Целият ти прогрес (точки, монети и мисии) ще бъде изтрит.</p>
      <div style={{ display: 'grid', gap: '.5em' }}>
        <Btn
          tone="red"
          onClick={() => {
            useProgress.getState().resetProgress()
            closeModal()
            showToast('Прогресът е нулиран')
          }}
        >
          Да, нулирай
        </Btn>
        <Btn tone="ghost" autoFocus onClick={() => openModal('settings')}>
          Отказ
        </Btn>
      </div>
    </Backdrop>
  )
}
