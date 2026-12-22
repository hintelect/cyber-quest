import { useRef, useState } from 'react'
import { AnswerButton, Dots, MissionFailed, MissionHeader, RobotTip, TimerPill, shuffleIdx, useCountdown, useKeys, type MissionProps } from './shared'
import { BADGE_NEUTRAL, LETTERS, choiceColor, choiceState, enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'

interface Q {
  emoji: string
  title: string
  question: string
  options: [string, string, string]
  why: string
}

const TIME_LIMIT = 15
const TOTAL = 6
const BEFORE = 'Прочети внимателно и избери бързо!'
const HIDDEN: React.CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }

const COL: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.6em', margin: '0.8em 0' }

const buildQuestions = (gg: (m: string, f: string) => string): Q[] => [
  {
    emoji: '🔑',
    title: 'Най-силната парола',
    question: 'Коя от тези три пароли е най-силна?',
    options: ['Tr9!kvLo#2x', 'MariaMaria2015', '1234567890123'],
    why: 'Силната парола е смес от букви, цифри и знаци и не съдържа име или рождена дата. Дългата, но познаваема парола пак се налучква лесно.',
  },
  {
    emoji: '📱',
    title: gg('Код, който не си искал', 'Код, който не си искала'),
    question: gg('Дойде ти код за вход, но не си го искал. Какво правиш?', 'Дойде ти код за вход, но не си го искала. Какво правиш?'),
    options: ['Казвам на родител и сменяме паролата', 'Не му обръщам внимание, ще отмине', 'Въвеждам го, за да видя какво ще стане'],
    why: 'Непоискан код значи, че някой опитва да влезе с твоята парола. Кажи на възрастен и сменете паролата — само игнорирането не затваря вратата.',
  },
  {
    emoji: '💬',
    title: 'Приятел иска кода',
    question: 'Приятел ти пише: „Прати ми кода от SMS-а, който ти дойде.“',
    options: ['Не го давам на никого', 'Давам го, той ми е приятел', 'Давам го, но само този път'],
    why: 'Кодът от SMS е втората ключалка и е само твой. Дори името да е на приятел, профилът му може да е откраднат.',
  },
  {
    emoji: '🔁',
    title: 'Една парола за всичко?',
    question: 'Имаш профил в игра, имейл и училищен профил. Може ли и трите да са с една и съща парола?',
    options: ['Не — всеки профил има своя парола', 'Да, така по-лесно я помня', 'Да, ако паролата е дълга'],
    why: 'Ако някой научи една парола, ще отключи всичките ти профили. Различните пароли са като различни ключове за различни врати.',
  },
  {
    emoji: '🗝️',
    title: 'Къде е паролата?',
    question: 'Къде е безопасно да пазиш паролата си?',
    options: ['В главата ми и при родител', 'На стикер до екрана на компютъра', 'Казвам я на най-добрия си приятел'],
    why: 'Паролата се помни или се пази на сигурно място при родител. Стикерът се вижда от всеки, а споделена парола вече не е тайна.',
  },
  {
    emoji: '🔐',
    title: 'Двустепенна защита',
    question: 'Какво е двустепенна защита?',
    options: ['Втора ключалка: парола и код', 'Парола, която трябва да напиша два пъти', 'Две различни пароли за един акаунт'],
    why: 'Първата ключалка е паролата, втората е кодът от телефона. Дори някой да знае паролата, без кода не може да влезе.',
  },
]

const KEY_PICK: Record<string, number> = {
  Digit1: 0, Numpad1: 0, KeyA: 0,
  Digit2: 1, Numpad2: 1, KeyB: 1,
  Digit3: 2, Numpad3: 2, KeyC: 2,
}

interface QuestionProps {
  q: Q
  /** Display order: order[pos] = data option index. */
  order: number[]
  index: number
  results: (boolean | null)[]
  onAnswer: (correct: boolean) => void
  onExpire: () => void
  onNext: () => void
}

