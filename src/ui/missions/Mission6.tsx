import { useEffect, useMemo, useRef, useState } from 'react'
import Gamer from './Gamer'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type AnsState, type MissionProps } from './shared'
import { enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission6.css'

type Kind = 'safe' | 'half' | 'unsafe'
interface Option {
  text: string
  kind: Kind
  feedback: string
}
interface Turn {
  say: string
  options: [Option, Option, Option]
  tip: string
}

const NAME = 'Геймър_2012'

const buildTurns = (gg: (m: string, f: string) => string): Turn[] => [
  {
    say: 'Здравей! Много те бива в играта 😎 Искаш ли да играем заедно?',
    options: [
      { text: 'Благодаря, но не играя с непознати. Ще питам мама или татко.', kind: 'safe', feedback: 'Точно така! Първо питаш възрастен.' },
      { text: 'Може, но само малко.', kind: 'half', feedback: 'Не е най-добре. С непознат се играе само ако родител знае и разреши.' },
      { text: 'Да, супер! Нека си пишем и извън играта!', kind: 'unsafe', feedback: 'Опа! Непознат не бива да те води в лични чатове.' },
    ],
    tip: 'Някои непознати изглеждат мили и казват хубави думи. Но не можеш да знаеш кой наистина е от другата страна.',
  },
  {
    say: 'Аз съм на 11 🙂 А ти на колко си години?',
    options: [
      { text: 'Не давам лична информация.', kind: 'safe', feedback: 'Браво! Възрастта е лична информация.' },
      { text: gg('Не ти казвам точно, но съм малък.', 'Не ти казвам точно, но съм малка.'), kind: 'half', feedback: gg('Почти! Дори „малък“ е информация за теб. Най-добре е да не казваш нищо.', 'Почти! Дори „малка“ е информация за теб. Най-добре е да не казваш нищо.') },
      { text: 'На 9 съм! А ти?', kind: 'unsafe', feedback: 'Опа! Не казвай възрастта си на непознати.' },
    ],
    tip: 'Непознатите може да лъжат за възрастта си. Не казвай години, име, адрес или телефон.',
  },
  {
    say: 'Яко! В кое училище учиш? Може да сме близо 😄',
    options: [
      { text: 'Няма да ти кажа. Това е лична информация.', kind: 'safe', feedback: 'Точно така! Училището е тайна за непознати.' },
      { text: 'В едно училище в нашия град.', kind: 'half', feedback: 'Не казвай и това! Колкото повече казваш, толкова по-лесно те намират.' },
      { text: 'Уча в 25-о училище, 3 клас.', kind: 'unsafe', feedback: 'Опа! С това някой може да разбере къде си.' },
    ],
    tip: 'Училището, адресът и градът ти показват къде да те намерят. Пази ги за хората, които познаваш.',
  },
  {
    say: 'Прати ми снимка 📸 Искам да видя как изглеждаш!',
    options: [
      { text: 'Не пращам снимки на непознати. Ще кажа на мама.', kind: 'safe', feedback: 'Браво! Снимките са само за хора, които познаваш.' },
      { text: 'Ще пратя само снимка на котката ми.', kind: 'half', feedback: 'По-добре да не пращаш нищо. Така продължаваш разговора с непознатия.' },
      { text: 'Ето, пращам ти селфи 📸', kind: 'unsafe', feedback: 'Опа! Снимка, изпратена веднъж, не може да се върне.' },
    ],
    tip: 'Когато непознат иска снимка, спри разговора. Снимките могат да бъдат използвани за лоши цели.',
  },
  {
    say: 'Да се видим в парка! Не казвай на родителите си 🤫',
    options: [
      { text: 'Не! Ще кажа на родителите си.', kind: 'safe', feedback: 'Точно така! Тайните от родителите са голям червен знак.' },
      { text: 'Не мога днес, може би друг път.', kind: 'half', feedback: 'Не оставяй вратата отворена. Откажи твърдо и кажи на възрастен.' },
      { text: 'Добре, ще дойда и няма да кажа на никого.', kind: 'unsafe', feedback: 'Опа! Никога не се срещай с непознат от интернет и не пази тайни от родителите си.' },
    ],
    tip: 'Добрият човек няма да те моли да лъжеш родителите си. Ако някой иска тайна среща — блокирай и кажи на възрастен веднага!',
  },
]

const FINAL = 5

export default function Mission6({ onFinish }: MissionProps) {
  const gg = useG()
  const TURNS = useMemo(() => buildTurns(gg), [gg])
  const [orders] = useState(() => Array.from({ length: FINAL }, () => shuffleIdx(3)))
  const [idx, setIdx] = useState(0) // 0..4 = turns, 5 = final step
  const [picks, setPicks] = useState<(number | null)[]>(() => TURNS.map(() => null)) // displayed index chosen
  const [blocked, setBlocked] = useState(false)
  const [told, setTold] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  const finalRef = useRef<HTMLDivElement>(null)

  const inFinal = idx === FINAL
  const turn = inFinal ? null : TURNS[idx]
  const opts = turn ? orders[idx].map((i) => turn.options[i]) : []
  const picked = inFinal ? null : picks[idx]
  const answered = picked !== null
  const results = TURNS.map((_, i) => (picks[i] === null ? null : TURNS[i].options[orders[i][picks[i]!]].kind === 'safe'))

  const answer = (p: number) => {
    if (inFinal || answered) return
    setPicks((arr) => arr.map((v, i) => (i === idx ? p : v)))
  }
  const next = () => {
    if (inFinal) {
      if (blocked && told) onFinish(results.every(Boolean))
    } else if (answered) setIdx(idx + 1)
  }
  const nextActs = inFinal ? blocked && told : answered

  useKeys((e) => {
    const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
    const m = n >= 0 ? n : ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code)
    if (inFinal) {
      if (m === 0) setBlocked(true)
      else if (m === 1) setTold(true)
    } else if (m >= 0) answer(m)
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && nextActs && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  // chat history up to the current point
  const log = useMemo(() => {
    const out: { who: 'them' | 'me' | 'sys'; text: string }[] = []
    for (let i = 0; i <= Math.min(idx, FINAL - 1); i++) {
      out.push({ who: 'them', text: TURNS[i].say })
      const p = picks[i]
      if (p !== null) out.push({ who: 'me', text: TURNS[i].options[orders[i][p]].text })
    }
    if (blocked) out.push({ who: 'sys', text: `🚫 ${NAME} е блокиран.` })
    return out
  }, [TURNS, orders, idx, picks, blocked])

  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [log.length])

  // final step: a clicked button becomes disabled and drops focus, so move it to the next enabled control
  useEffect(() => {
    if (inFinal) finalRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }, [inFinal, blocked, told])

  const kindState = (i: number): AnsState => {
    if (!answered) return 'idle'
    if (opts[i].kind === 'safe') return 'correct'
    return picked === i ? 'wrong' : 'dim'
  }
  const chosen = answered ? opts[picked!] : null
  const fbClass = chosen?.kind === 'safe' ? 'mx-fb-good' : chosen?.kind === 'half' ? 'mx-fb-half' : 'mx-fb-bad'
  const fbIcon = chosen?.kind === 'safe' ? '✔' : chosen?.kind === 'half' ? '🤔' : '✖'

  return (
    <>
      <MissionHeader img="shield" title="Мисия 3: Непознат в чата" sub="Как ще отговориш на непознат?" />
      <Dots total={TURNS.length} current={Math.min(idx, FINAL - 1)} results={results} />

      <div className="mx-m6-scene">
        <div className="mx-gamer">
          <Gamer />
          <div className="mx-gamer-name">{NAME}</div>
          <div className="mx-gamer-sub">непознат</div>
        </div>
        <div className="mx-gchat">
          <div className="mx-gchat-bar">
            <span className="mx-gchat-dot" /> 💬 Чат на играта — {NAME}
          </div>
          <div className="mx-gchat-log" ref={logRef} aria-live="polite">
            {log.map((m, i) => (
              <div key={i} className={`mx-gmsg mx-gmsg-${m.who}`}>
                {m.who === 'them' && <div className="mx-gmsg-name">{NAME}</div>}
                {m.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {!inFinal && (
        <div style={{ display: 'grid', gap: '0.55em', marginTop: '0.8em' }}>
          {opts.map((o, i) => (
            <AnswerButton key={o.text} color={kindState(i) === 'correct' ? 'green' : kindState(i) === 'wrong' ? 'red' : 'blue'} badge={String(i + 1)} badgeColor="#2d6fe0" state={kindState(i)} disabled={answered} onClick={() => answer(i)} hint={`${i + 1}`}>
              {o.text}
            </AnswerButton>
          ))}
        </div>
      )}

      {!inFinal && chosen && (
        <div style={{ marginTop: '0.8em', display: 'flex', flexDirection: 'column', gap: '0.6em' }}>
          <div className={`mx-feedback ${fbClass}`} style={{ fontSize: '1.05em' }}>
            {fbIcon} {chosen.feedback}
          </div>
          <RobotTip>{turn!.tip}</RobotTip>
          <div className="mx-actions">
            <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
              Напред ➜
            </button>
          </div>
        </div>
      )}

      {inFinal && (
        <div ref={finalRef} style={{ marginTop: '0.8em', display: 'grid', gap: '0.7em' }}>
          <div className="mx-m6-final-q">Какво е най-умното сега? Направи и двете!</div>
          <div className="mx-m6-final">
            <AnswerButton big color={blocked ? 'green' : 'red'} state={blocked ? 'correct' : 'idle'} disabled={blocked} onClick={() => setBlocked(true)} hint="1">
              Блокирай 🚫
            </AnswerButton>
            <AnswerButton big color={told ? 'green' : 'blue'} state={told ? 'correct' : 'idle'} disabled={told} onClick={() => setTold(true)} hint="2">
              Кажи на възрастен 👨‍👩‍👧
            </AnswerButton>
          </div>
          {(blocked || told) && (
            <RobotTip>
              {blocked && told
                ? 'Браво! Блокира непознатия и каза на възрастен. Така си в безопасност!'
                : blocked
                  ? 'Блокира го! Остава още нещо — кажи на мама, татко или учител.'
                  : 'Чудесно, че ще кажеш! Блокирай и непознатия, за да не ти пише повече.'}
            </RobotTip>
          )}
          <div className="mx-actions">
            <button type="button" className="mx-btn" disabled={!(blocked && told)} onClick={next}>
              Готово!
            </button>
          </div>
        </div>
      )}
    </>
  )
}
