import { useState } from 'react'
import Scammer from './Scammer'
import { AnswerButton, Dots, MissionFailed, MissionHeader, RobotTip, TimerPill, shuffleIdx, useCountdown, useKeys, type MissionProps } from './shared'
import { BADGE_NEUTRAL, LETTERS, choiceColor, choiceState, enterOnButton } from './choice'
import './mission3.css'

type Kind = 'good' | 'half' | 'bad'
interface Option {
  text: string
  kind: Kind
  feedback: string
}
interface Scenario {
  emoji: string
  title: string
  text: string
  link?: string
  chat?: { name: string; text: string }
  speech: string
  options: [Option, Option, Option]
  tip: string
  timeoutText: string
}

const SCENARIOS: Scenario[] = [
  {
    emoji: '🎁',
    title: 'Безплатен ексклузивен скин!',
    text: 'Само днес! Въведи паролата си, за да го получиш.',
    link: 'game-reward.xyz',
    speech: 'Хей! Сподели паролата си, за да получиш специален скин в играта!',
    options: [
      { text: 'Ще въведа паролата си.', kind: 'bad', feedback: 'Опа! Така измамникът взима акаунта ти.' },
      { text: 'Ще попитам приятел дали е истинско.', kind: 'half', feedback: 'Добра идея е да питаш, но приятелят може също да не знае. Най-добре е да питаш родител.' },
      { text: 'Няма да въвеждам нищо. Ще кажа на родител.', kind: 'good', feedback: 'Точно така! Не въвеждаш парола и питаш възрастен.' },
    ],
    tip: 'Истинските игри никога не искат паролата ти за подарък. „Безплатно“ и „само днес“ са стар трик на измамниците!',
    timeoutText: 'Времето свърши! Ако се колебаеш, просто не въвеждай нищо.',
  },
  {
    emoji: '💬',
    title: 'Съобщение от „приятел“',
    text: 'Получаваш съобщение в чата на играта.',
    chat: { name: 'Ники_2015 (нов акаунт)', text: 'Дай ми паролата си, искам да ти помогна да вдигнеш ниво!' },
    speech: 'Аз съм, твоят приятел! Бързо, дай ми паролата!',
    options: [
      { text: 'Ще му дам паролата. Той ми е приятел!', kind: 'bad', feedback: 'Опа! Дори приятел не трябва да знае паролата ти. Може да е измамник.' },
      { text: 'Ще кажа „не“, но няма да казвам на никого.', kind: 'half', feedback: 'Браво, че отказваш! Но кажи и на възрастен — акаунтът на приятеля може да е откраднат.' },
      { text: 'Няма да я споделя. Ще кажа „не“ и ще попитам родител.', kind: 'good', feedback: 'Точно така! Паролата е само твоя тайна.' },
    ],
    tip: 'Паролата е тайна — не я казвай на никого, освен на родителите си. Измамниците се правят на приятели!',
    timeoutText: 'Времето свърши! Паролата не се дава на никого — дори да те притискат.',
  },
  {
    emoji: '🔐',
    title: 'Влез отново в играта',
    text: 'Твоят акаунт има проблем! Влез бързо, за да не го загубиш.',
    link: 'gaame-login.co',
    speech: 'Бързо! Акаунтът ти ще изчезне. Влез тук и напиши паролата!',
    options: [
      { text: 'Ще напиша паролата си бързо.', kind: 'bad', feedback: 'Опа! Това е фалшива страница — така крадат пароли.' },
      { text: 'Ще напиша само потребителското си име.', kind: 'half', feedback: 'Не е добре. Най-безопасно е да не пишеш нищо на такава страница.' },
      { text: 'Адресът е странен. Няма да пиша нищо и ще кажа на възрастен.', kind: 'good', feedback: 'Точно така! „gaame“ с две „a“ е фалшив адрес.' },
    ],
    tip: 'Погледни адреса! „gaame-login.co“ прилича на истинския, но е различен. Измамниците бързат, за да не помислиш.',
    timeoutText: 'Времето свърши! Не пишеш нищо, когато адресът е странен.',
  },
]

const TIME_LIMIT = 15

/** Displayed index of the good option under a given order. */
const goodPos = (sc: Scenario, order: number[]) => order.findIndex((i) => sc.options[i].kind === 'good')

/** A random option order per scenario; re-rolled until the good option is not at the same position in all three. */
function makeOrders(): number[][] {
  for (;;) {
    const orders = SCENARIOS.map(() => shuffleIdx(3))
    const pos = orders.map((o, i) => goodPos(SCENARIOS[i], o))
    if (new Set(pos).size > 1) return orders
  }
}

