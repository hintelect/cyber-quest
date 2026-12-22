import { useEffect, useMemo, useState } from 'react'
import TouchControls, { FullscreenButton, RotateHint } from './TouchControls'
import { useInput } from '../state/input'
import Avatar from './Avatar'
import Minimap from './minimap/Minimap'
import MissionHost from './missions/MissionHost'
import VictoryCelebration from './VictoryCelebration'
import { icon } from './missions/shared'
import { SettingsModal, ConfirmResetModal } from './Modals'
import { HeroModal } from './HeroPicker'
import { AboutModal } from './About'
import { useCompact, useNarrow } from './media'
import { GAME_COMPLETE_SUB, MISSION_CARDS, SCENE_TITLES } from './hudText'
import { useG } from '../state/profile'
import { closeModal, openModal, SCROLL_COUNT, showToast, useUI } from '../state/ui'
import { missionsOfStage, useProgress, XP_PER_LEVEL } from '../state/progress'
import { isStageUnlocked, STAGES } from '../data/stages'
import { SCENE_DEFS } from '../scenes/registry'
import { useDemo } from '../state/demo'
import { useFinale } from '../state/finale'
import { SHOWCASE } from '../showcase/boot'

function XpPanel() {
  const narrow = useNarrow()
  const level = useProgress((s) => s.level)
  const xp = useProgress((s) => s.xp)
  const inLevel = xp % XP_PER_LEVEL
  const scene = useUI((s) => s.scene)
  const sceneStage = SCENE_DEFS[scene].stage
  const reached = useProgress((s) => Math.max(1, ...s.stagesUnlocked))
  return (
    <div className="flex items-center">
      <button type="button" aria-label="Смени героя" onClick={() => openModal('hero')} className="avatar-btn pointer-events-auto shrink-0 rounded-full min-h-[44px] min-w-[44px]">
        <Avatar />
      </button>
      <div className="-ml-[0.9em] flex flex-col gap-[0.35em] pt-[0.2em]">
        <div title="Ниво = светът, в който си" aria-label="Ниво = светът, в който си" className="hud-pill hud-text ml-[0.1em] self-start px-[1.3em] py-[0.15em] pl-[1.9em] text-[1.35em] font-black leading-[1.3]">Ниво {sceneStage ?? reached}</div>
        <div className={`hud-pill relative h-[1.9em] overflow-hidden pl-[1.9em] ${narrow ? 'w-[10em]' : 'w-[14.5em]'}`}>
          <div className="absolute inset-y-[0.25em] left-[1.7em] right-[0.3em] overflow-hidden rounded-full bg-[rgba(5,12,34,0.6)]">
            <div className="xp-fill h-full rounded-full" style={{ width: `${(inLevel / XP_PER_LEVEL) * 100}%` }} />
          </div>
          <div className={`hud-text absolute inset-0 flex items-center justify-center whitespace-nowrap pl-[1.2em] font-black ${narrow ? 'text-[0.85em]' : 'text-[1em]'}`}>
            Ранг {level} · {inLevel} / {XP_PER_LEVEL} XP
          </div>
        </div>
      </div>
    </div>
  )
}

function TitleBanner() {
  const g = useG()
  const scene = useUI((s) => s.scene)
  const completed = useProgress((s) => s.stagesCompleted)
  const compact = useCompact()
  const narrow = useNarrow()
  const demo = useDemo((s) => s.demoUnlock)
  const unlocked = useMemo(() => STAGES.filter((s) => isStageUnlocked(s.id, completed, SHOWCASE || demo)).length, [completed, demo])
  const lobby = scene === 'lobby'
  const { title, sub } = SCENE_TITLES[scene]
  const ribbon = lobby && completed.includes(6) ? g(...GAME_COMPLETE_SUB) : sub
  return (
    <div className="flex flex-col items-center">
      <div className={`title-banner relative flex items-center gap-[0.6em] py-[0.35em] ${compact ? 'px-[1em]' : 'px-[1.8em]'}`}>
        <img src={icon('shield')} alt="" className={`${narrow ? 'h-[1.5em] w-[1.5em]' : compact ? 'h-[2em] w-[2em]' : 'h-[2.9em] w-[2.9em]'} drop-shadow-[0_0_0.5em_rgba(80,180,255,0.9)]`} draggable={false} />
        <span className={`title-gold leading-[1.1] tracking-wide ${narrow ? 'text-[1.05em] text-center' : compact ? 'text-[1.6em]' : 'text-[2.5em]'}`}>{title}</span>
      </div>
      <div className={`ribbon hud-text -mt-[0.35em] font-extrabold ${narrow ? 'px-[1.4em] py-[0.25em] text-[0.8em] text-center' : compact ? 'px-[2em] py-[0.3em] text-[0.95em]' : 'px-[3.2em] py-[0.55em] text-[1.25em]'}`}>
        {ribbon}
      </div>
      {lobby && !compact && (
        <div className="hud-pill hud-text mt-[0.55em] px-[1.1em] py-[0.15em] text-[0.95em]">
          Етапи: {unlocked}/{STAGES.length} отключени
        </div>
      )}
    </div>
  )
}

