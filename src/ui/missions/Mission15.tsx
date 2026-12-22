import { useRef, useState, type ReactNode } from 'react'
import { AnswerButton, MissionHeader, Dots, RobotTip, useKeys, shuffleIdx, type MissionProps } from './shared'
import { BADGE_NEUTRAL, choiceState, enterOnButton, useFocusOnChange } from './choice'
import { useG } from '../../state/profile'
import Lifeguard from './Lifeguard'
import './mission15.css'

interface Option {
  text: string
  good: boolean
  fb: string
}
interface Scenario {
  title: string
  say: string
  explain: string
  tip: string
  buzz?: boolean
  phone: ReactNode
  /** [good, wrong, wrong] */
  options: Option[]
}

function Phone({ title, buzz, children }: { title: string; buzz?: boolean; children: ReactNode }) {
  return (
    <div className={`mx-phone mx-m15-device ${buzz ? 'mx-buzz' : ''}`}>
      <div className="mx-phone-screen">
        <div className="mx-phone-bar">
          <div className="mx-phone-sender">{title}</div>
        </div>
        <div className="mx-m15-screen">{children}</div>
      </div>
    </div>
  )
}

const scenarios = (gg: (m: string, f: string) => string): Scenario[] => [
  {
    title: 'Страшно видео',
    say: 'Гледаш забавни клипчета и изведнъж се пуска ново видео само. Не е за теб!',
    explain: 'Ако нещо те стресне или уплаши, затвори го веднага. Не е твоя вина, че се е появило!',
    tip: 'Затвори и кажи на възрастен. Така той ще помогне видеото да не се появява повече.',
    buzz: true,
    phone: (
      <Phone title="📺 Клипчета" buzz>
        <div className="mx-m15-video">
          <span className="mx-m15-monster">👾</span>
          <span className="mx-m15-react">😨</span>
          <span className="mx-m15-autoplay">▶ Пуска се само…</span>
        </div>
        <div className="mx-m15-progress">
          <i />
        </div>
      </Phone>
    ),
    options: [
      { text: 'Затварям и казвам на възрастен', good: true, fb: 'Точно така! Затвори и кажи — браво!' },
      { text: 'Гледам докрай', good: false, fb: 'Не се тревожи, всеки може да се обърка. Страшното видео не е нужно да се гледа докрай — затваряме го.' },
      { text: 'Пращам го на приятел', good: false, fb: 'Хубаво е, че мислиш за приятел, но така и той ще се уплаши. По-добре кажи на възрастен.' },
    ],
  },
  {
    title: 'Обидни коментари',
    say: gg('Качил си своя рисунка и някой пише под нея: „Грозно е!“. Как се чувстваш?', 'Качила си своя рисунка и някой пише под нея: „Грозно е!“. Как се чувстваш?'),
    explain: 'Обидните думи болят, но рисунката ти е прекрасна! Така правим: не отговаряме, пазим доказателство, блокираме и докладваме.',
    tip: 'Снимката на екрана е доказателство. С нея възрастният ще помогне по-лесно.',
    phone: (
      <Phone title="🎨 Моята рисунка">
        <div className="mx-m15-drawing">🌈🏠🌳</div>
        <div className="mx-m15-comment">
          <b>неизвестен1</b>Грозно е! 😝
        </div>
        <div className="mx-m15-comment">
          <b>неизвестен2</b>Фуу, какво е това? 😝
        </div>
      </Phone>
    ),
    options: [
      { text: 'Не отговарям, правя снимка на екрана, блокирам, докладвам и казвам на възрастен', good: true, fb: 'Точно така! Спокойно, умно и смело — браво!' },
      { text: 'Пиша нещо още по-лошо', good: false, fb: gg('Разбираме, че си ядосан, но така споровете растат. По-добре не отговаряй и кажи на възрастен.', 'Разбираме, че си ядосана, но така споровете растат. По-добре не отговаряй и кажи на възрастен.') },
      { text: 'Изтривам рисунката и не казвам на никого', good: false, fb: gg('Рисунката не е виновна и ти също! Не си сам — кажи на възрастен, той ще помогне.', 'Рисунката не е виновна и ти също! Не си сама — кажи на възрастен, той ще помогне.') },
    ],
  },
  {
    title: 'Непознат пише лично',
    say: 'Непознат ти пише лично: „Ела да си говорим насаме, това е нашата тайна 🤫“.',
    explain: 'Непознат, който иска тайна от родителите ти, не е безопасен. Приятели не искат тайни от мама и татко.',
    tip: 'С непознати няма тайни! Не отговаряй, блокирай и кажи на възрастен.',
    phone: (
      <Phone title="💬 Лично съобщение">
        <div className="mx-m15-who">
          <span className="mx-m15-avatar">👤</span>
          <span>Непознат</span>
        </div>
        <div className="mx-bubble">Ела да си говорим насаме, това е нашата тайна 🤫</div>
      </Phone>
    ),
    options: [
      { text: 'Не отговарям, блокирам и казвам на възрастен', good: true, fb: 'Точно така! Със непознати няма тайни. Браво!' },
      { text: 'Добре, ще пазя тайната', good: false, fb: 'Опа, не се притеснявай. Такива тайни не се пазят — кажи на възрастен и той ще помогне.' },
      { text: 'Питам го кой е', good: false, fb: 'Любопитно е, но не отговаряй на непознати. Най-добре е да блокираш и да кажеш на възрастен.' },
    ],
  },
  {
    title: 'Подигравки в чата',
    say: 'В груповия чат всички се подиграват на твой приятел. Как да помогнеш?',
    explain: 'Подигравките нараняват. Добрият приятел не се присъединява, а подкрепя и търси помощ от възрастен.',
    tip: 'Подкрепи приятеля си: напиши му мило съобщение и кажи на възрастен.',
    phone: (
      <Phone title="👥 Клас 3Б — групов чат">
        <div className="mx-m15-comment">
          <b>Дани</b>Хаха, вижте снимката на Митко! 😂
        </div>
        <div className="mx-m15-comment">
          <b>Рали</b>😂😂😂
        </div>
        <div className="mx-m15-comment">
          <b>Митко</b>Моля ви, спрете… 😢
        </div>
      </Phone>
    ),
    options: [
      { text: 'Подкрепям приятеля и казвам на възрастен', good: true, fb: 'Точно така! Добрият приятел е смел и мил. Браво!' },
      { text: 'Смея се с другите', good: false, fb: 'Лесно е да се увлечеш, но подигравките нараняват. Следващия път подкрепи приятеля си.' },
      { text: 'Мълча', good: false, fb: 'Разбираме, че е трудно. Но мълчанието не помага — подкрепи приятеля си и кажи на възрастен.' },
    ],
  },
]

