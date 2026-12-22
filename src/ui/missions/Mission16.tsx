import { useRef, useState, type ReactNode } from 'react'
import { AnswerButton, MissionHeader, Dots, RobotTip, useKeys, type AnsState, type MissionProps } from './shared'
import { BADGE_NEUTRAL, enterOnButton, useFocusOnChange } from './choice'
import { useG } from '../../state/profile'
import './mission16.css'

type Verdict = 0 | 1 | 2 // Вярно, Измислица, Провери
const VERDICTS = ['Вярно ✔', 'Измислица ✖', 'Провери 🔍'] as const
const TRUE_V = 0
const FAKE_V = 1
const CHECK_V = 2

interface Src {
  name: string
  text: string
}
interface Card {
  headline: string
  source: string
  icon: string
  answer: Verdict
  pic: ReactNode
  tip: string
  fb: string
  why: string
  /** [left, right]; agree = the left one is blue-tinted too */
  checks: [Src, Src]
  agree: boolean
}

const Pic = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <svg className="mx-m16-pic" viewBox="0 0 200 110" role="img" aria-hidden>
    <rect width="200" height="110" fill={bg} />
    {children}
  </svg>
)
const Em = ({ x, y, size, children }: { x: number; y: number; size: number; children: string; }) => (
  <text x={x} y={y} fontSize={size} textAnchor="middle">
    {children}
  </text>
)