/** Top-left card shown in the stage scenes (under the avatar). */
function MissionCard({ stage }: { stage: number }) {
  const missions = useProgress((s) => s.missions)
  const found = useUI((s) => s.scrollsFound.length)
  const compact = useCompact()
  const [open, setOpen] = useState(false)
  const ids = missionsOfStage(stage)
  const done = useMemo(() => ids.filter((i) => missions[i]).length, [ids, missions])
  const info = MISSION_CARDS[stage]
  if (!info) return null
  if (compact && !open) {
    return (
      <button
        type="button"
        aria-expanded={false}
        aria-label={`${info.title}. Покажи мисията`}
        onClick={() => setOpen(true)}
        className="hud-panel hud-btn pointer-events-auto flex min-h-[44px] items-center gap-[0.6em] px-[0.9em] py-[0.3em] text-left"
      >
        <span className="grid h-[1.9em] w-[1.9em] shrink-0 place-items-center rounded-full bg-[#f5a623] text-[1.1em] font-black leading-none text-[#5a3a00]" aria-hidden>!</span>
        <span className="hud-text text-[1.05em] font-black text-[#8fe6ff]">Мисии: {done}/{ids.length}</span>
      </button>
    )
  }
  return (
    <div className={`hud-panel flex items-start gap-[0.8em] px-[1em] py-[0.7em] ${compact ? 'pointer-events-auto w-[19em]' : 'w-[24em]'}`} onClick={compact ? () => setOpen(false) : undefined}>
      <span
        className="mt-[0.15em] grid h-[2.5em] w-[2.5em] shrink-0 place-items-center rounded-full border-[0.14em] border-[#fff2b0] text-[1.5em] font-black leading-none text-[#5a3a00]"
        style={{ background: 'radial-gradient(circle at 35% 30%, #ffe680, #f5a623)', boxShadow: '0 0 0.7em rgba(255,200,60,0.6)' }}
        aria-hidden
      >
        !
      </span>
      <div className="min-w-0">
        <div className="hud-text text-[1.2em] font-black leading-tight text-[#ffd75a]">{info.title}</div>
        <div className="hud-text mt-[0.2em] text-[0.95em] font-bold leading-snug text-[#e8f1ff]">{info.text}</div>
        <div className="hud-text mt-[0.4em] text-[1em] font-black text-[#8fe6ff]">Мисии: {done}/{ids.length}</div>
        {stage === 2 && !missions[4] && <div className="hud-text text-[1em] font-black text-[#ffd75a]">Съобщения: {found}/{SCROLL_COUNT}</div>}
      </div>
    </div>
  )
}

function Pill({ src, value }: { src: string; value: number }) {
  const narrow = useNarrow()
  return (
    <div className={`hud-pill relative flex h-[2.3em] items-center justify-end pr-[1.1em] pl-[2em] ${narrow ? 'min-w-[4.6em]' : 'min-w-[6.3em]'}`}>
      <img src={src} alt="" className="absolute -left-[0.25em] top-1/2 h-[2.9em] w-[2.9em] -translate-y-1/2 drop-shadow-[0_0.1em_0.2em_rgba(0,0,0,0.5)]" draggable={false} />
      <span className="hud-text text-[1.4em] font-black">{value}</span>
    </div>
  )
}

