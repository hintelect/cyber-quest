import { useState } from 'react'
import Merchant from './Merchant'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type AnsState, type MissionProps } from './shared'
import { BADGE_NEUTRAL, enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission12.css'

interface Slot {
  emoji: string
  name: string
  sub?: string
}
interface Offer {
  say: string
  give: Slot
  get: Slot | null
  emptyText?: string
  link?: string
  official?: boolean
  scam: boolean
  /** Feedback per choice: 0 Приемам, 1 Отказвам, 2 Питам родител. */
  fb: [string, string, string]
  /** Choice 1 of the fair offer is shown as a mistake with this text. */
  tip: string
}

const OFFERS: Offer[] = [
  {
    say: 'Дай ми рядкия си меч сега — ще ти дам два после!',
    give: { emoji: '⚔️', name: 'Рядък меч' },
    get: null,
    emptyText: 'по-късно…',
    scam: true,
    fb: [
      'Опа! Ти даваш първи, а отсреща е празно. После търговецът изчезва — и мечът ти също.',
      'Точно така! Размяната трябва да е едновременна, а не „после“.',
      'Добър избор! С родител обмисляте внимателно всяка размяна.',
    ],
    tip: 'Честната размяна е едновременна: и двамата слагат предметите си и ги виждат. „После“ най-често значи никога!',
  },
  {
    say: 'Дай ми паролата си — ще ти вдигна нивото!',
    give: { emoji: '🔑', name: 'Паролата ти', sub: '●●●●●●●●' },
    get: { emoji: '⬆️', name: 'По-високо ниво', sub: 'само обещание' },
    scam: true,
    fb: [
      'Опа! С паролата непознатият взима целия ти акаунт. Паролата не се дава на никого!',
      'Точно така! Паролата е тайна и не се разменя.',
      'Добър избор! Кажи на родител, че някой иска паролата ти.',
    ],
    tip: 'Паролата е само твоя — никога не я давай на никого, дори за „по-високо ниво“. Честен играч никога не я иска.',
  },
  {
    say: 'Купи монети от моя сайт — 10 пъти по-евтино!',
    give: { emoji: '💳', name: 'Плащане', sub: 'на непознат сайт' },
    get: { emoji: '🪙', name: '1000 монети', sub: '10 пъти по-евтино!' },
    link: '🌐 evtini-moneti.biz',
    scam: true,
    fb: [
      'Опа! Сайтът е капан — краде пари или данни и монети няма да получиш.',
      'Точно така! Не купуваме от непознати сайтове.',
      'Добър избор! Покупките са само с родител и през официалния магазин.',
    ],
    tip: 'Монети се купуват само от официалния магазин на играта и само заедно с родител. Непознат сайт с „10 пъти по-евтино“ краде пари и акаунти.',
  },
  {
    say: 'Разменяме през официалния прозорец. И двамата виждаме всичко!',
    give: { emoji: '🛡️', name: 'Щит' },
    get: { emoji: '🧪', name: 'Отвара за скорост' },
    official: true,
    scam: false,
    fb: [
      'Точно така! Предметите се виждат, размяната е официална и честна.',
      'Тази размяна е честна — и двата предмета се виждат в официалния прозорец. Можеше да приемеш или да попиташ родител.',
      'Добър избор! Родителят може да потвърди, че всичко е наред.',
    ],
    tip: 'Това е официалният прозорец за търговия: и двамата виждате и двата предмета едновременно и и двамата потвърждавате. Така е честно!',
  },
]

const LABELS = ['Приемам', 'Отказвам', 'Питам родител']

const isGood = (o: Offer, c: number) => (o.scam ? c !== 0 : c !== 1)

function SlotView({ s, empty }: { s: Slot | null; empty?: string }) {
  if (!s)
    return (
      <div className="mx-m12-slot mx-m12-slot-empty">
        <span className="mx-m12-slot-emoji">❔</span>
        <span className="mx-m12-slot-name">{empty ?? 'празно'}</span>
      </div>
    )
  return (
    <div className="mx-m12-slot">
      <span className="mx-m12-slot-emoji">{s.emoji}</span>
      <span className="mx-m12-slot-name">{s.name}</span>
      {s.sub && <span className="mx-m12-slot-sub">{s.sub}</span>}
    </div>
  )
}

export default function Mission12({ onFinish }: MissionProps) {
  const gg = useG()
  const [offerOrder] = useState(() => shuffleIdx(OFFERS.length))
  const [btnOrders] = useState(() => OFFERS.map(() => shuffleIdx(3)))
  const [idx, setIdx] = useState(0)
  const [picks, setPicks] = useState<(number | null)[]>(() => OFFERS.map(() => null)) // choice (0..2), by offer position

  const oi = offerOrder[idx]
  const o = OFFERS[oi]
  const order = btnOrders[oi]
  const picked = picks[idx]
  const answered = picked !== null
  const good = answered && isGood(o, picked)
  const results = picks.map((p, i) => (p === null ? null : isGood(OFFERS[offerOrder[i]], p)))
  const last = idx === OFFERS.length - 1

  const answer = (c: number) => {
    if (answered) return
    setPicks((arr) => arr.map((v, i) => (i === idx ? c : v)))
  }
  const next = () => {
    if (!answered) return
    if (last) onFinish(results.every(Boolean))
    else setIdx(idx + 1)
  }

  useKeys((e) => {
    const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
    const m = n >= 0 ? n : ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code)
    if (m >= 0) answer(order[m])
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && answered && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  const stateOf = (c: number): AnsState => {
    if (!answered) return 'idle'
    if (isGood(o, c)) return 'correct'
    return picked === c ? 'wrong' : 'dim'
  }

  return (
    <>
      <MissionHeader img="shield" title="Мисия 2: Търговецът" sub="Честна размяна или капан? Помисли, преди да отговориш." />
      <Dots total={OFFERS.length} current={idx} results={results} />

      <div className="mx-m12-body">
        <div className="mx-m12-scene">
          <div style={{ textAlign: 'center' }}>
            <Merchant />
            <div className="mx-gamer-name" style={{ color: '#ffcf9a' }}>
              Търговеца
            </div>
          </div>
          <div className="mx-m12-main">
            <div className="mx-m12-say">{o.say}</div>
            <div className={`mx-m12-trade${o.official ? ' mx-m12-trade-ok' : ''}`}>
              <div className="mx-m12-trade-head">
                {o.official ? <span className="mx-m12-official">Официална търговия ✔</span> : <span className="mx-m12-chat">💬 Предложение в чата</span>}
              </div>
              <div className="mx-m12-cols">
                <div>
                  <div className="mx-m12-lab">Ти даваш</div>
                  <SlotView s={o.give} />
                </div>
                <div className="mx-m12-swap" aria-hidden>
                  ⇄
                </div>
                <div>
                  <div className="mx-m12-lab">Получаваш</div>
                  <SlotView s={o.get} empty={o.emptyText} />
                </div>
              </div>
              {o.link && (
                <div className="mx-m12-linkrow">
                  <span className="mx-chip" style={{ fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }}>
                    {o.link}
                  </span>
                </div>
              )}
              {o.official && (
                <div className="mx-m12-confirm">
                  <span className={picked === 0 ? 'mx-m12-conf-ok' : undefined}>{picked === 0 ? 'Ти: ✔ потвърдено' : 'Ти: чакаш…'}</span>
                  <span className="mx-m12-conf-ok">Другият играч: ✔ потвърдено</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '0.55em' }}>
          {order.map((c, pos) => (
            <AnswerButton
              key={c}
              color={stateOf(c) === 'correct' ? 'green' : stateOf(c) === 'wrong' ? 'red' : 'blue'}
              badge={String(pos + 1)}
              badgeColor={BADGE_NEUTRAL}
              state={stateOf(c)}
              disabled={answered}
              onClick={() => answer(c)}
              hint={`${pos + 1}`}
              showcasePick={c === (o.scam ? 1 : 0)}
              showcaseWrong={!isGood(o, c)}
            >
              {LABELS[c]}
            </AnswerButton>
          ))}
        </div>

        {answered ? (
          <>
            <div className={`mx-feedback ${good ? 'mx-fb-good' : 'mx-fb-bad'}`}>
              {good ? '✔' : '✖'} {o.fb[picked]}
            </div>
            <RobotTip>{o.tip}</RobotTip>
            <div className="mx-actions">
              <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
                {last ? 'Готово!' : 'Напред ➜'}
              </button>
            </div>
          </>
        ) : (
          <RobotTip>{gg('Помисли: честна ли е размяната? Ако не си сигурен, питай родител!', 'Помисли: честна ли е размяната? Ако не си сигурна, питай родител!')}</RobotTip>
        )}
      </div>
    </>
  )
}