const cards = (gg: (m: string, f: string) => string): Card[] => [
  {
    headline: 'Котка пилотира самолет!',
    source: 'смешни-снимки.xyz',
    icon: '🖼️',
    answer: FAKE_V,
    pic: (
      <Pic bg="#bfe3ff">
        <circle cx="168" cy="22" r="12" fill="#ffd75a" />
        <ellipse cx="40" cy="26" rx="22" ry="8" fill="#fff" />
        <ellipse cx="120" cy="18" rx="18" ry="6" fill="#fff" />
        <path d="M30 70 Q40 40 100 44 L170 58 Q180 66 168 76 L60 84 Q34 84 30 70 Z" fill="#e8edf5" />
        <circle cx="92" cy="54" r="15" fill="#fff" />
        <Em x={92} y={62} size={22}>🐱</Em>
      </Pic>
    ),
    tip: 'Снимките могат да се променят! Виж: котката е „залепена“ с бял контур и не пасва на самолета. Котки не пилотират самолети.',
    fb: 'Измислица! Снимката е редактирана.',
    why: 'снимката е редактирана: котката е „залепена“, а котки не пилотират самолети.',
    checks: [
      { name: '🖼️ смешни-снимки.xyz', text: 'Котка пилотира самолет!' },
      { name: '✈️ Авиокомпания (официален сайт)', text: 'Самолетите се управляват само от обучени пилоти.' },
    ],
    agree: false,
  },
  {
    headline: 'В зоопарка се роди малко панда',
    source: 'Новини за деца',
    icon: '📰',
    answer: TRUE_V,
    pic: (
      <Pic bg="#cdeec1">
        <Em x={30} y={50} size={30}>🌳</Em>
        <Em x={170} y={50} size={30}>🌳</Em>
        <Em x={150} y={78} size={26}>🎋</Em>
        <Em x={100} y={72} size={44}>🐼</Em>
        <rect x="10" y="74" width="180" height="6" fill="#a9743a" />
        <rect x="10" y="90" width="180" height="6" fill="#a9743a" />
        {[24, 62, 100, 138, 176].map((x) => (
          <rect key={x} x={x} y="68" width="6" height="40" fill="#8a5a28" />
        ))}
      </Pic>
    ),
    tip: 'Провери кой го е написал: „Новини за деца“ е известен източник, а новината е обикновена и правдоподобна. Затова е вярна.',
    fb: 'Вярно! Надежден източник и реалистична новина.',
    why: 'източникът е надежден и го пише и вторият източник.',
    checks: [
      { name: '📰 Новини за деца', text: 'В зоопарка се роди малко панда.' },
      { name: '🐾 Сайт на зоопарка', text: 'Радваме се да обявим новото ни малко панда!' },
    ],
    agree: true,
  },
  {
    headline: 'Учени: шоколадът прави невидим!',
    source: 'блог от непознат автор',
    icon: '📝',
    answer: FAKE_V,
    pic: (
      <Pic bg="#e8d8f5">
        <Em x={40} y={68} size={34}>🍫</Em>
        <text x="75" y="66" fontSize="26" textAnchor="middle">➜</text>
        <g opacity="0.35">
          <Em x={115} y={70} size={38}>🧑</Em>
        </g>
        <Em x={150} y={42} size={22}>❓</Em>
        <Em x={165} y={84} size={26}>🧪</Em>
      </Pic>
    ),
    tip: 'Провери кой го е написал! Непознат блог и невероятно твърдение — „невидим от шоколад“ е невъзможно!',
    fb: 'Измислица! Звучи невероятно и авторът е непознат.',
    why: 'авторът е непознат, а „невидим от шоколад“ е невъзможно.',
    checks: [
      { name: '📝 блог от непознат автор', text: 'Шоколадът прави невидим!' },
      { name: '🔬 Музей на науката', text: 'Няма храна, която прави човек невидим.' },
    ],
    agree: false,
  },
  {
    headline: 'Утре ще вали дъжд',
    source: 'Метеорологична служба',
    icon: '🌦️',
    answer: TRUE_V,
    pic: (
      <Pic bg="#cfdaea">
        <Em x={100} y={52} size={48}>🌧️</Em>
        <Em x={150} y={92} size={30}>☂️</Em>
        {[40, 70, 130, 160].map((x, i) => (
          <line key={x} x1={x} y1={64 + (i % 2) * 8} x2={x - 4} y2={78 + (i % 2) * 8} stroke="#4b9bff" strokeWidth="3" strokeLinecap="round" />
        ))}
      </Pic>
    ),
    tip: 'Метеорологичната служба е надеждна за времето. Но дори там винаги е добре да погледнеш и втори източник.',
    fb: 'Вярно! Прогнозата е от надежден източник.',
    why: 'прогнозата е от надеждна служба и втората прогноза я потвърждава.',
    checks: [
      { name: '🌦️ Метеорологична служба', text: 'Утре ще вали дъжд.' },
      { name: '☂️ Втора прогноза за времето', text: 'Утре: облачно, дъжд следобед.' },
    ],
    agree: true,
  },
  {
    headline: 'Ако не споделиш това, телефонът ти ще се развали!',
    source: 'верижно съобщение',
    icon: '🔗',
    answer: FAKE_V,
    pic: (
      <Pic bg="#ffe3e3">
        <rect x="75" y="10" width="50" height="90" rx="9" fill="#1b2547" />
        <rect x="80" y="18" width="40" height="72" rx="4" fill="#fff" />
        <Em x={100} y={40} size={18}>⚠️</Em>
        <rect x="85" y="50" width="30" height="5" rx="2" fill="#e5454c" />
        <rect x="85" y="60" width="26" height="5" rx="2" fill="#e5454c" />
        <rect x="85" y="70" width="30" height="5" rx="2" fill="#e5454c" />
        <Em x={40} y={64} size={26}>📨</Em>
        <Em x={160} y={64} size={26}>📨</Em>
      </Pic>
    ),
    tip: 'Верижните съобщения лъжат! Те плашат и искат да ги пратиш на всички. Не ги споделяй — кажи на възрастен.',
    fb: 'Измислица! Верижно съобщение, което плаши.',
    why: 'верижните съобщения плашат и лъжат — телефонът не се разваля от неразпратено съобщение.',
    checks: [
      { name: '🔗 верижно съобщение', text: 'Ако не споделиш това, телефонът ти ще се развали!' },
      { name: '📱 Сервиз за телефони', text: 'Телефонът не се разваля, ако не споделиш съобщение.' },
    ],
    agree: false,
  },
  {
    headline: 'Нова игра дава безплатни диаманти на всички!',
    source: 'най-добри-игри-безплатно.xyz',
    icon: '🎮',
    answer: CHECK_V,
    pic: (
      <Pic bg="#d9f1ff">
        <Em x={100} y={66} size={50}>💎</Em>
        <Em x={50} y={80} size={24}>💎</Em>
        <Em x={150} y={80} size={24}>💎</Em>
        <rect x="58" y="12" width="84" height="22" rx="11" fill="#ff9a3c" />
        <text x="100" y="28" fontSize="13" fontWeight="900" fill="#fff" textAnchor="middle">БЕЗПЛАТНО!</text>
      </Pic>
    ),
    tip: gg('Когато не си сигурен — провери! Сравни с втори източник и попитай възрастен, преди да кликнеш.', 'Когато не си сигурна — провери! Сравни с втори източник и попитай възрастен, преди да кликнеш.'),
    fb: 'Браво! Тук е най-добре да провериш.',
    why: '',
    checks: [
      { name: '🎮 най-добри-игри-безплатно.xyz', text: 'Безплатни диаманти за всички! Кликни и вземи!' },
      { name: '🏷️ Официалният сайт на играта', text: 'Диаманти се получават само в играта. Не въвеждай данните си никъде другаде.' },
    ],
    agree: false,
  },
]

const WRONG_FB = ['Опа! Не се доверявай на всичко, което виждаш. Виж източника.', 'Не точно. Виж кой го е написал — това е надежден източник.']
const WRONG_FB_CHECK = ['Опа! Не всичко безплатно е истина. Първо провери!', 'Може би, но първо провери! Сравни с втори източник, преди да решиш.']