function TopRight() {
  const narrow = useNarrow()
  const touch = useInput((s) => s.touchActive)
  const coins = useProgress((s) => s.coins)
  const gems = useProgress((s) => s.gems)
  return (
    <div className="flex flex-col items-end gap-[0.8em]">
      <div className={`flex items-center ${narrow ? 'gap-[0.6em]' : 'gap-[0.9em]'}`}>
        <Pill src={icon('coin')} value={coins} />
        <Pill src={icon('gem_stone')} value={gems} />
        <button
          type="button"
          aria-label="Настройки"
          onClick={() => openModal('settings')}
          className="hud-btn pointer-events-auto grid h-[3.2em] w-[3.2em] min-h-[44px] min-w-[44px] place-items-center rounded-full border-[0.14em] border-[rgba(130,200,255,0.6)] bg-[linear-gradient(180deg,rgba(40,64,120,0.92),rgba(16,30,66,0.94))] shadow-[0_0_0.9em_rgba(70,160,255,0.4)]"
        >
          <img src={icon('gear')} alt="" className="h-[60%] w-[60%]" draggable={false} />
        </button>
        {touch && !narrow && <FullscreenButton />}
      </div>
      <Minimap />
    </div>
  )
}

function MouseIcon() {
  return (
    <svg viewBox="0 0 24 32" className="h-[2em] w-[1.5em]" aria-hidden>
      <rect x="2" y="2" width="20" height="28" rx="10" fill="#f2f7ff" stroke="#8ea5cf" strokeWidth="2" />
      <path d="M12 2 V14 M2 14 H22" stroke="#8ea5cf" strokeWidth="1.8" />
      <path d="M12 2 A10 12 0 0 0 2 14 H12 Z" fill="#7fb6ff" />
    </svg>
  )
}

function Controls() {
  const touch = useInput((s) => s.touchActive)
  if (touch) {
    return (
      <div className="hud-panel flex w-[19em] flex-col gap-[0.45em] px-[1em] py-[0.7em] text-[1.05em]">
        <span className="hud-text"><span aria-hidden>🕹️</span> Движение</span>
        <span className="hud-text"><span aria-hidden>👆</span> Гледай (плъзни вдясно)</span>
        <span className="hud-text flex items-center gap-[0.5em]"><span className="keycap">E</span> Взаимодействай</span>
      </div>
    )
  }
  return (
    <div className="hud-panel grid grid-cols-[7.8em_auto] items-center gap-x-[0.7em] gap-y-[0.5em] px-[1.2em] py-[0.9em] text-[1.05em]">
      <span className="flex justify-center gap-[0.2em]">
        {['W', 'A', 'S', 'D'].map((k) => (
          <span key={k} className="keycap">{k}</span>
        ))}
      </span>
      <span className="hud-text">Движение</span>
      <span className="flex justify-center">
        <MouseIcon />
      </span>
      <span className="hud-text">Гледай</span>
      <span className="flex justify-center">
        <span className="keycap">E</span>
      </span>
      <span className="hud-text">Взаимодействай</span>
    </div>
  )
}

const BOTTOM_ITEMS = [
  { src: 'backpack', label: 'Инвентар' },
  { src: 'trophy', label: 'Постижения' },
  { src: 'world_map', label: 'Карта' },
]

function DemoToggle() {
  const demo = useDemo((s) => s.demoUnlock)
  const toggle = useDemo((s) => s.toggleDemoUnlock)
  const compact = useCompact()
  const label = 'Демо: всички нива'
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={demo}
      onClick={() => {
        toggle()
        showToast(demo ? 'Демо режим е изключен' : 'Демо режим: всички нива са отключени')
      }}
      className={`stage-btn hud-btn pointer-events-auto flex flex-col items-center justify-center gap-[0.1em] min-h-[44px] min-w-[44px] ${compact ? 'h-[4.8em] w-[4.8em]' : 'h-[6em] w-[6.2em]'} ${demo ? 'outline outline-[0.2em] outline-[#ffd75a] shadow-[0_0_0.9em_rgba(255,215,90,0.7)]' : 'opacity-80'}`}
    >
      <span className="text-[2em] leading-none" aria-hidden>🔓</span>
      {!compact && <span className="hud-text text-[0.9em] font-extrabold">Демо {demo ? 'вкл.' : 'изкл.'}</span>}
    </button>
  )
}

function BottomButtons() {
  const compact = useCompact()
  return (
    <div className="flex gap-[0.8em]">
      {!SHOWCASE && <DemoToggle />}
      {BOTTOM_ITEMS.map((it) => (
        <button
          key={it.src}
          type="button"
          onClick={() => showToast('Скоро!')}
          aria-label={it.label}
          className={`stage-btn hud-btn pointer-events-auto flex flex-col items-center justify-center gap-[0.1em] ${compact ? 'h-[4.8em] min-h-[44px] w-[4.8em] min-w-[44px]' : 'h-[6em] w-[6.2em]'}`}
        >
          <img src={icon(it.src)} alt="" className={`${compact ? 'h-[3em] w-[3em]' : 'h-[3.4em] w-[3.4em]'} drop-shadow-[0_0.15em_0.2em_rgba(0,0,0,0.45)]`} draggable={false} />
          {!compact && <span className="hud-text text-[0.9em] font-extrabold">{it.label}</span>}
        </button>
      ))}
    </div>
  )
}

