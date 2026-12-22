import { useState } from 'react'
import { MissionHeader, Dots, RobotTip, useKeys, shuffleIdx, type MissionProps } from './shared'
import { enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission14.css'

type Kind = 'ad' | 'bait' | 'good'
interface Result {
  kind: Kind
  url: string
  title: string
  snip: string
}
interface Round {
  query: string
  results: Result[]
  tip: string
}

const rounds = (gg: (m: string, f: string) => string): Round[] => [
  {
    query: 'динозаври за деца',
    results: [
      { kind: 'ad', url: 'dino-magazin.example', title: 'Купи играчки-динозаври — 50% отстъпка!', snip: 'Поръчай сега и вземи подарък. Само днес!' },
      { kind: 'bait', url: 'shok-novini.xyz', title: 'НЕВЕРОЯТНО! Ще се шокираш от тези динозаври!!! 😱', snip: 'Номер 7 никой не очаква… кликни и виж!' },
      { kind: 'good', url: 'detska-entsiklopediya.example', title: 'Детска енциклопедия: Динозаврите', snip: 'Кога са живели динозаврите, какво са яли и защо са изчезнали.' },
      { kind: 'good', url: 'prirodonauchen-muzei.example', title: 'Природонаучен музей — зала „Динозаври“', snip: 'Скелети, рисунки и интересни факти за малките изследователи.' },
      { kind: 'bait', url: 'bonus-nagradi.xyz', title: 'Спечели таблет — кликни тук!', snip: gg('Само 3 минути! Ти си избраният късметлия!', 'Само 3 минути! Ти си избраната късметлийка!') },
      { kind: 'good', url: 'uchilishte-3b.example', title: 'Училищен сайт: проектът „Динозаври“', snip: 'Рисунки, текстове и въпроси, подготвени с учителката.' },
    ],
    tip: 'Реклами и кликбейт искат да кликнеш, за да спечелят от теб. Енциклопедия, музей и училище са по-надеждни.',
  },
  {
    query: 'как се грижа за коте',
    results: [
      { kind: 'good', url: 'veterinarna-klinika.example', title: 'Ветеринарна клиника: съвети за малко коте', snip: 'Какво да яде, кога на ветеринар и как да го галиш внимателно.' },
      { kind: 'ad', url: 'kotka-hrana.example', title: 'Най-скъпата храна за котки — поръчай сега', snip: 'Безплатна доставка за първата поръчка.' },
      { kind: 'bait', url: 'chudesa-onlain.xyz', title: 'Ветеринарите са ШОКИРАНИ!!! Котките ненавиждат това!', snip: 'Тайният трик, който никой не ти казва…' },
      { kind: 'good', url: 'detska-entsiklopediya.example', title: 'Детска енциклопедия: Котката', snip: 'Как живеят котките и как да се грижим за тях.' },
      { kind: 'bait', url: 'besplatno-kote.xyz', title: 'Спечели безплатно коте — кликни тук!', snip: 'Въведи данните си и котето е твое!' },
      { kind: 'good', url: 'uchilishte-3b.example', title: 'Училищен сайт: грижа за любимец', snip: 'Правила за грижа, подготвени от учителите.' },
    ],
    tip: 'Колкото по-силно крещи заглавието („ШОКИРАНИ!!!“, „Спечели!“), толкова по-малко му вярвай. Добрият сайт просто обяснява.',
  },
]

const FLAG_COUNT = 3

export default function Mission14({ onFinish }: MissionProps) {
  const gg = useG()
  const ROUNDS = rounds(gg)
  const [step, setStep] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>([null, null, null])
  const [done, setDone] = useState(false)

  // step 0
  const [ask, setAsk] = useState(false)
  const [on, setOn] = useState(false)

  // steps 1-2 (order shuffled once per round, at mount)
  const [orders] = useState(() => ROUNDS.map((r) => shuffleIdx(r.results.length)))
  const [found, setFound] = useState<number[]>([])
  const [pick, setPick] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ text: string; n: number } | null>(null)

  const setRes = (i: number, v: boolean) => setResults((r) => r.map((x, k) => (k === i ? v : x)))

  const confirmParent = () => {
    setAsk(false)
    setOn(true)
    setResults((r) => r.map((x, k) => (k === 0 ? true : x)))
    setDone(true)
  }

  const ri = step - 1
  const round = ri >= 0 ? ROUNDS[ri] : null
  const list = round ? orders[ri].map((i) => round.results[i]) : []
  const phase: 'flag' | 'pick' = found.length >= FLAG_COUNT ? 'pick' : 'flag'

  const mistake = (text: string) => {
    setRes(step, false)
    setMsg({ text, n: (msg?.n ?? 0) + 1 })
  }

  const tap = (pos: number) => {
    if (!round || done) return
    const r = list[pos]
    if (phase === 'flag') {
      if (r.kind === 'good') {
        mistake('🤔 Този изглежда надежден — не е реклама и не е примамка. Търсим реклами и кликбейт!')
        return
      }
      if (found.includes(pos)) return
      setFound([...found, pos])
      setMsg(null)
    } else {
      if (r.kind === 'ad') {
        mistake('🤔 Това е реклама. Избери надежден източник!')
        return
      }
      if (r.kind === 'bait') {
        mistake('🤔 Това е примамка. Избери надежден източник!')
        return
      }
      setPick(pos)
      setMsg(null)
      setResults((rs) => rs.map((x, k) => (k === step && x === null ? true : x)))
      setDone(true)
    }
  }

  const last = step === 2
  const next = () => {
    if (!done) return
    if (last) {
      onFinish(results.every((r) => r === true))
      return
    }
    setStep(step + 1)
    setDone(false)
    setFound([])
    setPick(null)
    setMsg(null)
  }

  useKeys((e) => {
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return
    if (enterOnButton(e)) return
    if (step === 0) {
      if (ask) confirmParent()
      else if (!on) setAsk(true)
      else next()
    } else if (done) {
      next()
    } else {
      return
    }
    e.preventDefault()
  })

  return (
    <>
      <MissionHeader img="world_map" title="Мисия 1: Компасът на търсенето" sub="Търси умно и избирай надеждни източници." />
      <Dots total={3} current={step} results={results} />

      {step === 0 && (
        <div className="mx-slide" style={{ display: 'flex', flexDirection: 'column', gap: '0.7em' }}>
          <div className="mx-m4-q">1. Включи безопасното търсене</div>
          <div className="mx-acct">
            <div className="mx-acct-head">
              <span className="mx-acct-av">🧭</span>
              <div>
                <div className="mx-acct-name">Браузър</div>
                <div className="mx-acct-sub">Настройки · Търсене</div>
              </div>
            </div>
            <div className={`mx-acct-row ${on ? 'mx-acct-row-on' : ''}`}>
              <span className="mx-acct-shield" aria-hidden>
                {on ? '🛡️' : '🔎'}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="mx-acct-label">Безопасно търсене: {on ? 'Включено' : 'Изключено'}</div>
                <div className="mx-acct-hint">{on ? 'Неподходящите резултати се скриват.' : 'Натисни превключвателя, за да го включиш.'}</div>
              </div>
              <button type="button" role="switch" aria-checked={on} aria-label="Безопасно търсене" className={`mx-switch ${on ? 'mx-switch-on' : ''}`} disabled={on || ask} onClick={() => setAsk(true)}>
                <span className="mx-switch-knob" />
              </button>
            </div>
            {ask && (
              <div className="mx-parent-ask">
                <div className="mx-parent-title">🙋 Помоли родител да потвърди</div>
                <div className="mx-parent-sub">Настройките на браузъра се променят заедно с възрастен.</div>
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
                ✔ Безопасното търсене е включено! Родителят помогна.
              </div>
              <RobotTip>Безопасното търсене пази от неподходящи резултати. Но реклами и примамки още има — затова гледай внимателно!</RobotTip>
            </>
          ) : (
            <RobotTip>Настройките за безопасност включваш заедно с родител. Докосни превключвателя!</RobotTip>
          )}
        </div>
      )}

      {round && (
        <div key={step} className="mx-slide" style={{ display: 'flex', flexDirection: 'column', gap: '0.7em' }}>
          <div className="mx-m4-q">{phase === 'flag' ? `${step + 1}. Докосни рекламите и примамките` : `${step + 1}. Кой резултат е най-добър?`}</div>
          <div className="mx-m14-browser">
            <div className="mx-m14-bar">
              <span className="mx-m14-dots">●●●</span>
              <span className="mx-m14-search">🔍 {round.query}</span>
              <span className="mx-m14-safe">🛡️ безопасно</span>
            </div>
            <div className="mx-m14-list">
              {list.map((r, pos) => {
                const flagged = found.includes(pos)
                const picked = pick === pos
                return (
                  <button key={r.url + r.title} type="button" disabled={done} className={`mx-m14-res ${flagged ? 'mx-m14-res-flag' : ''} ${picked ? 'mx-m14-res-pick' : ''}`} onClick={() => tap(pos)}>
                    <span className="mx-m14-url">
                      {r.kind === 'ad' && <span className="mx-m14-adtag">Реклама</span>}
                      {r.url}
                    </span>
                    <span className="mx-m14-title">{r.title}</span>
                    <span className="mx-m14-snip">{r.snip}</span>
                    {flagged && <span className="mx-m14-label">{r.kind === 'ad' ? '🚩 Реклама' : '🚩 Примамка (кликбейт)'}</span>}
                    {picked && <span className="mx-m14-label mx-m14-label-ok">✔ Най-добър избор</span>}
                  </button>
                )
              })}
            </div>
          </div>
          {phase === 'flag' && !done && <div className="mx-m14-count">🚩 Намерени: {found.length} от {FLAG_COUNT}</div>}
          {msg && !done && (
            <div key={msg.n} className={`mx-feedback mx-fb-half mx-shake-${msg.n % 2}`} style={{ fontSize: '1.05em' }}>
              {msg.text}
            </div>
          )}
          {done ? (
            <>
              <div className="mx-feedback mx-fb-good" style={{ fontSize: '1.05em' }}>
                ✔ Намери всички реклами и примамки и избра надежден източник!
              </div>
              <RobotTip>{round.tip}</RobotTip>
            </>
          ) : (
            <RobotTip>{phase === 'flag' ? 'Рекламите имат етикет „Реклама“, а примамките крещят и обещават награди. Докосни ги!' : 'Браво! Сега избери надежден източник: енциклопедия, музей, училище или ветеринар.'}</RobotTip>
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
