import { useState, type ReactNode } from 'react'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type MissionProps } from './shared'
import { BADGE_NEUTRAL, LETTERS, choiceColor, choiceState, enterOnButton, focusNoScroll } from './choice'
import { ChatCard, EmailCard, LessonCard, Segs, TruthCard, WebCard, type Seg } from './siteCards'

type Kind = 'sms' | 'email' | 'web' | 'popup' | 'trade' | 'group'

interface Round {
  kind: Kind
  pair: boolean
  shown: string
  options: [string, string, string]
  /** Index into `options` of the real sender. */
  correct: number
  actual: string
  why: string
}

const ROUNDS: Round[] = [
  {
    kind: 'sms',
    pair: true,
    shown: 'Бърз Куриер',
    options: ['Куриерската фирма „Бърз Куриер“', 'Непознат с номер +359 89 912 3456', 'Магазинът, откъдето пазарувахме'],
    correct: 1,
    actual: 'непознат номер и сайт burzkurier-bg.top',
    why: 'Името на подателя може да се напише от всеки. Истинските известия идват от кратък номер, а линкът е от сайта на фирмата — тук е burzkurier-bg.top.',
  },
  {
    kind: 'email',
    pair: true,
    shown: 'Гейм Шоп',
    options: ['Гейм Шоп', 'game-shop.bg', 'accounts-mail.com — друг подател'],
    correct: 2,
    actual: 'accounts-mail.com',
    why: 'Частта „game-shop.“ отпред е само етикет — истинският собственик е краят на адреса: accounts-mail.com.',
  },
  {
    kind: 'web',
    pair: true,
    shown: 'Гейм Шоп',
    options: ['game-shop.bg', 'game-shop-bg.net (от сертификата)', 'Гейм Шоп'],
    correct: 1,
    actual: 'game-shop-bg.net',
    why: 'И двата сайта имат катинарче! То значи само, че връзката е шифрована. Виж за КОГО е сертификатът: game-shop-bg.net не е game-shop.bg.',
  },
  {
    kind: 'popup',
    pair: false,
    shown: 'Системно предупреждение за вирус',
    options: ['Телефонът ми или антивирусната програма', 'Реклама на сайта, който гледам', 'Разработчикът на любимата ми игра'],
    correct: 1,
    actual: 'реклама от сайта play-gamesfree.xyz',
    why: 'Истинските предупреждения не те карат да бързаш и да натискаш големи бутони. Затвори страницата, не натискай нищо вътре и кажи на възрастен.',
  },
  {
    kind: 'trade',
    pair: false,
    shown: 'Ники_Про (приятел от играта)',
    options: ['Моят приятел Ники', 'Нов играч, който копира името и снимката', 'Играта, която предлага размяната'],
    correct: 1,
    actual: 'непознат играч с акаунт Ники_Про2',
    why: 'При размяна „дай първо ти“ е капан — след като пратиш предмета, никой не е длъжен да ти даде нещо. Размени само през официалния прозорец за размяна и само с истински приятели.',
  },
  {
    kind: 'group',
    pair: false,
    shown: 'Ема (съученичка)',
    options: ['Ема, която пише сама', 'Някой, който е влязъл в профила на Ема', 'Учителят на класа'],
    correct: 1,
    actual: 'някой, който е откраднал профила ѝ',
    why: 'Профилите могат да бъдат откраднати. Не натискай линкове в съобщения, дори в чата на класа и дори от съученик. Попитай я лично или кажи на възрастен.',
  },
]

const GENERIC = [
  'Еднакъв вид не значи истинско. Помисли откъде идва.',
  'Не гледай само как изглежда — провери кой стои зад съобщението.',
  'Измамниците копират имена, снимки и дизайн. Само подателят и адресът ги издават.',
]
const BETWEEN = 'Сега кажи кой наистина стои зад това.'
const TOTAL = ROUNDS.length
const COL: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.6em' }

const KEY_PICK: Record<string, number> = {
  Digit1: 0, Numpad1: 0, KeyA: 0,
  Digit2: 1, Numpad2: 1, KeyB: 1,
  Digit3: 2, Numpad3: 2, KeyC: 2,
}

type Variant = 'real' | 'fake'

