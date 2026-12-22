import { useState } from 'react'
import { TruthCard } from './realCards'
import { enterOnButton, focusNoScroll } from './choice'
import { AnswerButton, Dots, MissionHeader, RobotTip, useKeys, type AnsState, type MissionProps } from './shared'
import './mission4.css'

/** A piece of message text. `flag` = a real warning sign (tap it!), `decoy` = looks tappable but is harmless, otherwise plain text. */
interface MsgSeg {
  t: string
  flag?: string
  decoy?: boolean
  link?: boolean
  /** Shown when a decoy is tapped. */
  note?: string
}
interface Msg {
  app: string
  appIco: string
  avatar: string
  sender: MsgSeg
  /** Contact status line under the sender (as a real SMS app shows it). */
  status: string
  segs: MsgSeg[]
  scam: boolean
  /** Shown after the verdict. */
  verdict: string
  tip: string
  truth?: { shows: string; actual: string; realLook?: string }
}

const NOT_SAVED = 'Непознат номер! Истинските съобщения идват от познат контакт или от кратко име на услугата.'
const URGENT = 'Малко бързане („днес“) — измамниците искат да действаш, преди да помислиш.'
const CODE = 'Кодовете от SMS са тайна. Никой истински сайт или банка не ги иска от теб!'

const MESSAGES: Msg[] = [
  {
    app: 'Съобщения',
    appIco: '💬',
    avatar: '👤',
    sender: { t: '+359 87 111 2233', flag: NOT_SAVED },
    status: 'Не е в контактите ти',
    scam: true,
    segs: [
      { t: 'СуперИгри: Вземи бонуса си ' },
      { t: 'днес', flag: URGENT },
      { t: '. Влез на ' },
      { t: 'https://', link: true },
      {
        t: 'superigri.bg',
        link: true,
        decoy: true,
        note: 'Това е само етикет отпред. Истинското име на сайта е точно преди първата / — гледай края му.',
      },
      { t: '.bonus-day.xyz', link: true, flag: 'Истинското име на сайта е точно преди първата / — тук е bonus-day.xyz. „superigri.bg“ е само етикет отпред!' },
      { t: '/vhod', link: true },
      { t: ' и ' },
      { t: 'въведи кода, който ти изпратихме.', flag: CODE },
    ],
    verdict: 'Измама! Името „СуперИгри“ е само в текста — праща го непознат номер, а линкът води до bonus-day.xyz.',
    tip: 'Измамниците копират текста. Провери КОЙ праща, накъде води линкът (името е точно преди първата /) и дали искат код.',
    truth: {
      shows: 'СуперИгри',
      actual: 'непознат номер +359 87 111 2233 · сайт bonus-day.xyz',
      realLook: 'Истинското съобщение: кратко име „SuperIgri“ и линк https://superigri.bg/…',
    },
  },
  {
    app: 'Съобщения',
    appIco: '💬',
    avatar: '👩‍🏫',
    sender: { t: 'Учителката' },
    status: 'Запазен контакт',
    scam: false,
    segs: [{ t: 'Утре не забравяйте тетрадките по математика. Поздрави!' }],
    verdict: 'Истинско! Познаваш учителката, а съобщението е за училище и не иска нищо тайно.',
    tip: 'Истинските съобщения идват от хора, които познаваш, и не искат пароли, кодове или бързане.',
  },
  {
    app: 'Съобщения',
    appIco: '💬',
    avatar: '👤',
    sender: { t: '+359 89 555 0188', flag: NOT_SAVED },
    status: 'Не е в контактите ти',
    scam: true,
    segs: [
      { t: 'Здравей! Тук е ' },
      { t: 'Банката на мама', decoy: true, note: 'Името в текста може да го напише всеки. Важно е кой праща, какво иска и дали бърза.' },
      { t: '. Има малък проблем с картата ѝ. Моля, прати ни ' },
      { t: 'кода от SMS-а', flag: CODE },
      { t: ', който ще получиш ' },
      { t: 'днес', flag: URGENT },
      { t: ', за да я отблокираме. Благодарим!' },
    ],
    verdict: 'Измама! Банката не пише на деца от непознат номер и никога не иска кода от SMS-а.',
    tip: 'Дори да звучи учтиво, код не се дава на никого. Покажи съобщението на мама или татко — те ще се обадят на банката сами.',
    truth: { shows: 'Банката на мама', actual: 'непознат номер +359 89 555 0188' },
  },
  {
    app: 'Чат',
    appIco: '🗨️',
    avatar: '⚽',
    sender: { t: 'Иво' },
    status: 'Запазен контакт',
    scam: false,
    segs: [{ t: 'Ще играем ли футбол след училище?' }],
    verdict: 'Истинско! Иво е запазен контакт и просто те кани да играете.',
    tip: 'Не всяко съобщение е измама! Ако познаваш подателя и не иска нищо тайно, всичко е наред.',
  },
]