/** One question. Remounted per question (key) so the countdown restarts. */
function Question({ q, order, index, results, onAnswer, onExpire, onNext }: QuestionProps) {
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked !== null
  const left = useCountdown(TIME_LIMIT, { running: !answered, onExpire })
  const correctPos = order.indexOf(0)
  const last = index === TOTAL - 1

  const pick = (pos: number) => {
    if (answered) return
    setPicked(pos)
    onAnswer(pos === correctPos)
  }

  useKeys((e) => {
    if (!answered) {
      const pos = KEY_PICK[e.code]
      if (pos !== undefined) pick(pos)
    } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !enterOnButton(e)) {
      e.preventDefault()
      onNext()
    }
  })

  return (
    <>
      <MissionHeader
        img="locked"
        title="Мисия 1: Портата с паролата"
        sub="Бързи въпроси за пароли и кодове — имаш 15 секунди за всеки."
        extra={
          <div aria-live="off">
            <TimerPill left={left} off={answered} />
            <span role="status" style={HIDDEN}>
              {!answered && left === 5 ? 'Остават 5 секунди' : ''}
            </span>
          </div>
        }
      />
      <Dots total={TOTAL} current={index} results={results} />
      <div className="mx-scenario">
        <div className="mx-scenario-head">
          <span className="mx-scenario-emoji" aria-hidden>{q.emoji}</span>
          <span className="mx-scenario-title">{q.title}</span>
        </div>
        <div className="mx-scenario-text">{q.question}</div>
      </div>
      <div style={COL}>
        {order.map((o, pos) => {
          const st = choiceState(pos, picked, correctPos)
          return (
            <AnswerButton
              key={o}
              color={choiceColor(st)}
              badge={LETTERS[pos]}
              badgeColor={st === 'idle' || st === 'dim' ? BADGE_NEUTRAL : undefined}
              state={st}
              disabled={answered}
              hint={`${pos + 1}`}
              onClick={() => pick(pos)}
            >
              {q.options[o]}
            </AnswerButton>
          )
        })}
      </div>
      {answered && (
        <div className={`mx-feedback ${picked === correctPos ? 'mx-fb-good' : 'mx-fb-bad'}`}>
          {picked === correctPos ? '✔ Точно така!' : '✖ Опа! Правилният отговор е отбелязан.'}
        </div>
      )}
      <RobotTip>{answered ? q.why : BEFORE}</RobotTip>
      {answered && (
        <div className="mx-actions">
          <button type="button" className="mx-btn" onClick={onNext} ref={focusNoScroll}>
            {last ? 'Готово!' : 'Следващо ➜'}
          </button>
        </div>
      )}
    </>
  )
}

function Run({ onFinish }: MissionProps) {
  const gg = useG()
  const [questions] = useState(() => buildQuestions(gg))
  const [qOrder] = useState(() => shuffleIdx(TOTAL))
  const [optOrders] = useState(() => Array.from({ length: TOTAL }, () => shuffleIdx(3)))
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>(() => Array(TOTAL).fill(null))
  const [failedWhy, setFailedWhy] = useState<string | null>(null)
  // a timeout retry resumes at the timed-out question: only its countdown restarts
  const [attempt, setAttempt] = useState(0)

  const qi = qOrder[index]

  if (failedWhy !== null) {
    return (
      <>
        <MissionHeader
          img="locked"
          title="Мисия 1: Портата с паролата"
          sub="Бързи въпроси за пароли и кодове — имаш 15 секунди за всеки."
          extra={<TimerPill left={0} off />}
        />
        <MissionFailed
          lesson={failedWhy}
          tip={BEFORE}
          onRetry={() => {
            setFailedWhy(null)
            setAttempt((a) => a + 1)
          }}
        />
      </>
    )
  }

  return (
    <Question
      key={`${index}:${attempt}`}
      q={questions[qi]}
      order={optOrders[qi]}
      index={index}
      results={results}
      onAnswer={(ok) => setResults((r) => r.map((v, i) => (i === index ? ok : v)))}
      onExpire={() => setFailedWhy(questions[qi].why)}
      onNext={() => {
        if (index === TOTAL - 1) onFinish(results.every((r) => r === true))
        else setIndex(index + 1)
      }}
    />
  )
}

export default function Mission17({ onFinish }: MissionProps) {
  const fin = useRef(onFinish)
  fin.current = onFinish
  return <Run onFinish={(p) => fin.current(p)} />
}