/** Wrapper: "Опитай пак" remounts the run, so shuffles, timers and results are all fresh. */
export default function Mission3({ onFinish }: MissionProps) {
  const [run, setRun] = useState(0)
  return <Mission3Run key={run} onFinish={onFinish} onRetry={() => setRun((r) => r + 1)} />
}

const TITLE = 'Мисия 3: Тайната на акаунта'
const SUB = 'Не споделяй паролата си! Избери бързо.'

function Mission3Run({ onFinish, onRetry }: MissionProps & { onRetry: () => void }) {
  const [orders] = useState(makeOrders)
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>(() => SCENARIOS.map(() => null))
  const [failed, setFailed] = useState(false)

  if (failed) {
    const sc = SCENARIOS[idx]
    return (
      <>
        <MissionHeader img="envelope" title={TITLE} sub={SUB} extra={<TimerPill left={0} off />} />
        <MissionFailed lesson={sc.timeoutText} tip={sc.tip} onRetry={onRetry} />
      </>
    )
  }

  const last = idx === SCENARIOS.length - 1
  return (
    <Round
      key={idx}
      idx={idx}
      order={orders[idx]}
      results={results}
      last={last}
      failed={failed}
      onExpire={() => setFailed(true)}
      onAnswer={(good) => setResults((r) => r.map((v, i) => (i === idx ? good : v)))}
      onNext={() => {
        if (last) onFinish(results.every(Boolean))
        else setIdx(idx + 1)
      }}
    />
  )
}

function Round({
  idx,
  order,
  results,
  last,
  failed,
  onExpire,
  onAnswer,
  onNext,
}: {
  idx: number
  order: number[]
  results: (boolean | null)[]
  last: boolean
  failed: boolean
  onExpire: () => void
  onAnswer: (good: boolean) => void
  onNext: () => void
}) {
  const sc = SCENARIOS[idx]
  const opts = order.map((i) => sc.options[i])
  const goodIdx = goodPos(sc, order)
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked !== null
  const left = useCountdown(TIME_LIMIT, { running: picked === null && !failed, onExpire })

  const answer = (p: number) => {
    if (picked !== null || failed) return
    setPicked(p)
    onAnswer(opts[p].kind === 'good')
  }

  useKeys((e) => {
    if (failed) return
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
    const n = i >= 0 ? i : ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code)
    const l = n >= 0 ? n : ['KeyA', 'KeyB', 'KeyC'].indexOf(e.code)
    if (l >= 0) answer(l)
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && answered && !enterOnButton(e)) {
      e.preventDefault()
      onNext()
    }
  })

  const chosen = picked !== null ? opts[picked] : null
  const fb = chosen && {
    cls: chosen.kind === 'good' ? 'mx-fb-good' : chosen.kind === 'half' ? 'mx-fb-half' : 'mx-fb-bad',
    mark: chosen.kind === 'good' ? '✔' : chosen.kind === 'half' ? '🤔' : '✖',
  }

  return (
    <>
      <MissionHeader img="envelope" title={TITLE} sub={SUB} extra={<TimerPill left={left} off={answered || failed} />} />
      <Dots total={SCENARIOS.length} current={idx} results={results} />

      <div className="mx-m3-scene">
        <div className="mx-scammer">
          <div className="mx-speech">{sc.speech}</div>
          <Scammer />
        </div>
        <div className="mx-scenario">
          <div className="mx-scenario-head">
            <span className="mx-scenario-emoji">{sc.emoji}</span>
            <span className="mx-scenario-title">{sc.title}</span>
          </div>
          <div className="mx-scenario-text">{sc.text}</div>
          {sc.chat && (
            <div className="mx-chat">
              <div className="mx-chat-name">{sc.chat.name}</div>
              {sc.chat.text}
            </div>
          )}
          {sc.link && (
            <div className="mx-link">
              <span aria-hidden>🔗</span>
              {sc.link}
            </div>
          )}
        </div>
      </div>

      <div className="mx-m3-answers">
        {opts.map((o, i) => {
          const st = choiceState(i, picked, goodIdx)
          return (
            <AnswerButton key={o.text} color={choiceColor(st)} badge={LETTERS[i]} badgeColor={BADGE_NEUTRAL} state={st} disabled={answered} onClick={() => answer(i)} hint={String(i + 1)}>
              {o.text}
            </AnswerButton>
          )
        })}
      </div>

      <div style={{ marginTop: '0.8em', display: 'flex', flexDirection: 'column', gap: '0.6em' }}>
        {chosen && fb && (
          <>
            <div className={`mx-feedback ${fb.cls}`} style={{ fontSize: '1.05em' }}>
              {fb.mark} {chosen.feedback}
            </div>
            <RobotTip>{sc.tip}</RobotTip>
            <div className="mx-actions">
              <button type="button" className="mx-btn" onClick={onNext}>
                {last ? 'Готово!' : 'Напред ➜'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
