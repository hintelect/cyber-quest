import { Suspense, useEffect, useRef, useState } from 'react'
import './victory.css'
import Avatar from './Avatar'
import { Confetti, icon } from './missions/shared'
import { focusNoScroll } from './missions/choice'
import { certificateBody } from './missions/registry'
import { useNarrow } from './media'
import { endCelebration, useFinale } from '../state/finale'
import { goToScene } from '../state/ui'
import { useG, useProfile } from '../state/profile'
import { play } from '../audio'
import { setMusicDuck } from '../audio/music'

const ENTER_GRACE_MS = 300

function HappyRobot() {
  return (
    <svg className="vc-robot" viewBox="0 0 100 110" aria-hidden>
      <line x1="50" y1="14" x2="50" y2="28" stroke="#9fb4d8" strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="11" r="7" fill="#ffd75a" stroke="#f0961c" strokeWidth="2" />
      <rect x="14" y="28" width="72" height="56" rx="20" fill="#dfe9fb" stroke="#7e97c7" strokeWidth="3" />
      <rect x="22" y="36" width="56" height="40" rx="14" fill="#2a417c" />
      <path d="M31 55 Q36 45 41 55" fill="none" stroke="#7fe8ff" strokeWidth="4" strokeLinecap="round" />
      <path d="M59 55 Q64 45 69 55" fill="none" stroke="#7fe8ff" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 61 Q50 77 64 61 Z" fill="#fff" stroke="#7fe8ff" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="28" cy="63" r="4" fill="#ff8fb3" opacity="0.8" />
      <circle cx="72" cy="63" r="4" fill="#ff8fb3" opacity="0.8" />
      <g className="vc-arm">
        <path d="M86 62 Q100 54 96 38" fill="none" stroke="#9fb4d8" strokeWidth="6" strokeLinecap="round" />
        <circle cx="96" cy="36" r="6" fill="#dfe9fb" stroke="#7e97c7" strokeWidth="2" />
      </g>
      <path d="M14 62 Q4 68 8 78" fill="none" stroke="#9fb4d8" strokeWidth="6" strokeLinecap="round" />
      <rect x="30" y="84" width="40" height="18" rx="8" fill="#9fb4d8" />
    </svg>
  )
}

export default function VictoryCelebration() {
  const celebrating = useFinale((s) => s.celebrating)
  return celebrating ? <Celebration /> : null
}

function Celebration() {
  const gg = useG()
  const narrow = useNarrow()
  const hoodie = useProfile((s) => s.colors.hoodie)
  const [step, setStep] = useState<'party' | 'certificate'>('party')
  const mountedAt = useRef(performance.now())

  useEffect(() => {
    const t = window.setTimeout(() => play('victory'), 150)
    setMusicDuck(true)
    return () => {
      window.clearTimeout(t)
      setMusicDuck(false)
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (step === 'party') {
        if ((e.code === 'Enter' || e.code === 'NumpadEnter') && performance.now() - mountedAt.current < ENTER_GRACE_MS) {
          e.preventDefault()
          e.stopPropagation()
        }
      } else if (e.code === 'Escape') {
        e.preventDefault()
        endCelebration()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [step])

  const Cert = step === 'certificate' ? certificateBody() : null
  if (step === 'certificate' && Cert) {
    return (
      <div className="vc-root absolute inset-0 z-40 pointer-events-auto" role="dialog" aria-modal="true" aria-label="Победа!">
        <div className="mx-backdrop">
          <div className="mx-root" role="dialog" aria-modal="true" aria-label="Сертификат">
            <Suspense
              fallback={
                <div className="hud-text py-[2.5em] text-center text-[1.4em] font-extrabold text-white" role="status">
                  Зареждане…
                </div>
              }
            >
              <Cert onClose={endCelebration} />
            </Suspense>
          </div>
        </div>
      </div>
    )
  }

  const toLobby = () => {
    endCelebration()
    goToScene('lobby')
  }

  return (
    <div className="vc-root absolute inset-0 z-40 pointer-events-auto" role="dialog" aria-modal="true" aria-label="Победа!">
      <div className="vc-sky pointer-events-none" />
      <div className="vc-rays pointer-events-none" />
      <div className="vc-burst pointer-events-none" />
      <Confetti big />
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={`vc-firework vc-firework-${i} pointer-events-none`} style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      <div className={`vc-stage ${narrow ? 'vc-narrow' : ''}`}>
        <div className="vc-card anim-pop">
          <div className="vc-cast">
            <div className="vc-hero" style={{ ['--vc-glow' as string]: hoodie }}>
              <img className="vc-trophy" src={icon('trophy')} alt="" />
              <div className="vc-hero-avatar">
                <Avatar />
              </div>
            </div>
            <HappyRobot />
          </div>
          <div className="vc-copy">
            <h1 className="vc-title title-gold">Ти победи Глич!</h1>
            <p className="vc-sub">{gg('Ти си истински Кибер герой!', 'Ти си истинска Кибер героиня!')}</p>
            <p className="vc-text">Вече знаеш как да пазиш паролите си, да разпознаваш измами и да сърфираш безопасно.</p>
            <p className="vc-text">{gg('Продължавай да бъдеш смел и внимателен онлайн!', 'Продължавай да бъдеш смела и внимателна онлайн!')}</p>
          </div>
          <div className="vc-actions">
            <button type="button" className="mx-btn mx-btn-gold vc-cert-btn" ref={focusNoScroll} onClick={() => setStep('certificate')}>
              Вземи сертификата
            </button>
            <button type="button" className="mx-btn mx-btn-small vc-lobby-btn" onClick={toLobby}>
              Към лобито
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
