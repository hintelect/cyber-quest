import { useEffect, useRef, useState } from 'react'
import { STAGES } from '../../data/stages'
import { useG, useProfile } from '../../state/profile'
import { useProgress } from '../../state/progress'
import { AnswerButton, RobotTip, icon, useKeys } from './shared'
import { NICKNAMES, readNickname, saveNickname } from './nickname'
import { SHORT_NAMES, downloadCertificate } from './certificatePng'
import { focusNoScroll } from './choice'
import './certificate.css'

function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
}

export default function CertificateScreen({ onClose }: { onClose: () => void }) {
  const gg = useG()
  const girl = useProfile((s) => s.gender === 'girl')
  const xp = useProgress((s) => s.xp)
  const completed = useProgress((s) => s.stagesCompleted)
  const [nick, setNick] = useState<string | null>(readNickname)
  const [busy, setBusy] = useState(false)
  const [date] = useState(today)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const pick = (n: string) => {
    saveNickname(n)
    setNick(n)
  }

  useKeys((e) => {
    if (nick) return
    const m = /^(?:Digit|Numpad)([1-8])$/.exec(e.code)
    if (m) pick(NICKNAMES[Number(m[1]) - 1])
  })

  const download = async () => {
    if (busy || !nick) return
    setBusy(true)
    await downloadCertificate({ nick, date, xp, done: completed, girl })
    if (mounted.current) setBusy(false)
  }

  if (!nick) {
    return (
      <div className="mx-cert-pick">
        <div className="mx-title" style={{ textAlign: 'center', fontSize: '1.9em' }}>
          Избери име на героя
        </div>
        <div className="mx-cert-nicks">
          {NICKNAMES.map((n, i) => (
            <AnswerButton key={n} color="blue" badge={String(i + 1)} badgeColor="#2d6fe0" onClick={() => pick(n)}>
              {n}
            </AnswerButton>
          ))}
        </div>
        <RobotTip>Използвай измислено име, не истинското!</RobotTip>
        <div style={{ textAlign: 'right' }}>
          <button type="button" className="mx-btn mx-btn-small" onClick={onClose}>
            Назад
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-cert-wrap">
      <div className="mx-cert">
        <img src={icon('trophy')} alt="" className="mx-cert-trophy" draggable={false} />
        <div className="mx-cert-title">{gg('Сертификат — Кибер герой', 'Сертификат — Кибер героиня')}</div>
        <div className="mx-cert-sub">Този сертификат се присъжда на</div>
        <div className="mx-cert-nick">{nick}</div>
        <div className="mx-cert-sub">за победата над Глич и завършването на всички 6 етапа!</div>
        <div className="mx-cert-badges">
          {STAGES.map((st, i) => {
            const done = completed.includes(st.id)
            return (
              <div key={st.id} className="mx-cert-badge">
                <div className="mx-cert-medal" style={done ? { background: st.color, color: '#14264f' } : undefined}>
                  {st.id}
                </div>
                <div className="mx-cert-badge-name">{SHORT_NAMES[i]}</div>
              </div>
            )
          })}
        </div>
        <div className="mx-cert-foot">
          <span>Дата: {date}</span>
          <span className="mx-cert-xp">⭐ {xp} XP</span>
        </div>
      </div>
      <RobotTip>{gg('Браво, кибер герой!', 'Браво, кибер героиньо!') + ' Изтегли сертификата и го покажи на семейството си.'}</RobotTip>
      <div className="mx-cert-actions">
        <button type="button" className="mx-btn mx-btn-small" onClick={() => setNick(null)}>
          Смени името
        </button>
        <button type="button" className="mx-btn mx-btn-gold" ref={focusNoScroll} disabled={busy} onClick={download}>
          Изтегли сертификата
        </button>
        <button type="button" className="mx-btn mx-btn-small" onClick={onClose}>
          Затвори
        </button>
      </div>
    </div>
  )
}
