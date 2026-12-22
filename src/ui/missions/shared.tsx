import { useEffect, useRef, useState, type ReactNode } from 'react'
import { closeMission } from '../../state/ui'
import { useProgress } from '../../state/progress'
import { useG } from '../../state/profile'
import { play } from '../../audio/sfx'
import { SHOWCASE } from '../../showcase/boot'
import { focusNoScroll } from './choice'

export const icon = (n: string) => `/assets/icons/${n}.png`

export interface MissionProps {
  /** Called when the mission is finished (after the last answer). */
  onFinish: (perfect: boolean) => void
}

export interface MissionResult {
  perfect: boolean
  /** True when this completion granted rewards (first time). */
  first: boolean
  /** True when this completion finished all missions of its stage. */
  allDone: boolean
  /** Stage of the finished mission (1-based). */
  stage: number
}

export type AnsState = 'idle' | 'correct' | 'wrong' | 'dim'

function isEditable(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable
}

/** Window keydown listener (ignores repeat, modifiers and editable targets). The handler always sees the latest state. */
export function useKeys(handler: (e: KeyboardEvent) => void): void {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.repeat || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return
      if (isEditable(e.target)) return
      ref.current(e)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
}

export function MissionHeader({ img, title, sub, extra }: { img: string; title: string; sub?: string; extra?: ReactNode }) {
  return (
    <div className="mx-head">
      <img src={icon(img)} alt="" className="mx-head-icon" draggable={false} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="mx-title">{title}</div>
        {sub && <div className="mx-sub">{sub}</div>}
      </div>
      {extra}
      <button type="button" className="mx-close" aria-label="Затвори" onClick={closeMission}>
        ✕
      </button>
    </div>
  )
}

