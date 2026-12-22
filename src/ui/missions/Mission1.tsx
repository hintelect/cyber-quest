import { useState } from 'react'
import { AnswerButton, Dots, MissionHeader, RobotTip, useKeys, type MissionProps } from './shared'
import { enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission1.css'

interface Card {
  pw: string
  strong: boolean
  tip: string
}

const CARDS: Card[] = [
  { pw: '123456', strong: false, tip: '123456 е първата парола, която лошите опитват! Много е лесна за налучкване.' },
  { pw: 'ivan2015', strong: false, tip: '' },
  { pw: 'парола', strong: false, tip: 'Думата „парола“ е толкова очевидна, че се налучква за секунди.' },
  { pw: 'Слон!Луна7Кекс', strong: true, tip: 'Дълга е, има думи, цифра и знак — супер!' },
  { pw: 'qwerty', strong: false, tip: 'qwerty са буквите по ред на клавиатурата. Всички я знаят и я опитват първи!' },
  { pw: 'Тигър#Ябълка42Облак', strong: true, tip: 'Три думи, цифри и знак — много трудна за налучкване!' },
]

export default function Mission1({ onFinish }: MissionProps) {
  const gg = useG()
  const [idx, setIdx] = useState(0)
  const [answer, setAnswer] = useState<boolean | null>(null) // true = kid said "strong"
  const [results, setResults] = useState<(boolean | null)[]>(() => CARDS.map(() => null))

  const card = CARDS[idx]
  const tip =
    idx === 1
      ? gg('Име + година се познават лесно. Всеки може да познае кога си роден!', 'Име + година се познават лесно. Всеки може да познае кога си родена!')
      : card.tip
  const answered = answer !== null
  const correct = answered && answer === card.strong
  const last = idx === CARDS.length - 1

  const pick = (strong: boolean) => {
    if (answered) return
    setAnswer(strong)
    setResults((r) => r.map((v, i) => (i === idx ? strong === card.strong : v)))
  }
  const next = () => {
    if (!answered) return
    if (last) {
      onFinish(results.every(Boolean))
    } else {
      setIdx(idx + 1)
      setAnswer(null)
    }
  }

  useKeys((e) => {
    if (e.code === 'Digit1' || e.code === 'Numpad1' || e.code === 'KeyA') pick(false)
    else if (e.code === 'Digit2' || e.code === 'Numpad2' || e.code === 'KeyB') pick(true)
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && answered && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  const stateFor = (strong: boolean) => {
    if (!answered) return 'idle' as const
    if (card.strong === strong) return 'correct' as const
    return answer === strong ? ('wrong' as const) : ('dim' as const)
  }

  return (
    <>
      <MissionHeader img="locked" title="Мисия 1: Слабата парола" sub="Слаба или силна е тази парола?" />
      <Dots total={CARDS.length} current={idx} results={results} />
      <div className="mx-m1-stage" key={idx}>
        <div className="mx-pwfield mx-slide" aria-label="Пример за парола">
          <span className="mx-pwlock">🔒</span>
          <span>{card.pw}</span>
        </div>

        <div className="mx-m1-btns">
          <AnswerButton color="red" big hint="1" state={stateFor(false)} disabled={answered} onClick={() => pick(false)}>
            Слаба 👎
          </AnswerButton>
          <AnswerButton color="green" big hint="2" state={stateFor(true)} disabled={answered} onClick={() => pick(true)}>
            Силна 💪
          </AnswerButton>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6em' }}>
          {answered && (
            <>
              <div className={`mx-feedback ${correct ? 'mx-fb-good' : 'mx-fb-bad'}`} role="status">
                {correct ? '✔ Правилно!' : `✖ Опа! Тази парола е ${card.strong ? 'силна' : 'слаба'}.`}
              </div>
              <RobotTip>{tip}</RobotTip>
              <div className="mx-actions">
                <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
                  {last ? 'Готово!' : 'Напред ➜'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
