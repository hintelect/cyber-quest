import { useState } from 'react'
import { play } from '../../audio/sfx'
import { useG } from '../../state/profile'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type MissionProps } from './shared'
import { BADGE_NEUTRAL, LETTERS, choiceColor, choiceState, enterOnButton, focusNoScroll } from './choice'
import './mission10.css'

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
  chat?: { name: string; text: string }
  tip: string
  options: [Option, Option, Option]
}

const TWO_LOCKS = 'Кодът е втора ключалка! Дори някой да знае паролата ти, без твоя телефон и кода не може да влезе.'

function scenarios(gg: (m: string, f: string) => string): Scenario[] {
  return [
    {
      emoji: '📳',
      title: 'Някой знае паролата ти!',
      text: `Телефонът ти избръмча. Получи код за вход, но ти не си ${gg('влизал', 'влизала')} в играта!`,
      tip: `Код, който не си ${gg('поискал', 'поискала')}, значи, че някой се опитва да влезе с твоята парола. Кодът не се дава на никого — кажи на родител и сменете паролата!`,
      options: [
        { text: 'Ще дам кода, ако някой го поиска.', kind: 'bad', feedback: 'Опа! С кода непознатият ще влезе в акаунта ти. Кодът е само твой.' },
        { text: 'Ще го игнорирам.', kind: 'half', feedback: 'Добре, но… паролата ти вече е позната на някого. Кажи на родител и сменете паролата!' },
        { text: 'Ще кажа на родител и ще сменим паролата.', kind: 'good', feedback: 'Точно така! Кодът те спря, а новата парола ще затвори вратата за непознатия.' },
      ],
    },
    {
      emoji: '💬',
      title: 'Съобщение от „приятел“',
      text: 'В чата на играта ти пише някой, който се представя за твой приятел.',
      chat: { name: 'приятел', text: 'Прати ми кода, който ти дойде, бързо!' },
      tip: 'Кодът е като ключ само за теб. Никога не го давай — нито на „приятел“, нито на когото и да е! Така измамниците се правят на приятели.',
      options: [
        { text: 'Ето го — пращам го веднага.', kind: 'bad', feedback: 'Опа! Дори „приятел“ не трябва да знае кода ти. Може да е измамник.' },
        { text: 'Кодът е само мой — никога не го давам!', kind: 'good', feedback: 'Точно така! Кодът е тайна и не се споделя с никого.' },
        { text: 'Ще го пратя само на теб.', kind: 'bad', feedback: 'Не е добре. „Само на теб“ пак е споделяне — после измамникът влиза в акаунта ти.' },
      ],
    },
  ]
}

function randomCode(): string {
  let s = String(1 + Math.floor(Math.random() * 9))
  for (let i = 1; i < 6; i++) s += Math.floor(Math.random() * 10)
  return s
}
const fmt = (c: string) => `${c.slice(0, 3)} ${c.slice(3)}`