function pairCard(kind: Kind, v: Variant, show: boolean): ReactNode {
  const fake = v === 'fake'
  if (kind === 'sms') {
    const num: Seg[] = fake ? ['Бърз Куриер · ', { hl: '+359 89 912 3456' }] : ['Бърз Куриер · кратък номер ', { hl: '1920' }]
    const link: Seg[] = ['https://burzkurier', { hl: fake ? '-bg.top' : '.bg' }, '/p/4821']
    return <ChatCard name="SMS" avatar="🚚" num={num} text="Пратката ти чака. Избери час за доставка:" link={link} show={show} />
  }
  if (kind === 'email') {
    const sfx = fake ? '.accounts-mail.com' : '.bg'
    return <EmailCard addr={['info@game-shop', { hl: sfx }]} link={['https://game-shop', { hl: sfx }, '/poruchki']} autoLink={show} show={show} />
  }
  const sfx = fake ? '-bg.net' : '.bg'
  return <WebCard url={['https://game-shop', { hl: sfx }, '/vhod']} cert={['game-shop', { hl: sfx }]} autoCert={show} show={show} />
}

function singleCard(kind: Kind, show: boolean): ReactNode {
  if (kind === 'popup') {
    return (
      <div className="mx-m13-card mx-m13-browser mx-m13-single">
        <div className="mx-m13-url">
          <span aria-hidden>ℹ️</span>
          <span className="mx-m13-urltext">
            <Segs segs={['https://', { hl: 'play-gamesfree.xyz' }, '/igra']} show={show} />
          </span>
        </div>
        <div className="mx-m18-popstage">
          <div className="mx-m18-pop">
            <div className="mx-m18-pop-title">⚠️ ВНИМАНИЕ!</div>
            <div className="mx-m18-pop-text">Намерени са 3 вируса! Телефонът ти ще се повреди след 02:59.</div>
            <span className="mx-m18-pop-btn">ПОЧИСТИ СЕГА</span>
          </div>
        </div>
      </div>
    )
  }
  if (kind === 'trade') {
    return (
      <div className="mx-m13-card mx-m13-single">
        <div className="mx-m18-trade-head">🎮 Размяна</div>
        <div className="mx-m18-trade">
          <div className="mx-m18-trade-who">
            <span className="mx-m13-chat-av" aria-hidden>🧑‍🚀</span>
            <b>
              <Segs segs={['Ники_Про', { hl: '2' }]} show={show} />
            </b>
            <span className="mx-m18-trade-note">Нов играч · Не е в приятелите ти</span>
          </div>
          <div className="mx-m18-trade-grid">
            <div className="mx-m18-slot">
              <div className="mx-m18-slot-cap">Той дава</div>
              <div className="mx-m18-slot-ico" aria-hidden>🎁</div>
              Мистериозна кутия
            </div>
            <div className="mx-m18-slot">
              <div className="mx-m18-slot-cap">Ти даваш</div>
              <div className="mx-m18-slot-ico" aria-hidden>🗡️</div>
              Диамантен меч (рядък)
            </div>
          </div>
          <div className="mx-m13-bub mx-m13-bub-them">Дай първо ти, после аз! Ние сме приятели 😊</div>
        </div>
      </div>
    )
  }
  return (
    <ChatCard
      single
      name="Клас 4Б"
      avatar="🎒"
      num={['Групов чат · 23 участници']}
      history={[
        ['Мария: Домашното е на стр. 42', false],
        ['Благодаря! 👍', true],
      ]}
      text="Ема · В контактите ти: Ей, виж как да вземеш безплатни V-монети!! 🎁🎁"
      link={['https://v-moneti', { hl: '-free.top' }, '/klas4b']}
      show={show}
    />
  )
}