export function Dots({ total, current, results }: { total: number; current: number; results: (boolean | null)[] }) {
  return (
    <div className="mx-dots" aria-label={`Въпрос ${Math.min(current + 1, total)} от ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const r = results[i]
        const cls = r === true ? 'mx-dot-ok' : r === false ? 'mx-dot-bad' : i === current ? 'mx-dot-now' : ''
        return <span key={i} className={`mx-dot ${cls}`} />
      })}
    </div>
  )
}

export function RobotTip({ children }: { children: ReactNode }) {
  return (
    <div className="mx-tip">
      <img src={icon('robot')} alt="" className="mx-tip-robot" draggable={false} />
      <div className="mx-tip-bubble">{children}</div>
    </div>
  )
}

export function AnswerButton({
  color,
  badge,
  badgeColor,
  big,
  state = 'idle',
  disabled,
  onClick,
  children,
  hint,
  showcasePick,
  showcaseWrong,
}: {
  color: 'red' | 'blue' | 'green'
  badge?: string
  badgeColor?: string
  big?: boolean
  state?: AnsState
  disabled?: boolean
  onClick: () => void
  children: ReactNode
  hint?: string
  /** showcase autopilot: marks the answer it will pick (rendered only in showcase mode) */
  showcasePick?: boolean
  /** showcase autopilot: marks a wrong answer, for the mistake beats (rendered only in showcase mode) */
  showcaseWrong?: boolean
}) {
  const st = state === 'correct' ? 'mx-ans-correct' : state === 'wrong' ? 'mx-ans-wrong' : state === 'dim' ? 'mx-ans-dim' : ''
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`mx-ans mx-ans-${color} ${big ? 'mx-ans-big' : ''} ${st}`}
      data-showcase-pick={SHOWCASE && showcasePick ? '' : undefined}
      data-showcase-wrong={SHOWCASE && showcaseWrong ? '' : undefined}
    >
      {badge && (
        <span className="mx-badge" style={badgeColor ? { background: badgeColor } : undefined}>
          {badge}
        </span>
      )}
      <span>{children}</span>
      {state === 'correct' && (
        <span className="mx-keyhint" style={{ fontSize: '1.2em' }}>
          ✔
        </span>
      )}
      {hint && state === 'idle' && <span className="mx-keyhint">{hint}</span>}
    </button>
  )
}

const CONFETTI_COLORS = ['#ff5a5a', '#ffd75a', '#4fd35f', '#4b9bff', '#b777ff', '#ff9a3c']

export function Confetti({ big }: { big?: boolean }) {
  const [bits] = useState(() =>
    Array.from({ length: big ? 130 : 46 }, (_, i) => ({
      left: Math.random() * 100,
      delay: -Math.random() * 4,
      dur: 2.6 + Math.random() * 2.4,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rot: Math.random() * 360,
    })),
  )
  return (
    <div className={`mx-confetti ${big ? 'mx-confetti-big' : ''}`} aria-hidden>
      {bits.map((b, i) => (
        <i key={i} style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, background: b.color, transform: `rotate(${b.rot}deg)` }} />
      ))}
    </div>
  )
}

/** Fisher–Yates over [0..n-1]. Uses Math.random so showcase seeding applies. */
export function shuffleIdx(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function shuffled<T>(arr: readonly T[]): T[] {
  return shuffleIdx(arr.length).map((i) => arr[i])
}

/** Whole seconds left. Time only accrues while `running` and the tab is visible; `onExpire` fires once. */
export function useCountdown(seconds: number, opts: { running: boolean; onExpire: () => void }): number {
  const [elapsed, setElapsed] = useState(0)
  const runningRef = useRef(opts.running)
  runningRef.current = opts.running
  const expireRef = useRef(opts.onExpire)
  expireRef.current = opts.onExpire
  const fired = useRef(false)
  const acc = useRef(0)

  useEffect(() => {
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const dt = now - last
      last = now
      if (!runningRef.current || document.hidden || fired.current) return
      acc.current += dt
      setElapsed(acc.current)
      if (acc.current >= seconds * 1000) {
        fired.current = true
        expireRef.current()
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [seconds])

  return Math.max(0, Math.ceil(seconds - elapsed / 1000))
}

export function TimerPill({ left, off }: { left: number; off?: boolean }) {
  const cls = `mx-timer ${left <= 5 ? 'mx-timer-low' : ''} ${off ? 'mx-timer-off' : ''}`
  return (
    <div className={cls} role="timer" aria-label={`Остават ${left} секунди`}>
      <img src={icon('stopwatch')} alt="" draggable={false} />
      <span>{`00:${String(left).padStart(2, '0')}`}</span>
    </div>
  )
}

/** Fail screen for timed missions: the timer ran out without an answer. No rewards, mission not completed. */
export function MissionFailed({ lesson, tip, onRetry }: { lesson: ReactNode; tip: ReactNode; onRetry: () => void }) {
  useKeys((e) => {
    if (e.code === 'Enter') {
      e.preventDefault()
      onRetry()
    }
  })
  const played = useRef(false)
  useEffect(() => {
    if (played.current) return
    played.current = true
    play('wrong')
  }, [])
  return (
    <div className="mx-fail" role="alert">
      <div className="mx-fail-title">⏰ Времето изтече!</div>
      <div className="mx-fail-lesson">{lesson}</div>
      <div className="mx-fail-calm">Не се тревожи — опитай пак!</div>
      <div className="mx-fail-tip">
        <RobotTip>{tip}</RobotTip>
      </div>
      <div className="mx-actions" style={{ justifyContent: 'center' }}>
        <button type="button" className="mx-btn" onClick={onRetry} ref={focusNoScroll}>
          Опитай пак
        </button>
        <button type="button" className="mx-btn mx-btn-small" onClick={closeMission}>
          Затвори
        </button>
      </div>
    </div>
  )
}

// Stage 6 has no in-panel celebration: the winner overlay plays after Glitch's defeat.
const STAGE_CELEBRATION: Record<number, { title: string; sub: string }> = {
  1: { title: 'Завърши Академията на паролите!', sub: 'Етап 2 е отключен!' },
  2: { title: 'Завърши Света на съобщенията!', sub: 'Етап 3 е отключен!' },
  3: { title: 'Завърши Света на личните данни!', sub: 'Етап 4 е отключен!' },
  4: { title: 'Завърши Света на измамите!', sub: 'Етап 5 е отключен!' },
  5: { title: 'Завърши Света на безопасното сърфиране!', sub: 'Етап 6 е отключен!' },
}

const ENTER_GRACE_MS = 300

export function ResultScreen({ result, onCertificate }: { result: MissionResult; onCertificate?: () => void }) {
  const gg = useG()
  const [celebrate, setCelebrate] = useState(false)
  const stage6Done = useProgress((s) => s.stagesCompleted.includes(6))
  const mountedAt = useRef(performance.now())

  const next = () => {
    if (result.allDone && result.stage !== 6 && !celebrate) setCelebrate(true)
    else closeMission()
  }

  // Capture phase: swallow every Enter that must not act (held, modified, or inside the grace), so a focused
  // button cannot turn it into a click.
  const act = useRef<() => void>(() => {})
  act.current = next
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return
      if (isEditable(e.target)) return
      e.preventDefault()
      if (e.repeat || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return
      if (performance.now() - mountedAt.current < ENTER_GRACE_MS) return
      act.current()
    }
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [])

  // reward jingle when the result screen appears
  useEffect(() => {
    if (!result.first) return
    const t = window.setTimeout(() => play('coin'), 250)
    return () => window.clearTimeout(t)
  }, [result])

  useEffect(() => {
    if (celebrate) play('fanfare')
  }, [celebrate])

  if (celebrate) {
    const c = STAGE_CELEBRATION[result.stage] ?? STAGE_CELEBRATION[1]
    return (
      <div className="mx-result" style={{ padding: '1.5em 0 0.5em' }}>
        <Confetti />
        <img src={icon('trophy')} alt="" style={{ width: '6em', height: '6em', margin: '0 auto', animation: 'mx-bob 1.6s ease-in-out infinite' }} draggable={false} />
        <div className="mx-celebrate-title">{c.title}</div>
        <div className="mx-celebrate-sub">{c.sub}</div>
        <button type="button" className="mx-btn mx-btn-gold" onClick={next} ref={focusNoScroll}>
          Продължи
        </button>
      </div>
    )
  }

  const stars = result.perfect ? 3 : 2
  return (
    <div className="mx-result">
      {result.perfect && <Confetti />}
      <div className="mx-result-title">Браво!</div>
      <div className="mx-stars">
        {[0, 1, 2].map((i) => (
          <img key={i} src={icon('star')} alt="" className={i < stars ? '' : 'mx-star-off'} draggable={false} />
        ))}
      </div>
      {result.first ? (
        <div className="mx-rewards">
          <div className="mx-reward">
            <span className="mx-reward-xp">XP</span>+100 XP
          </div>
          <div className="mx-reward" style={{ animationDelay: '0.12s' }}>
            <img src={icon('coin')} alt="" draggable={false} />+25
          </div>
          {result.perfect && (
            <div className="mx-reward" style={{ animationDelay: '0.24s' }}>
              <img src={icon('gem_stone')} alt="" draggable={false} />+1
            </div>
          )}
        </div>
      ) : (
        <div className="mx-note">{gg('Вече си я завършил — само за упражнение!', 'Вече си я завършила — само за упражнение!')}</div>
      )}
      {result.first && !result.perfect && (
        <div className="mx-note" style={{ fontSize: '1.05em', marginTop: '-0.6em' }}>
          Без грешки ще получиш и скъпоценен камък!
        </div>
      )}
      <div style={{ display: 'flex', gap: '0.8em', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
          Продължи
        </button>
        {onCertificate && stage6Done && !result.allDone && (
          <button type="button" className="mx-btn mx-btn-gold" onClick={onCertificate}>
            🏆 Сертификат
          </button>
        )}
      </div>
    </div>
  )
}