function Sms({ from, text, code, buzz }: { from: string; text: string; code: string; buzz?: boolean }) {
  return (
    <div className={`mx-phone mx-m10-phone ${buzz ? 'mx-buzz' : 'mx-slide'}`}>
      <div className="mx-phone-screen">
        <div className="mx-phone-bar">
          <div className="mx-avatar">💬</div>
          <div style={{ minWidth: 0 }}>
            <div className="mx-phone-sender">{from}</div>
            <div className="mx-phone-app">SMS</div>
          </div>
        </div>
        <div className="mx-phone-body">
          <div className="mx-bubble">
            {text}
            <div className="mx-sms-code">{fmt(code)}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Mission10({ onFinish }: MissionProps) {
  const gg = useG()
  const SCENARIOS = scenarios(gg)
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>([null, null, null, null])
  const [done, setDone] = useState(false)

  // step 0: settings
  const [ask, setAsk] = useState(false)
  const [on, setOn] = useState(false)

  // step 1: login practice
  const [loggedIn, setLoggedIn] = useState(false)
  const [code] = useState(randomCode)
  const [typed, setTyped] = useState('')
  const [shake, setShake] = useState(0)

  // steps 2-3: scenarios
  const [orders] = useState(() => SCENARIOS.map(() => shuffleIdx(3)))
  const [picked, setPicked] = useState<number | null>(null)
  const [alarmCode] = useState(randomCode)

  const setRes = (i: number, v: boolean) => setResults((r) => r.map((x, k) => (k === i ? v : x)))
  const finishStep = (i: number) => {
    setResults((r) => r.map((x, k) => (k === i && x === null ? true : x)))
    setDone(true)
  }

  const confirmParent = () => {
    setAsk(false)
    setOn(true)
    finishStep(0)
  }

  const tapDigit = (d: string) => {
    if (step !== 1 || !loggedIn || done) return
    play('tap')
    if (d === code[typed.length]) {
      const t = typed + d
      setTyped(t)
      if (t.length === code.length) finishStep(1)
    } else {
      setRes(1, false)
      setShake((s) => s + 1)
    }
  }

  const scIdx = step - 2
  const sc = scIdx >= 0 ? SCENARIOS[scIdx] : null
  const opts = sc ? orders[scIdx].map((i) => sc.options[i]) : []
  const goodIdx = opts.findIndex((o) => o.kind === 'good')
  const answer = (p: number) => {
    if (!sc || picked !== null) return
    setPicked(p)
    setRes(step, opts[p].kind === 'good')
    setDone(true)
  }

  const last = step === 3
  const next = () => {
    if (!done) return
    if (last) {
      onFinish(results.every((r) => r === true))
      return
    }
    setStep(step + 1)
    setDone(false)
    setPicked(null)
  }

  useKeys((e) => {
    const isEnter = e.code === 'Enter' || e.code === 'NumpadEnter'
    if (isEnter) {
      if (enterOnButton(e)) return
      if (step === 0) {
        if (ask) confirmParent()
        else if (!on) setAsk(true)
        else next()
      } else if (step === 1 && !loggedIn) {
        setLoggedIn(true)
      } else if (done) {
        next()
      } else {
        return
      }
      e.preventDefault()
      return
    }
    const dig = /^(?:Digit|Numpad)(\d)$/.exec(e.code)
    if (step === 1) {
      if (!dig) return
      tapDigit(dig[1])
      e.preventDefault()
    } else if (step >= 2) {
      const n = dig ? Number(dig[1]) - 1 : ['KeyA', 'KeyB', 'KeyC'].indexOf(e.code)
      if (n < 0 || n > 2) return
      answer(n)
      e.preventDefault()
    }
  })

  const chosen = picked !== null ? opts[picked] : null

  return (
    <>
      <MissionHeader img="locked" title="Мисия 4: Двойна защита" sub="Паролата е първата ключалка, а кодът — втората." />
      <Dots total={4} current={step} results={results} />

      {step === 0 && (
        <div className="mx-m10-body mx-slide">
          <div className="mx-m4-q">1. Включи двустепенната защита</div>
          <div className="mx-acct">
            <div className="mx-acct-head">
              <span className="mx-acct-av">🐲</span>
              <div>
                <div className="mx-acct-name">СинДракон77</div>
                <div className="mx-acct-sub">Настройки на акаунта</div>
              </div>
            </div>
            <div className={`mx-acct-row ${on ? 'mx-acct-row-on' : ''}`}>
              <span className="mx-acct-shield" aria-hidden>
                {on ? '🛡️' : '🔓'}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="mx-acct-label">Двустепенна защита: {on ? 'Включена' : 'Изключена'}</div>
                <div className="mx-acct-hint">{on ? 'Акаунтът ти има две ключалки!' : 'Натисни превключвателя, за да я включиш.'}</div>
              </div>
              <button type="button" role="switch" aria-checked={on} aria-label="Двустепенна защита" className={`mx-switch ${on ? 'mx-switch-on' : ''}`} disabled={on || ask} onClick={() => setAsk(true)}>
                <span className="mx-switch-knob" />
              </button>
            </div>
            {ask && (
              <div className="mx-parent-ask">
                <div className="mx-parent-title">🙋 Помоли родител да потвърди</div>
                <div className="mx-parent-sub">Настройките за защита се променят заедно с възрастен.</div>
                <div className="mx-parent-btns">
                  <button type="button" className="mx-btn" ref={focusNoScroll} onClick={confirmParent}>
                    👨‍👩‍👧 Родителят потвърждава
                  </button>
                  <button type="button" className="mx-btn mx-btn-small" onClick={() => setAsk(false)}>
                    Отказ
                  </button>
                </div>
              </div>
            )}
          </div>
          {done ? (
            <>
              <div className="mx-feedback mx-fb-good" style={{ fontSize: '1.05em' }}>
                ✔ Двустепенната защита е включена! Родителят помогна.
              </div>
              <RobotTip>{TWO_LOCKS}</RobotTip>
            </>
          ) : (
            <RobotTip>Важни настройки за защита включваш заедно с родител. Докосни превключвателя!</RobotTip>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="mx-m10-body">
          <div className="mx-m4-q">2. Влез в акаунта с код</div>
          <div className="mx-m10-grid">
            <div className="mx-login">
              <div className="mx-acct-head">
                <span className="mx-acct-av">🐲</span>
                <div className="mx-acct-name">Вход в играта</div>
              </div>
              <div className="mx-field-label">Потребителско име</div>
              <div className="mx-field">СинДракон77</div>
              <div className="mx-field-label">Парола</div>
              <div className="mx-field mx-field-pass" aria-label="Паролата е попълнена">
                ●●●●●●●●●●
              </div>
              {!loggedIn && (
                <button type="button" className="mx-btn" onClick={() => setLoggedIn(true)} ref={focusNoScroll}>
                  Вход
                </button>
              )}
              {loggedIn && !done && <div className="mx-login-wait">🔒 Паролата е вярна. Сега въведи кода от SMS!</div>}
              {done && <div className="mx-login-ok">Влезе успешно! 🎉</div>}
            </div>

            {loggedIn && (
              <div className="mx-m10-side">
                <Sms from="Игра · Защита" text="Твоят код за вход:" code={code} />
                <div className={`mx-codeboxes ${shake ? 'mx-shake-' + (shake % 2) : ''}`} aria-label="Кодът, който въвеждаш">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className={`mx-codebox ${typed[i] ? 'mx-codebox-on' : i === typed.length && !done ? 'mx-codebox-now' : ''}`}>
                      {typed[i] ?? ''}
                    </div>
                  ))}
                </div>
                <div className="mx-keypad">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                    <button key={d} type="button" className="mx-key" disabled={done} onClick={() => tapDigit(d)}>
                      {d}
                    </button>
                  ))}
                  <span />
                  <button type="button" className="mx-key" disabled={done} onClick={() => tapDigit('0')}>
                    0
                  </button>
                  <span />
                </div>
              </div>
            )}
          </div>
          {results[1] === false && !done && (
            <div key={shake} className="mx-feedback mx-fb-half" style={{ fontSize: '1.05em' }}>
              🤔 Не е тази цифра. Погледни кода в SMS-а и опитай пак!
            </div>
          )}
          {done ? (
            <>
              <div className="mx-feedback mx-fb-good" style={{ fontSize: '1.05em' }}>
                ✔ Паролата и кодът заедно отвориха акаунта!
              </div>
              <RobotTip>{TWO_LOCKS}</RobotTip>
            </>
          ) : (
            <RobotTip>{loggedIn ? 'Кодът идва само на твоя телефон. Докосни цифрите една по една.' : 'Паролата вече е попълнена. Натисни „Вход“!'}</RobotTip>
          )}
        </div>
      )}

      {sc && (
        <div className="mx-m10-body" key={step}>
          <div className="mx-m4-q">
            {step + 1}. {sc.title}
          </div>
          <div className="mx-m10-grid">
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
            </div>
            <div className="mx-m10-side">
              <Sms from="Игра · Защита" text="Твоят код за вход:" code={alarmCode} buzz={scIdx === 0} />
            </div>
          </div>
          <div className="mx-m3-answers">
            {opts.map((o, i) => {
              const st = choiceState(i, picked, goodIdx)
              return (
                <AnswerButton key={o.text} color={choiceColor(st)} badge={LETTERS[i]} badgeColor={BADGE_NEUTRAL} state={st} disabled={picked !== null} onClick={() => answer(i)} hint={String(i + 1)}>
                  {o.text}
                </AnswerButton>
              )
            })}
          </div>
          {chosen && (
            <>
              <div className={`mx-feedback ${chosen.kind === 'good' ? 'mx-fb-good' : chosen.kind === 'half' ? 'mx-fb-half' : 'mx-fb-bad'}`} style={{ fontSize: '1.05em' }}>
                {chosen.kind === 'good' ? '✔' : chosen.kind === 'half' ? '🤔' : '✖'} {chosen.feedback}
              </div>
              <RobotTip>{sc.tip}</RobotTip>
            </>
          )}
        </div>
      )}

      {done && (
        <div className="mx-actions" style={{ marginTop: '0.8em' }}>
          <button type="button" className="mx-btn" onClick={next}>
            {last ? 'Готово!' : 'Напред ➜'}
          </button>
        </div>
      )}
    </>
  )
}