export default function Mission18({ onFinish }: MissionProps) {
  const [fakeIdx] = useState(() => ROUNDS.map(() => (Math.random() < 0.5 ? 0 : 1)))
  const [dangerFirst] = useState(() => ROUNDS.map(() => Math.random() < 0.5))
  const [orders] = useState(() => ROUNDS.map(() => shuffleIdx(3)))
  const [round, setRound] = useState(0)
  const [pick1, setPick1] = useState<number | null>(null)
  const [pick2, setPick2] = useState<number | null>(null)
  const [results, setResults] = useState<(boolean | null)[]>(() => Array(TOTAL).fill(null))
  const [lesson, setLesson] = useState(false)

  const r = ROUNDS[Math.min(round, TOTAL - 1)]
  const order = orders[round] ?? orders[0]
  const step1Done = pick1 !== null
  const step2Done = pick2 !== null
  // step 1: which on-screen position holds the right answer
  const correct1 = r.pair ? 1 - fakeIdx[round] : dangerFirst[round] ? 0 : 1
  const ok1 = pick1 === correct1
  const correct2 = order.indexOf(r.correct)
  const ok2 = pick2 === correct2
  const last = round === TOTAL - 1

  const answer1 = (pos: number) => {
    if (step1Done) return
    setPick1(pos)
  }
  const answer2 = (pos: number) => {
    if (!step1Done || step2Done) return
    setPick2(pos)
    setResults((rs) => rs.map((v, i) => (i === round ? pos === correct2 && pick1 === correct1 : v)))
  }
  const next = () => {
    if (last) {
      setLesson(true)
      return
    }
    setRound(round + 1)
    setPick1(null)
    setPick2(null)
  }
  const finish = () => onFinish(results.every((v) => v === true))

  useKeys((e) => {
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter'
    if (lesson) {
      if (enter && !enterOnButton(e)) {
        e.preventDefault()
        finish()
      }
      return
    }
    const pos = KEY_PICK[e.code]
    if (!step1Done) {
      if (pos === 0 || pos === 1) answer1(pos)
    } else if (!step2Done) {
      if (pos !== undefined) answer2(pos)
    } else if (enter && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  const header = (
    <MissionHeader img="world_map" title="Мисия 2: Лабиринтът на измамите" sub="Съобщения, сайтове и размени — кое е истинско?" />
  )

  if (lesson) {
    return (
      <>
        {header}
        <Dots total={TOTAL} current={TOTAL} results={results} />
        <LessonCard text="Измамите изглеждат като истински! Провери подателя, номера и адреса. Не натискай линкове и не давай първи — и питай възрастен." />
        <RobotTip>Колкото повече прилича на истинското, толкова повече си струва да провериш кой стои зад него.</RobotTip>
        <div className="mx-actions">
          <button type="button" className="mx-btn" onClick={finish} ref={focusNoScroll}>
            Готово!
          </button>
        </div>
      </>
    )
  }

  const labels = r.pair ? ['А', 'Б'] : dangerFirst[round] ? ['Опасно', 'Безопасно'] : ['Безопасно', 'Опасно']
  const fb1 = r.pair
    ? ok1
      ? '✔ Точно така! Жълтото показва разликата.'
      : `✖ Опа! Истинското е ${LETTERS_BG[correct1]}. Жълтото показва разликата.`
    : ok1
      ? '✔ Точно така — това е опасно!'
      : '✖ Опа! Това е опасно.'
  const robot = step2Done ? r.why : step1Done ? BETWEEN : GENERIC[round % 3]

  return (
    <>
      {header}
      <Dots total={TOTAL} current={round} results={results} />
      <div className="mx-m13-body" key={round}>
        <div className="mx-sub" style={{ fontWeight: 900, fontSize: '1.2em' }}>
          {r.pair ? 'Кое е истинското?' : 'Безопасно ли е това?'}
        </div>
        {r.pair ? (
          <div className="mx-m13-pages">
            {[0, 1].map((pos) => (
              <div className="mx-m13-col" key={pos}>
                <span className="mx-m13-tag">{LETTERS_BG[pos]}</span>
                {pairCard(r.kind, pos === fakeIdx[round] ? 'fake' : 'real', step1Done)}
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-m13-solo-wrap">{singleCard(r.kind, step1Done)}</div>
        )}
        <div className="mx-m13-picks">
          {[0, 1].map((pos) => {
            const st = choiceState(pos, pick1, correct1)
            return (
              <AnswerButton
                key={pos}
                color={choiceColor(st)}
                badge={`${pos + 1}`}
                badgeColor={BADGE_NEUTRAL}
                state={st}
                disabled={step1Done}
                hint={`${pos + 1}`}
                onClick={() => answer1(pos)}
              >
                {labels[pos]}
              </AnswerButton>
            )
          })}
        </div>
        {step1Done && <div className={`mx-feedback ${ok1 ? 'mx-fb-good' : 'mx-fb-bad'}`}>{fb1}</div>}
        {step1Done && (
          <div style={COL}>
            <div className="mx-sub" style={{ fontWeight: 900, fontSize: '1.2em' }}>
              Кой всъщност стои зад това?
            </div>
            <div className="mx-m13-who">
              {order.map((o, pos) => {
                const st = choiceState(pos, pick2, correct2)
                return (
                  <AnswerButton
                    key={o}
                    color={choiceColor(st)}
                    badge={LETTERS[pos]}
                    badgeColor={BADGE_NEUTRAL}
                    state={st}
                    disabled={step2Done}
                    hint={`${pos + 1}`}
                    onClick={() => answer2(pos)}
                  >
                    {r.options[o]}
                  </AnswerButton>
                )
              })}
            </div>
          </div>
        )}
        {step2Done && !ok2 && <div className="mx-feedback mx-fb-half">🤔 Името и снимката могат да се копират. Истинският подател е друг!</div>}
        {step2Done && <TruthCard shown={r.shown} actual={r.actual} />}
        <RobotTip>{robot}</RobotTip>
        {step2Done && (
          <div className="mx-actions">
            <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
              {last ? 'Напред ➜' : 'Следващо ➜'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}

const LETTERS_BG = ['А', 'Б']