type Phase = 'judge' | 'flags' | 'done'

export default function Mission4({ onFinish }: MissionProps) {
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState<Phase>('judge')
  const [said, setSaid] = useState<boolean | null>(null) // true = "Измама"
  const [found, setFound] = useState<string[]>([])
  const [bad, setBad] = useState<string[]>([])
  const [mist, setMist] = useState(0)
  const [shake, setShake] = useState(0)
  const [hint, setHint] = useState('')
  /** Shuffled order of the two answers, per message (true = "Измама" first). */
  const [flip] = useState<boolean[]>(() => MESSAGES.map(() => Math.random() < 0.5))
  const [results, setResults] = useState<(boolean | null)[]>(() => MESSAGES.map(() => null))

  const msg = MESSAGES[idx]
  const opts = flip[idx] ? [true, false] : [false, true]
  const last = idx === MESSAGES.length - 1
  const allSegs: { key: string; seg: MsgSeg }[] = [{ key: 's', seg: msg.sender }, ...msg.segs.map((seg, i) => ({ key: String(i), seg }))]
  const flagKeys = allSegs.filter((x) => x.seg.flag).map((x) => x.key)

  const finish = (mistakes: number) => {
    setPhase('done')
    setResults((r) => r.map((v, i) => (i === idx ? mistakes === 0 : v)))
  }

  const judge = (scam: boolean) => {
    if (said !== null) return
    setSaid(scam)
    const wrong = scam !== msg.scam
    setMist(wrong ? 1 : 0)
    if (msg.scam) setPhase('flags')
    else finish(wrong ? 1 : 0)
  }

  const tap = (key: string, seg: MsgSeg) => {
    if (phase !== 'flags' || found.includes(key) || bad.includes(key)) return
    if (seg.flag) {
      const nf = [...found, key]
      setFound(nf)
      setHint('')
      if (nf.length === flagKeys.length) finish(mist)
    } else {
      setBad((b) => [...b, key])
      setMist((m) => m + 1)
      setShake((n) => n + 1)
      setHint(seg.note ?? 'Това не е тревожен знак — търси по-нататък!')
    }
  }

  const next = () => {
    if (phase !== 'done') return
    if (last) {
      onFinish(results.every(Boolean))
      return
    }
    setIdx(idx + 1)
    setPhase('judge')
    setSaid(null)
    setFound([])
    setBad([])
    setMist(0)
    setHint('')
    setShake(0)
  }

  useKeys((e) => {
    if (phase === 'judge') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') judge(opts[0])
      else if (e.code === 'Digit2' || e.code === 'Numpad2') judge(opts[1])
    } else if (phase === 'done' && (e.code === 'Enter' || e.code === 'NumpadEnter') && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  const btnState = (scam: boolean): AnsState => {
    if (said === null) return 'idle'
    if (scam === msg.scam) return 'correct'
    return said === scam ? 'wrong' : 'dim'
  }
  const btnColor = (scam: boolean) => {
    const s = btnState(scam)
    return s === 'correct' ? 'green' : s === 'wrong' ? 'red' : 'blue'
  }

  const renderSeg = ({ key, seg }: { key: string; seg: MsgSeg }) => {
    const interactive = phase === 'flags' && (seg.flag || seg.decoy || bad.includes(key))
    const isFound = found.includes(key)
    const isBad = bad.includes(key)
    if (!interactive && !isFound && !isBad && !(phase === 'done' && seg.flag)) {
      return seg.link ? (
        <span key={key} className="mx-seg-link">{seg.t}</span>
      ) : (
        <span key={key}>{seg.t}</span>
      )
    }
    const revealed = isFound || (phase === 'done' && seg.flag)
    const cls = `mx-seg ${seg.link ? 'mx-seg-link' : ''} ${revealed ? 'mx-seg-flag' : isBad ? 'mx-seg-ok' : ''}`
    return (
      <button key={key} type="button" className={cls} data-why={revealed ? seg.flag : undefined} onClick={() => tap(key, seg)} disabled={phase !== 'flags'}>
        {revealed && '⚠ '}
        {seg.t}
      </button>
    )
  }

  const senderSeg = allSegs[0]
  const foundList = allSegs.filter((x) => x.seg.flag && (phase === 'done' || found.includes(x.key)))

  const verdictOk = said === msg.scam
  return (
    <>
      <MissionHeader img="warning" title="Мисия 1: Открий измамното съобщение" sub="Истинско или измама? Виж кой праща и какво иска!" />
      <Dots total={MESSAGES.length} current={idx} results={results} />

      <div className="mx-m4-grid" key={idx}>
        <div className="mx-phone mx-slide">
          <div className={`mx-phone-screen mx-ntf-screen ${shake ? 'mx-shake-' + (shake % 2) : ''}`}>
            <div className="mx-ntf-status">
              <span>15:42</span>
              <span aria-hidden>📶 🔋</span>
            </div>
            <div className="mx-ntf-lock">
              <div className="mx-ntf-clock">15:42</div>
              <div className="mx-ntf-date">петък, 11 декември</div>
            </div>
            <div className="mx-ntf">
              <div className="mx-ntf-top">
                <span className="mx-ntf-appico">{msg.appIco}</span>
                <span className="mx-ntf-app">{msg.app}</span>
                <span className="mx-ntf-time">сега</span>
              </div>
              <div className="mx-ntf-main">
                <div className="mx-avatar mx-ntf-av">{msg.avatar}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="mx-ntf-title">{renderSeg(senderSeg)}</div>
                  <div className="mx-ntf-status-line">{msg.status}</div>
                  <div className="mx-ntf-body">{allSegs.slice(1).map(renderSeg)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '0.7em', alignContent: 'start' }}>
          <div className="mx-m4-q">Какво е това съобщение?</div>
          <div className="mx-m4-btns">
            {opts.map((scam, d) => (
              <AnswerButton key={String(scam)} color={btnColor(scam)} badge={String(d + 1)} badgeColor="#2d6fe0" state={btnState(scam)} disabled={said !== null} onClick={() => judge(scam)} hint={String(d + 1)}>
                {scam ? 'Измама 🚨' : 'Истинско ✅'}
              </AnswerButton>
            ))}
          </div>

          {said !== null && <div className={`mx-feedback ${verdictOk ? 'mx-fb-good' : 'mx-fb-bad'}`} style={{ fontSize: '1.05em' }}>{verdictOk ? '✔' : '✖'} {msg.verdict}</div>}

          {phase !== 'judge' && msg.scam && (
            <div className="mx-card">
              <div className="mx-row-title">
                <span>🔎</span>
                <span>
                  {phase === 'flags' ? 'Докосни червените знаци в съобщението!' : 'Намери всички червени знаци!'} ({found.length}/{flagKeys.length})
                </span>
              </div>
              {hint && phase === 'flags' && <div className="mx-hint">{hint}</div>}
              <ul className="mx-whylist">
                {foundList.map((x) => (
                  <li key={x.key}>
                    <span>⚠</span> <b>{x.seg.t}</b> — {x.seg.flag}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {phase === 'done' && (
            <>
              {msg.scam && msg.truth && <TruthCard shows={msg.truth.shows} actual={msg.truth.actual} realLook={msg.truth.realLook} />}
              <RobotTip>{msg.tip}</RobotTip>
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