export default function Mission15({ onFinish }: MissionProps) {
  const gg = useG()
  const SCENARIOS = scenarios(gg)
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>([null, null, null, null])
  const [orders] = useState(() => SCENARIOS.map(() => shuffleIdx(3)))
  const [picked, setPicked] = useState<number | null>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  useFocusOnChange(nextRef, picked !== null || step === 4)

  const sc = step < 4 ? SCENARIOS[step] : null
  const opts = sc ? orders[step].map((i) => sc.options[i]) : []
  const goodIdx = opts.findIndex((o) => o.good)
  const chosen = picked !== null ? opts[picked] : null

  const answer = (p: number) => {
    if (!sc || picked !== null) return
    setPicked(p)
    setResults((r) => r.map((x, k) => (k === step ? opts[p].good : x)))
  }

  const next = () => {
    if (step === 4) {
      onFinish(results.every((r) => r === true))
      return
    }
    if (picked === null) return
    setStep(step + 1)
    setPicked(null)
  }

  useKeys((e) => {
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (enterOnButton(e)) return
      if (step === 4 || picked !== null) {
        e.preventDefault()
        next()
      }
      return
    }
    const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code)
    if (!m || !sc) return
    answer(Number(m[1]) - 1)
    e.preventDefault()
  })

  return (
    <>
      <MissionHeader img="shield" title="Мисия 2: Спасителят" sub="Ако нещо в мрежата те притесни, знаеш какво да правиш." />
      <Dots total={4} current={step} results={results} />

      {sc && (
        <div className="mx-m15-body mx-slide" key={step}>
          <div className="mx-m4-q">
            {step + 1}. {sc.title}
          </div>
          <div className="mx-m15-scene">
            <div className="mx-m15-guard">
              <Lifeguard className="mx-m15-guard-svg" />
              <div className="mx-sub">Спасителя</div>
            </div>
            <div className="mx-m15-main">
              <div className="mx-m12-say">{chosen ? sc.explain : sc.say}</div>
              {sc.phone}
            </div>
          </div>
          <div className="mx-m3-answers">
            {opts.map((o, i) => {
              const st = choiceState(i, picked, goodIdx)
              return (
                <AnswerButton key={o.text} color={st === 'correct' ? 'green' : 'blue'} badge={String(i + 1)} badgeColor={BADGE_NEUTRAL} state={st} disabled={picked !== null} onClick={() => answer(i)} hint={String(i + 1)}>
                  {o.text}
                </AnswerButton>
              )
            })}
          </div>
          {chosen && (
            <>
              <div className={`mx-feedback ${chosen.good ? 'mx-fb-good' : 'mx-fb-half'}`} style={{ fontSize: '1.05em' }}>
                {chosen.good ? '✔' : '💙'} {chosen.fb}
              </div>
              <RobotTip>{sc.tip}</RobotTip>
            </>
          )}
          {!chosen && <RobotTip>{gg('Спокойно, не си сам!', 'Спокойно, не си сама!')} Помисли какво би направил добър приятел.</RobotTip>}
        </div>
      )}

      {step === 4 && (
        <div className="mx-m15-final mx-slide">
          <Lifeguard className="mx-m15-guard-svg" />
          <div className="mx-m15-card">
            Никога не е твоя вина.
            <br />
            Винаги можеш да кажеш на възрастен. 💙
          </div>
          <RobotTip>Ако нещо те притесни в мрежата, спомни си: затвори, не отговаряй, блокирай, докладвай и кажи на възрастен.</RobotTip>
        </div>
      )}

      {(chosen || step === 4) && (
        <div className="mx-actions" style={{ marginTop: '0.8em' }}>
          <button type="button" ref={nextRef} className="mx-btn" onClick={next}>
            {step === 4 ? 'Готово!' : 'Напред ➜'}
          </button>
        </div>
      )}
    </>
  )
}