function Toasts() {
  const toasts = useUI((s) => s.toasts)
  return (
    <div className="absolute left-1/2 top-[24%] flex -translate-x-1/2 flex-col items-center gap-[0.5em]">
      {toasts.map((t) => (
        <div key={t.id} className="anim-toast hud-panel hud-text whitespace-nowrap px-[1.6em] py-[0.7em] text-[1.3em] font-black">
          {t.text}
        </div>
      ))}
    </div>
  )
}

function InteractPrompt({ touch }: { touch: boolean }) {
  const nearby = useUI((s) => s.nearby)
  const blocked = useUI((s) => s.modal !== null || s.transitioning || s.activeMission !== null)
  const celebrating = useFinale((s) => s.celebrating)
  // on touch devices the big E button (TouchControls) carries the label instead
  if (!nearby || blocked || celebrating || touch) return null
  return (
    <div className="absolute bottom-[17%] left-1/2 -translate-x-1/2">
      <div className="anim-prompt hud-panel flex flex-col items-center px-[1.6em] py-[0.55em]">
        <div className="flex items-center gap-[0.6em] text-[1.15em]">
          <span className="hud-text">Натисни</span>
          <span className="keycap">E</span>
          <span className="hud-text">, за да взаимодействаш</span>
        </div>
        <div className="hud-text text-[1.05em] font-black text-[#ffd75a]">{nearby.label}</div>
      </div>
    </div>
  )
}

function FadeOverlay() {
  const fade = useUI((s) => s.fade)
  const transitioning = useUI((s) => s.transitioning)
  return (
    <div
      className="absolute inset-0 z-50 bg-white"
      style={{ opacity: fade, transition: 'opacity 450ms ease', pointerEvents: transitioning ? 'auto' : 'none' }}
    />
  )
}

export default function Hud() {
  const modal = useUI((s) => s.modal)
  const scene = useUI((s) => s.scene)
  const touch = useInput((s) => s.touchActive)
  const compact = useCompact()
  const narrow = useNarrow()
  const stage = SCENE_DEFS[scene].stage

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && useUI.getState().modal !== null) {
        e.preventDefault()
        closeModal()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div
      className={`hud pointer-events-none fixed inset-0 z-10 overflow-hidden ${touch ? 'hud-touch' : ''}`}
      style={{ fontSize: 'clamp(10px, min(0.95vw, 1.75vh), 17px)' }}
    >
      <TouchControls />
      <div className="absolute left-[calc(var(--sa-l)+1.6em)] top-[calc(var(--sa-t)+1.2em)]">
        <XpPanel />
      </div>
      {stage !== undefined && (
        <div className={`absolute left-[calc(var(--sa-l)+1.6em)] ${narrow ? 'top-[calc(var(--sa-t)+12.5em)]' : compact ? 'top-[calc(var(--sa-t)+7.6em)]' : 'top-[calc(var(--sa-t)+8em)]'}`}>
          <MissionCard stage={stage} />
        </div>
      )}
      <div
        className={`absolute left-1/2 -translate-x-1/2 ${narrow ? 'top-[calc(var(--sa-t)+7.4em)] max-w-[calc(100%-16em)]' : 'top-[calc(var(--sa-t)+0.9em)]'}`}
      >
        <TitleBanner />
      </div>
      <div className="absolute right-[calc(var(--sa-r)+1.6em)] top-[calc(var(--sa-t)+1.2em)]">
        <TopRight />
      </div>
      <div className="absolute bottom-[calc(var(--sa-b)+1.4em)] left-[calc(var(--sa-l)+1.4em)]">
        <Controls />
      </div>
      <div className="absolute bottom-[calc(var(--sa-b)+1.4em)] right-[calc(var(--sa-r)+1.4em)]">
        <BottomButtons />
      </div>
      <Toasts />
      <MissionHost />
      <VictoryCelebration />
      <InteractPrompt touch={touch} />
      {modal === 'settings' && <SettingsModal />}
      {modal === 'confirmReset' && <ConfirmResetModal />}
      {modal === 'hero' && <HeroModal />}
      {modal === 'about' && <AboutModal />}
      <RotateHint />
      <FadeOverlay />
    </div>
  )
}
