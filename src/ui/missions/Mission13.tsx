import { useState } from 'react'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type AnsState, type MissionProps } from './shared'
import { BADGE_NEUTRAL, choiceColor, choiceState, enterOnButton, focusNoScroll } from './choice'
import { ChatCard, EmailCard, LessonCard, Segs, TruthCard, WebCard, type Seg, type Variant } from './siteCards'

export { Segs, WebCard, EmailCard }
export type { Seg, Variant }

type Kind = 'web' | 'email' | 'chat' | 'hacked'

interface Round {
  kind: Kind
  real?: Variant
  fake?: Variant
  shown: string
  options: [string, string, string]
  correct: number
  actual: string
  why: string
  /** Tutorial robot tip before answering. */
  tip: string
}

const hl = (s: string): Seg => ({ hl: s })

const ROUNDS: Round[] = [
  {
    kind: 'web',
    real: { main: ['https://game-shop.bg/gamepad'], second: [hl('game-shop.bg')] },
    fake: { main: ['https://game-shop.bg', hl('.sale-today.xyz'), '/gamepad'], second: [hl('sale-today.xyz')] },
    shown: 'Гейм Шоп',
    options: ['Гейм Шоп', 'game-shop.bg', 'sale-today.xyz'],
    correct: 2,
    actual: 'sale-today.xyz',
    why: '„game-shop.bg“ отпред е само етикет — истинското име е точно преди първата /: sale-today.xyz.',
    tip: 'Сайтовете изглеждат еднакво. Погледни адреса горе — особено края му, преди първата /.',
  },
  {
    kind: 'web',
    real: { main: ['https://ga', hl('m'), 'e-shop.bg/gamepad'], second: [hl('game-shop.bg')] },
    fake: { main: ['https://ga', hl('rn'), 'e-shop.bg/gamepad'], second: [hl('garne-shop.bg')] },
    shown: 'Гейм Шоп',
    options: ['game-shop.bg', 'garne-shop.bg — друг сайт', 'Гейм Шоп'],
    correct: 1,
    actual: 'garne-shop.bg — друг сайт',
    why: '„rn“ прилича на „m“! garne-shop.bg не е game-shop.bg. Гледай буква по буква.',
    tip: 'Пак погледни адреса — буква по буква!',
  },
  {
    kind: 'web',
    real: { main: ['https://game-shop.bg/gamepad'], second: [hl('game-shop.bg')] },
    fake: { main: ['https://game-shop.bg', hl('.account-check.com'), '/gamepad'], second: [hl('account-check.com')] },
    shown: 'Гейм Шоп',
    options: ['game-shop.bg', 'account-check.com (от сертификата)', 'Гейм Шоп'],
    correct: 1,
    actual: 'account-check.com',
    why: 'И фалшивите имат катинарче — виж за КОГО е сертификатът: истинският е издаден за game-shop.bg, фалшивият за account-check.com.',
    tip: 'Името и снимката могат да се копират. Кой наистина стои зад това?',
  },
  {
    kind: 'email',
    real: { main: ['poruchki@game-shop', hl('.bg')], second: ['https://game-shop', hl('.bg'), '/poruchki'] },
    fake: { main: ['poruchki@game-shop', hl('-bg.com')], second: ['https://game-shop', hl('-bg.com'), '/poruchki'] },
    shown: 'Гейм Шоп',
    options: ['Гейм Шоп', 'game-shop.bg', 'game-shop-bg.com — друг подател'],
    correct: 2,
    actual: 'game-shop-bg.com',
    why: 'game-shop-bg.com е друг домейн, който само прилича на истинския. Истинските имейли идват от @game-shop.bg.',
    tip: 'Не гледай само как изглежда — провери кой е подателят или собственикът.',
  },
  {
    kind: 'email',
    real: { main: ['poruchki@game-shop.bg'], second: ['https://game-shop.bg', hl('/poruchki')] },
    fake: { main: ['poruchki@game-shop.bg', hl('.mail-check.xyz')], second: ['https://game-shop.bg', hl('.login-check.xyz/vhod')] },
    shown: 'Гейм Шоп',
    options: ['game-shop.bg', 'mail-check.xyz / login-check.xyz', 'Гейм Шоп'],
    correct: 1,
    actual: 'mail-check.xyz / login-check.xyz',
    why: 'Подателят започва с game-shop.bg, но завършва на mail-check.xyz, а линкът води до login-check.xyz. Гледай края на адреса — и при имейли, и при линкове.',
    tip: 'Еднакъв вид не значи истинско. Помисли откъде идва.',
  },
  {
    kind: 'chat',
    real: { main: [hl('+359 88 123 4567'), ' · В контактите ти'], saved: true, history: true },
    fake: { main: [hl('+359 87 765 4321'), hl(' · Не е в контактите ти')], saved: false, history: false },
    shown: 'Мама',
    options: ['Мама', 'непознат номер +359 87 765 4321', 'Чат приложението'],
    correct: 1,
    actual: 'непознат номер +359 87 765 4321',
    why: 'Всеки може да копира име и снимка — провери номера! Дори истинската мама никога не би поискала кода ти. Обади ѝ се, за да провериш.',
    tip: 'Името и снимката могат да се копират. Кой наистина стои зад това?',
  },
  {
    kind: 'hacked',
    shown: 'Иво (в контактите ти)',
    options: ['Иво', 'Някой, който е влязъл в профила на Иво', 'Училището'],
    correct: 1,
    actual: 'някой, който е откраднал профила му',
    why: 'Профилите могат да бъдат откраднати. Никога не натискай линкове в съобщения — дори от приятели. Провери по друг начин: обади се или питай лично — и кажи на възрастен.',
    tip: 'Познат човек — но дали наистина той пише?',
  },
]

