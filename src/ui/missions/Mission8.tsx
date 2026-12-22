import { useState, type ReactNode } from 'react'
import { AnswerButton, Dots, MissionHeader, RobotTip, icon, useKeys, type AnsState, type MissionProps } from './shared'
import { choiceColor, enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission8.css'

/* ---------- avatars (simple SVG placeholders, all fictional) ---------- */
function PhotoAvatar() {
  return (
    <svg viewBox="0 0 100 100" aria-label="Истинска снимка">
      <rect width="100" height="100" fill="#cfe3ff" />
      <path d="M18 100c0-22 14-34 32-34s32 12 32 34z" fill="#e4572e" />
      <circle cx="50" cy="42" r="22" fill="#f6c9a0" />
      <path d="M27 40c0-18 12-26 24-26s23 8 23 26c-6-8-14-12-24-12s-16 4-23 12z" fill="#5a3a22" />
      <circle cx="42" cy="44" r="2.6" fill="#222" />
      <circle cx="58" cy="44" r="2.6" fill="#222" />
      <path d="M42 54q8 7 16 0" stroke="#a24a2e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
function CartoonAvatar() {
  return (
    <svg viewBox="0 0 100 100" aria-label="Анимационен герой">
      <rect width="100" height="100" fill="#d7c7ff" />
      <path d="M20 40l-6-22 20 10zM80 40l6-22-20 10z" fill="#2f6fe0" />
      <ellipse cx="50" cy="56" rx="32" ry="30" fill="#4b9bff" />
      <ellipse cx="50" cy="66" rx="18" ry="13" fill="#bfe0ff" />
      <circle cx="38" cy="48" r="8" fill="#fff" />
      <circle cx="62" cy="48" r="8" fill="#fff" />
      <circle cx="40" cy="49" r="4" fill="#1b2a5a" />
      <circle cx="60" cy="49" r="4" fill="#1b2a5a" />
      <circle cx="46" cy="64" r="2" fill="#1b2a5a" />
      <circle cx="54" cy="64" r="2" fill="#1b2a5a" />
      <path d="M43 72q7 5 14 0" stroke="#1b2a5a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
function HouseAvatar() {
  return (
    <svg viewBox="0 0 100 100" aria-label="Снимка пред къщата">
      <rect width="100" height="100" fill="#bfe6ff" />
      <rect y="78" width="100" height="22" fill="#6cc46a" />
      <rect x="18" y="42" width="64" height="40" fill="#f4d9a8" />
      <path d="M12 44L50 14l38 30z" fill="#c4533d" />
      <rect x="44" y="58" width="14" height="24" fill="#7a4a2a" />
      <rect x="24" y="52" width="14" height="14" fill="#9fd4ff" />
      <rect x="62" y="52" width="14" height="14" fill="#9fd4ff" />
      <rect x="66" y="70" width="10" height="8" fill="#fff" />
      <text x="71" y="77" fontSize="7" fontWeight="900" textAnchor="middle" fill="#14264f">12</text>
    </svg>
  )
}
function NoAvatar() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <rect width="100" height="100" fill="rgba(150,190,255,0.25)" />
      <text x="50" y="62" fontSize="40" fontWeight="900" textAnchor="middle" fill="#9fc4ff">?</text>
    </svg>
  )
}
const AVATARS = [PhotoAvatar, CartoonAvatar, HouseAvatar]

/* ---------- data ---------- */
interface Opt {
  label: ReactNode
  text: string
  safe: boolean
  why: string
}
interface Step {
  title: string
  q: string
  options: Opt[]
}

const NICK: Step = {
  title: 'Псевдоним',
  q: 'Кое име ще избереш за профила си?',
  options: [
    { label: 'Ivan_Petrov_2016_Sofia', text: 'Ivan_Petrov_2016_Sofia', safe: false, why: 'Това име издава истинското ти име, годината на раждане и града. Измисли име, което не казва нищо за теб!' },
    { label: 'СинДракон77', text: 'СинДракон77', safe: true, why: 'Супер! Измислено име, което не издава нищо за теб.' },
    { label: 'Иван от 3Б клас', text: 'Иван от 3Б клас', safe: false, why: 'Името и класът помагат да те намерят в училище. Не използвай истинското си име!' },
  ],
}
const AVATAR: Step = {
  title: 'Аватар',
  q: 'Каква картинка ще сложиш?',
  options: [
    { label: 'Моя снимка', text: 'Моя снимка', safe: false, why: 'Снимката показва как изглеждаш на всички. Използвай рисуван герой!' },
    { label: 'Анимационен герой', text: 'Анимационен герой', safe: true, why: 'Браво! Рисуван герой не показва как изглеждаш.' },
    { label: 'Снимка пред къщата ни', text: 'Снимка пред къщата ни', safe: false, why: 'На такава снимка се вижда къде живееш — дори с номера на къщата!' },
  ],
}
const VIS: Step = {
  title: 'Кой ме вижда',
  q: 'Кой ще вижда профила ти?',
  options: [
    { label: 'Публичен — всички ме виждат', text: 'Публичен', safe: false, why: 'При „Публичен“ те вижда всеки, и непознати. По-добре само приятели.' },
    { label: 'Само приятели, които познавам', text: 'Само приятели', safe: true, why: 'Точно така! Само хора, които познаваш, виждат профила ти.' },
  ],
}
const STEPS = [NICK, AVATAR, VIS]

interface Field {
  id: 'school' | 'phone' | 'hobby'
  label: string
  value: string
  safe: boolean
  why: string
}
const FIELDS: Field[] = [
  { id: 'school', label: 'Училище', value: '125 СУ', safe: false, why: 'Училището показва къде си всеки ден. Остави го празно!' },
  { id: 'phone', label: 'Телефон', value: '0888 123 456', safe: false, why: 'Телефонът никога не се слага в профил. Остави го празно!' },
  { id: 'hobby', label: 'Хоби', value: 'Рисуване и колелета', safe: true, why: 'Хобито е безопасно и забавно за споделяне.' },
]

/** Град is mandatory: the kid must pick one of these (real city = unsafe, made-up city = safe). */
const CITY_OPTS = [
  { id: 'real', label: 'София — моят истински град', value: 'София', safe: false, why: 'Истинският град помага на непознати да те намерят. Ако полето е задължително, напиши измислен град!' },
  { id: 'fake', label: 'Вълшебноград — измислен град', value: 'Вълшебноград ✨', safe: true, why: 'Браво! Измисленият град не издава къде живееш.' },
] as const
type CityId = (typeof CITY_OPTS)[number]['id']

export default function Mission8({ onFinish }: MissionProps) {
  const gg = useG()
  const [step, setStep] = useState(0) // 0..2 option steps, 3 fields, 4 done
  const [choice, setChoice] = useState<(number | null)[]>([null, null, null])
  const [fields, setFields] = useState<Record<string, boolean>>({})
  const [city, setCity] = useState<CityId | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [note, setNote] = useState<{ safe: boolean; text: string } | null>(null)

  const nickOpt = choice[0] !== null ? NICK.options[choice[0]] : null
  const avOpt = choice[1] !== null ? AVATAR.options[choice[1]] : null
  const visOpt = choice[2] !== null ? VIS.options[choice[2]] : null
  const unsafeFields = FIELDS.some((f) => fields[f.id] && !f.safe) || city === 'real'
  const cityOpt = CITY_OPTS.find((c) => c.id === city) ?? null

  const score = (nickOpt?.safe ? 1 : 0) + (avOpt?.safe ? 1 : 0) + (visOpt?.safe ? 1 : 0) + (step >= 3 && city === 'fake' && !unsafeFields ? 1 : 0)
  const meterColor = score <= 1 ? '#e5454c' : score <= 3 ? '#ffb13c' : '#3fc656'
  const meterLabel = score <= 1 ? 'Ниска' : score <= 3 ? 'Средна' : 'Висока'

  const results = [0, 1, 2].map((i) => {
    const c = choice[i]
    return c === null ? null : STEPS[i].options[c].safe
  })
  const dotResults: (boolean | null)[] = [...results, step >= 4 ? true : null]

  const pickOption = (i: number) => {
    if (step > 2) return
    const o = STEPS[step].options[i]
    if (!o) return
    setChoice((c) => c.map((v, k) => (k === step ? i : v)))
    setNote({ safe: o.safe, text: o.why })
    if (!o.safe) setMistakes((m) => m + 1)
  }
  const toggleField = (id: string) => {
    if (step !== 3) return
    const f = FIELDS.find((x) => x.id === id)
    if (!f) return
    const on = !fields[id]
    setFields((s) => ({ ...s, [id]: on }))
    if (on) {
      setNote({ safe: f.safe, text: f.why })
      if (!f.safe) setMistakes((m) => m + 1)
    } else setNote(null)
  }
  const pickCity = (id: CityId) => {
    if (step !== 3 || city === id) return
    const o = CITY_OPTS.find((c) => c.id === id)
    if (!o) return
    setCity(id)
    setNote({ safe: o.safe, text: o.why })
    if (!o.safe) setMistakes((m) => m + 1)
  }
  const canNext = step <= 2 ? choice[step] !== null && STEPS[step].options[choice[step]!].safe : step === 3 && city === 'fake' && !unsafeFields
  const next = () => {
    if (!canNext) return
    setNote(null)
    setStep(step + 1)
  }

  useKeys((e) => {
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code)
    const k = n >= 0 ? n : ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5'].indexOf(e.code)
    if (k >= 0) {
      if (step <= 2) pickOption(k)
      else if (step === 3) {
        if (k < 2) pickCity(CITY_OPTS[k].id)
        else if (FIELDS[k - 2]) toggleField(FIELDS[k - 2].id)
      }
    } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !enterOnButton(e)) {
      e.preventDefault()
      if (step === 4) onFinish(mistakes === 0)
      else next()
    }
  })

  const stateFor = (i: number): AnsState => {
    if (choice[step] === i) return STEPS[step].options[i].safe ? 'correct' : 'wrong'
    return 'idle'
  }

  const shown = (f: Field) => step >= 3 && fields[f.id]
  const Av = avOpt ? AVATARS[choice[1]!] : NoAvatar
  const anyUnsafe = (nickOpt && !nickOpt.safe) || (avOpt && !avOpt.safe) || (visOpt && !visOpt.safe) || unsafeFields
  const done = step === 4
  const preview = (
    <div className={`mx-profile ${done ? 'mx-profile-safe' : anyUnsafe ? 'mx-profile-risk' : ''}`}>
      {done && (
        <div className="mx-profile-badge">
          <img src={icon('shield')} alt="" draggable={false} /> Безопасен профил
        </div>
      )}
      <div className="mx-profile-av">
        <Av />
      </div>
      <div className="mx-profile-nick">{nickOpt ? nickOpt.text : '— име —'}</div>
      <div className="mx-profile-vis">{visOpt ? (visOpt.safe ? '👥 Само приятели' : '🌍 Публичен') : '👁 Кой ме вижда?'}</div>
      <ul className="mx-profile-fields">
        <li className={step >= 3 && cityOpt ? (cityOpt.safe ? '' : 'mx-pf-bad') : 'mx-pf-empty'}>
          <b>Град:</b> {step >= 3 && cityOpt ? cityOpt.value : '—'}
        </li>
        {FIELDS.map((f) => (
          <li key={f.id} className={shown(f) ? (f.safe ? '' : 'mx-pf-bad') : 'mx-pf-empty'}>
            <b>{f.label}:</b> {shown(f) ? f.value : '—'}
          </li>
        ))}
      </ul>
      <div className="mx-profile-meter">
        <div className="mx-meter-label" style={{ fontSize: '1em' }}>
          <span>🛡 Защита</span>
          <span style={{ color: meterColor }}>{meterLabel}</span>
        </div>
        <div className="mx-meter-bar" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="mx-meter-seg" style={i < score ? { background: meterColor, boxShadow: `0 0 0.6em ${meterColor}` } : undefined} />
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <>
      <MissionHeader img="shield" title="Мисия 2: Безопасният профил" sub="Направи си профил за игра, който пази тайните ти." />
      <Dots total={4} current={Math.min(step, 3)} results={dotResults} />

      <div className="mx-m8-grid">
        <div className="mx-m8-main">
          {done ? (
            <>
              <div className="mx-feedback mx-fb-good" role="status">✔ Профилът ти е безопасен!</div>
              <RobotTip>Браво! Измислено име, рисуван герой, само приятели и никакви лични данни — така си {gg('защитен', 'защитена')}.</RobotTip>
              <div className="mx-actions">
                <button type="button" className="mx-btn" onClick={() => onFinish(mistakes === 0)} ref={focusNoScroll}>
                  Готово!
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mx-m4-q" key={step}>
                {step + 1}. {step <= 2 ? STEPS[step].q : 'Кои неща ще попълниш в профила?'}
              </div>
              {step <= 2 ? (
                <div className="mx-m8-opts">
                  {STEPS[step].options.map((o, i) => {
                    const A = AVATARS[i]
                    return (
                      <AnswerButton key={`${step}-${i}`} color={choiceColor(stateFor(i))} state={stateFor(i)} onClick={() => pickOption(i)} hint={`${i + 1}`}>
                        {step === 1 && (
                          <span className="mx-opt-av">
                            <A />
                          </span>
                        )}
                        {o.label}
                      </AnswerButton>
                    )
                  })}
                </div>
              ) : (
                <div className="mx-m8-opts">
                  <div className="mx-req-label">
                    Град <span className="mx-req-star" aria-hidden>*</span> <span className="mx-req-tag">задължително</span>
                  </div>
                  <div role="radiogroup" aria-label="Град (задължително)" className="mx-m8-opts">
                    {CITY_OPTS.map((c, i) => {
                      const on = city === c.id
                      return (
                        <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => pickCity(c.id)} className={`mx-check ${on ? (c.safe ? 'mx-check-ok' : 'mx-check-bad') : ''}`}>
                          <span className="mx-check-box mx-radio-box">{on ? (c.safe ? '✔' : '✖') : ''}</span>
                          {c.label}
                          <span className="mx-keyhint">{i + 1}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="mx-req-label mx-req-opt">Не е задължително — остави празно:</div>
                  {FIELDS.map((f, i) => {
                    const on = !!fields[f.id]
                    return (
                      <button key={f.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggleField(f.id)} className={`mx-check ${on ? (f.safe ? 'mx-check-ok' : 'mx-check-bad') : ''}`}>
                        <span className="mx-check-box">{on ? (f.safe ? '✔' : '✖') : ''}</span>
                        {f.label}
                        <span className="mx-keyhint">{i + 3}</span>
                      </button>
                    )
                  })}
                </div>
              )}

              {note && (
                <div className={`mx-feedback ${note.safe ? 'mx-fb-good' : 'mx-fb-half'}`} role="status" style={{ fontSize: '1.05em' }}>
                  {note.safe ? '✔' : '🤔'} {note.text}
                </div>
              )}
              {step === 3 && city !== 'fake' ? (
                <RobotTip>Ако полето е задължително, напиши измислен град! Така никой не знае къде живееш.</RobotTip>
              ) : (
                note && !note.safe && <RobotTip>Не е беда, можеш да промениш избора си!</RobotTip>
              )}

              <div className="mx-actions">
                <button type="button" className="mx-btn" disabled={!canNext} onClick={next}>
                  {step === 3 ? 'Запази профила' : 'Напред ➜'}
                </button>
              </div>
            </>
          )}
        </div>
        <div className="mx-m8-side">{preview}</div>
      </div>
    </>
  )
}