export default function Mission16({ onFinish }: MissionProps) {
  const gg = useG()
  const CARDS = cards(gg)
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>(Array(6).fill(null))
  const [picked, setPicked] = useState<Verdict | null>(null)
  const [asked, setAsked] = useState(false)
  const nextRef = useRef<HTMLButtonElement>(null)
  const askRef = useRef<HTMLButtonElement>(null)

  const card = CARDS[step]
  const checking = picked === CHECK_V
  const ready = picked !== null && (!checking || asked)
  useFocusOnChange(nextRef, ready ? step : null)
  useFocusOnChange(askRef, checking && !asked ? step : null)

  const answer = (v: Verdict) => {
    if (picked !== null) return
    setPicked(v)
    setResults((r) => r.map((x, k) => (k === step ? v === card.answer || v === CHECK_V : x)))
  }

  const next = () => {
    if (!ready) return
    if (step === CARDS.length - 1) {
      onFinish(results.every((r) => r === true))
      return
    }
    setStep(step + 1)
    setPicked(null)
    setAsked(false)
  }

  useKeys((e) => {
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (enterOnButton(e)) return
      e.preventDefault()
      if (checking && !asked) setAsked(true)
      else next()
      return
    }
    const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code)
    if (!m) return
    answer((Number(m[1]) - 1) as Verdict)
    e.preventDefault()
  })

  const state = (v: Verdict): AnsState => {
    if (picked === null) return 'idle'
    if (checking) return v === CHECK_V ? 'correct' : 'dim'
    if (v === card.answer) return 'correct'
    if (v === picked) return 'wrong'
    return 'dim'
  }

  let fbText = ''
  let fbClass = 'mx-fb-good'
  let fbMark = '✔'
  if (picked !== null) {
    if (checking) {
      fbText = card.answer === CHECK_V ? card.fb : `Браво, че провери! Оказа се, че е ${card.answer === FAKE_V ? 'измислица' : 'вярно'}, защото ${card.why}`
    } else if (picked === card.answer) {
      fbText = card.fb
    } else if (card.answer === CHECK_V) {
      fbText = `${WRONG_FB_CHECK[picked]} Тук най-добре е да провериш.`
      fbClass = picked === FAKE_V ? 'mx-fb-half' : 'mx-fb-bad'
      fbMark = picked === FAKE_V ? '🤔' : '✖'
    } else {
      fbText = `${WRONG_FB[picked]} ${card.fb}`
      fbClass = 'mx-fb-bad'
      fbMark = '✖'
    }
  }

  return (
    <>
      <MissionHeader img="check_mark_button" title="Мисия 3: Истина или измислица?" sub="Новина ли е, или е измислица? Провери, преди да повярваш." />
      <Dots total={6} current={step} results={results} />

      <div className="mx-m16-body mx-slide" key={step}>
        <div className="mx-m4-q">
          {step + 1}. Вярно ли е това?
        </div>
        <div className="mx-m16-card">
          <div className="mx-m16-src">
            <span className="mx-m16-src-ico" aria-hidden>
              {card.icon}
            </span>
            <div>
              <span className="mx-m16-src-lab">Източник</span>
              <span className="mx-m16-src-name">{card.source}</span>
            </div>
          </div>
          {card.pic}
          <div className="mx-m16-head">{card.headline}</div>
        </div>
        <div className="mx-m3-answers">
          {VERDICTS.map((label, i) => {
            const st = state(i as Verdict)
            return (
              <AnswerButton key={label} color={st === 'correct' ? 'green' : st === 'wrong' ? 'red' : 'blue'} badge={String(i + 1)} badgeColor={BADGE_NEUTRAL} state={st} disabled={picked !== null} onClick={() => answer(i as Verdict)} hint={String(i + 1)}>
                {label}
              </AnswerButton>
            )
          })}
        </div>

        {checking && (
          <div className="mx-m16-check mx-slide">
            <div className="mx-m13-strip-sub" style={{ fontSize: '1.2em', fontWeight: 900, color: '#ffd75a' }}>
              🔍 Проверяваме с втори източник
            </div>
            <div className="mx-m16-cmp">
              {card.checks.map((s, i) => (
                <div key={s.name} className={`mx-m16-src2 ${i === 1 || card.agree ? 'mx-m16-src2-b' : ''}`}>
                  <div className="mx-m16-src2-name">{s.name}</div>„{s.text}“
                </div>
              ))}
            </div>
            {!asked && (
              <button type="button" ref={askRef} className="mx-btn" style={{ alignSelf: 'center' }} onClick={() => setAsked(true)}>
                🙋 Питам възрастен
              </button>
            )}
            {asked && <div className="mx-feedback mx-fb-good" style={{ fontSize: '1.05em' }}>👨‍👩‍👧 Възрастният помогна да сравните двата източника.</div>}
          </div>
        )}

        {ready && (
          <>
            <div className={`mx-feedback ${fbClass}`} style={{ fontSize: '1.05em' }}>
              {fbMark} {fbText}
            </div>
            <RobotTip>{card.tip}</RobotTip>
          </>
        )}
        {picked === null && <RobotTip>Виж източника и снимката. Кой го е написал? Звучи ли реалистично?</RobotTip>}
      </div>

      {ready && (
        <div className="mx-actions" style={{ marginTop: '0.8em' }}>
          <button type="button" ref={nextRef} className="mx-btn" onClick={next}>
            {step === CARDS.length - 1 ? 'Готово!' : 'Напред ➜'}
          </button>
        </div>
      )}
    </>
  )
}