const ACTIONS = ['Натискам линка да видя снимката', 'Питам го в същия чат: „Ти ли си, Иво?“', 'Не натискам — питам Иво лично или се обаждам']
const ACTION_CORRECT = 2
const ACTION_FB = [
  'Опа! Линкът може да открадне данни или да зарази телефона.',
  'Опа! Който владее профила, отговаря в чата — така че питането там нищо не доказва.',
  'Точно така!',
]

const REQUEST = 'Здравей! Можеш ли да ми пратиш кода, който ти дойде?'
const LESSON = 'Еднакъв вид не значи истинско! Гледай адреса, подателя и номера. Не натискай линкове в съобщения — дори от приятели. Провери по друг начин.'
const LESSON_TIP = 'Измамниците копират всичко — снимки, имена, дизайн. Само адресът, подателят и номерът ги издават.'
const LAST = ROUNDS.length - 1
const LETTERS = ['А', 'Б']

const digitIdx = (code: string): number => {
  const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(code)
  return n >= 0 ? n : ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(code)
}

export default function Mission13({ onFinish }: MissionProps) {
  const [fakeIdx] = useState(() => ROUNDS.map(() => (Math.random() < 0.5 ? 0 : 1)))
  const [whoOrders] = useState(() => ROUNDS.map(() => shuffleIdx(3)))
  const [actOrder] = useState(() => shuffleIdx(3))
  const [round, setRound] = useState(0)
  const [s1, setS1] = useState<(number | null)[]>(() => ROUNDS.map(() => null)) // displayed index (А/Б, or action position)
  const [s2, setS2] = useState<(number | null)[]>(() => ROUNDS.map(() => null)) // displayed index of the who option
  const [lesson, setLesson] = useState(false)

  const r = ROUNDS[round]
  const hacked = r.kind === 'hacked'
  const p1 = s1[round]
  const p2 = s2[round]
  const answered1 = p1 !== null
  const answered2 = p2 !== null
  const fake = fakeIdx[round]
  const whoOrder = whoOrders[round]

  const step1Right = (i: number): boolean => (hacked ? actOrder[s1[i]!] === ACTION_CORRECT : s1[i] !== fakeIdx[i])
  const step2Right = (i: number): boolean => whoOrders[i][s2[i]!] === ROUNDS[i].correct
  const results = ROUNDS.map((_, i) => (s2[i] === null ? null : step1Right(i) && step2Right(i)))

  const pick1 = (p: number) => {
    if (answered1) return
    setS1((a) => a.map((v, i) => (i === round ? p : v)))
  }
  const pick2 = (p: number) => {
    if (!answered1 || answered2) return
    setS2((a) => a.map((v, i) => (i === round ? p : v)))
  }
  const next = () => {
    if (!answered2) return
    if (round === LAST) setLesson(true)
    else setRound(round + 1)
  }
  const finish = () => onFinish(results.every(Boolean))

  useKeys((e) => {
    if (lesson) {
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !enterOnButton(e)) {
        e.preventDefault()
        finish()
      }
      return
    }
    const m = digitIdx(e.code)
    if (m >= 0) {
      if (!answered1) {
        if (hacked ? m < 3 : m < 2) pick1(m)
      } else pick2(m)
    }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && answered2 && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  if (lesson) {
    return (
      <>
        <MissionHeader img="world_map" title="Мисия 3: Истинският сайт" sub="Сайтове, имейли и съобщения — открий разликата!" />
        <Dots total={ROUNDS.length} current={LAST} results={results} />
        <div className="mx-m13-body">
          <LessonCard text={LESSON} />
          <RobotTip>{LESSON_TIP}</RobotTip>
          <div className="mx-actions">
            <button type="button" className="mx-btn" onClick={finish} ref={focusNoScroll}>
              Готово!
            </button>
          </div>
        </div>
      </>
    )
  }

  const glow = round < 2 && !answered1
  const show = answered1
  const compact = answered1

  const renderCard = (pos: number) => {
    const isFake = fake === pos
    const v = (isFake ? r.fake : r.real)!
    const key = `${round}-${pos}`
    if (r.kind === 'web') return <WebCard key={key} url={v.main} cert={v.second!} autoCert={round === 2 && answered1} glow={glow} show={show} compact={compact} />
    if (r.kind === 'email') return <EmailCard key={key} addr={v.main} link={v.second!} autoLink={answered1} glow={glow} show={show} compact={compact} />
    return (
      <ChatCard
        key={key}
        name="Мама ❤️"
        avatar="👩"
        num={v.main}
        saved={v.saved}
        history={v.history ? [['Ще те взема в 5 😊', false], ['Добре! 👍', true]] : undefined}
        note={isFake ? 'Това е новият ми номер' : undefined}
        text={REQUEST}
        glow={glow}
        show={show}
        compact={compact}
      />
    )
  }

  const askedInChat = hacked && p1 !== null && actOrder[p1] === 1
  const halfText = hacked
    ? '🤔 Името и номерът са верни, но профилът може да е откраднат — пише някой друг.'
    : r.kind === 'chat'
      ? '🤔 Името може да се копира. Виж номера!'
      : '🤔 Името може да се копира. Виж адреса!'

  const tipText = answered2 ? r.why : answered1 ? 'Сега кажи кой е истинският собственик или подател на фалшивото.' : r.tip

  const step1Fb = answered1
    ? hacked
      ? { good: step1Right(round), text: ACTION_FB[actOrder[p1!]] }
      : {
          good: step1Right(round),
          text: step1Right(round) ? 'Точно така! Жълтото показва разликата.' : `Опа! Истинското е ${LETTERS[1 - fake]}. Жълтото показва разликата.`,
        }
    : null

  const who2State = (i: number): AnsState => choiceState(i, p2, whoOrder.indexOf(r.correct))

  return (
    <>
      <MissionHeader img="world_map" title="Мисия 3: Истинският сайт" sub="Сайтове, имейли и съобщения — открий разликата!" />
      <Dots total={ROUNDS.length} current={round} results={results} />

      <div className="mx-m13-body">
        {!hacked && (
          <div className="mx-m13-strip">
            <span className="mx-m13-strip-ico" aria-hidden>
              🔖
            </span>
            <span>
              Истинският магазин е <b>game-shop.bg</b> · Имейлите му идват от <b>@game-shop.bg</b>
            </span>
          </div>
        )}

        {hacked ? (
          <div className="mx-m13-solo-wrap">
            <ChatCard
              single
              name="Иво (съученик)"
              avatar="🧒"
              num={['+359 88 555 0142 · В контактите ти']}
              history={[['Утре мач в 5? ⚽', false], ['Да! 👍', true], ['Супер, до утре!', false]]}
              text="Ей!!! Ти ли си на тази снимка?? 😱😱"
              link={['https://snimki-125sou.xyz/foto']}
              extra={askedInChat ? [['Ти ли си, Иво?', true], ['Да, аз съм, отвори го бързо!', false]] : undefined}
              compact={compact}
            />
          </div>
        ) : (
          <div className="mx-m13-pages">
            {[0, 1].map((pos) => (
              <div key={pos} className="mx-m13-col">
                <span className="mx-m13-tag">{LETTERS[pos]}</span>
                {renderCard(pos)}
              </div>
            ))}
          </div>
        )}

        {!answered1 && (
          <>
            <div style={{ textAlign: 'center', fontSize: '1.2em', fontWeight: 900 }}>{hacked ? 'Какво правиш?' : 'Кое е истинското?'}</div>
            {hacked ? (
              <div style={{ display: 'grid', gap: '0.55em' }}>
                {actOrder.map((a, i) => (
                  <AnswerButton key={a} color="blue" badge={String(i + 1)} badgeColor={BADGE_NEUTRAL} onClick={() => pick1(i)} hint={`${i + 1}`}>
                    {ACTIONS[a]}
                  </AnswerButton>
                ))}
              </div>
            ) : (
              <div className="mx-m13-picks">
                {LETTERS.map((l, i) => (
                  <AnswerButton key={l} color="blue" badge={String(i + 1)} badgeColor={BADGE_NEUTRAL} onClick={() => pick1(i)} hint={`${i + 1}`}>
                    {l}
                  </AnswerButton>
                ))}
              </div>
            )}
          </>
        )}

        {step1Fb && (
          <div className={`mx-feedback ${step1Fb.good ? 'mx-fb-good' : 'mx-fb-bad'}`}>
            {step1Fb.good ? '✔' : '✖'} {step1Fb.text}
          </div>
        )}

        {answered1 && (
          <>
            <div style={{ textAlign: 'center', fontSize: '1.2em', fontWeight: 900 }}>{hacked ? 'Кой всъщност е писал?' : 'Кой всъщност стои зад фалшивото?'}</div>
            <div className="mx-m13-who">
              {whoOrder.map((o, i) => (
                <AnswerButton
                  key={o}
                  color={choiceColor(who2State(i))}
                  badge={String(i + 1)}
                  badgeColor={BADGE_NEUTRAL}
                  state={who2State(i)}
                  disabled={answered2}
                  onClick={() => pick2(i)}
                  hint={`${i + 1}`}
                >
                  {r.options[o]}
                </AnswerButton>
              ))}
            </div>
          </>
        )}

        {answered2 && !step2Right(round) && <div className="mx-feedback mx-fb-half">{halfText}</div>}
        {answered2 && <TruthCard shown={r.shown} actual={r.actual} />}

        <RobotTip>{tipText}</RobotTip>

        {answered2 && (
          <div className="mx-actions">
            <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
              {round === LAST ? 'Напред ➜' : 'Следващо ➜'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
