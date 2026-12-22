import { useState } from 'react'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffled, useKeys, type AnsState, type MissionProps } from './shared'
import { enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission7.css'

interface Card {
  emoji: string
  text: string
  /** feminine wording, when it differs */
  textF?: string
  secret: boolean
  tip: string
}

const CARDS: Card[] = [
  { emoji: '🎨', text: 'Любимият ми цвят е синьо', secret: false, tip: 'Любим цвят не издава къде живееш или кой си. Безопасно е да го споделиш!' },
  { emoji: '🐬', text: 'Любимото ми животно е делфин', secret: false, tip: 'Любимото животно е забавен факт, не тайна. Можеш да го споделиш.' },
  { emoji: '🏎️', text: 'Любимата ми игра е с коли', secret: false, tip: 'Какво обичаш да играеш е безопасно за споделяне — без да казваш къде си или коя е паролата ти.' },
  { emoji: '🍕', text: 'Обичам пица', secret: false, tip: 'Любимата храна е безопасна за споделяне. Вкусно е и не издава нищо опасно!' },
  { emoji: '🏠', text: 'Адресът ми: ул. Липа 12', secret: true, tip: 'Домашният адрес показва къде можеш да бъдеш намерен. Казва се само на хора, на които вярваш — като семейството.' },
  { emoji: '📱', text: 'Телефонът ми: 0888 123 456', secret: true, tip: 'С телефонния ти номер непознати могат да ти пишат и да ти звънят. Пази го в тайна!' },
  { emoji: '🔑', text: 'Паролата ми', secret: true, tip: 'Паролата е най-голямата тайна. Не я казвай на никого, освен на родителите си.' },
  { emoji: '🏫', text: 'Уча в 125 училище', secret: true, tip: 'Името на училището показва къде си всеки ден. Не го споделяй с непознати.' },
  { emoji: '🎂', text: 'Роден съм на 3 май 2016', textF: 'Родена съм на 3 май 2016', secret: true, tip: 'Пълната дата на раждане помага на измамниците да се правят на теб. Пази я в тайна!' },
  { emoji: '📍', text: 'Сега съм в парка до нас', secret: true, tip: 'Така непознат разбира къде си в момента. Никога не казвай къде си точно сега!' },
]

export default function Mission7({ onFinish }: MissionProps) {
  const gg = useG()
  const [deck] = useState(() => shuffled(CARDS))
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<boolean | null>(null) // true = "secret"
  const [results, setResults] = useState<(boolean | null)[]>(() => CARDS.map(() => null))

  const card = deck[idx]
  const answered = picked !== null
  const correct = answered && picked === card.secret
  const last = idx === deck.length - 1

  const pick = (secret: boolean) => {
    if (answered) return
    setPicked(secret)
    setResults((r) => r.map((v, i) => (i === idx ? secret === card.secret : v)))
  }
  const next = () => {
    if (!answered) return
    if (last) onFinish(results.every(Boolean))
    else {
      setIdx(idx + 1)
      setPicked(null)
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

  const stateFor = (secret: boolean): AnsState => {
    if (!answered) return 'idle'
    if (card.secret === secret) return 'correct'
    return picked === secret ? 'wrong' : 'dim'
  }

  const fly = answered ? (picked ? 'mx-fly-secret' : 'mx-fly-share') : 'mx-slide'

  return (
    <>
      <MissionHeader img="locked" title="Мисия 1: Кое е лично?" sub="Какво можеш да споделиш и какво е тайна?" />
      <Dots total={deck.length} current={idx} results={results} />

      <div className="mx-m7-deck">
        <div className="mx-m7-stack" aria-hidden />
        <div className={`mx-infocard ${fly}`} key={idx}>
          <div className="mx-infocard-emoji">{card.emoji}</div>
          <div className="mx-infocard-text">{gg(card.text, card.textF ?? card.text)}</div>
        </div>
      </div>

      <div className="mx-m7-btns">
        <div key={`s${idx}`} className={answered && picked === false ? 'mx-bump' : ''}>
          <AnswerButton color="blue" big state={stateFor(false)} disabled={answered} onClick={() => pick(false)} hint="1" showcasePick={card.secret === false}>
            Мога да споделя 😊
          </AnswerButton>
        </div>
        <div key={`c${idx}`} className={answered && picked === true ? 'mx-bump' : ''}>
          <AnswerButton color="blue" big state={stateFor(true)} disabled={answered} onClick={() => pick(true)} hint="2" showcasePick={card.secret === true}>
            <span aria-hidden>🧰</span> Пази в тайна 🔒
          </AnswerButton>
        </div>
      </div>

      <div style={{ marginTop: '0.8em', display: 'flex', flexDirection: 'column', gap: '0.6em' }}>
        {answered && (
          <>
            <div className={`mx-feedback ${correct ? 'mx-fb-good' : 'mx-fb-bad'}`} role="status">
              {correct ? '✔ Правилно!' : `✖ Опа! Това е ${card.secret ? 'тайна — пази го!' : 'безопасно за споделяне.'}`}
            </div>
            <RobotTip>{card.tip}</RobotTip>
            <div className="mx-actions">
              <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
                {last ? 'Готово!' : 'Напред ➜'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
