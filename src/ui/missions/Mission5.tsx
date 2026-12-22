import { useRef, useState } from 'react'
import { AnswerButton, Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type MissionProps } from './shared'
import { enterOnButton, focusNoScroll, useFocusOnChange } from './choice'
import { GameMailCard, InfoStrip, type Seg } from './realCards'
import { useG } from '../../state/profile'
import { SHOWCASE } from '../../showcase/boot'
import './mission5.css'

interface Mail {
  kind: 'game' | 'email' | 'sms'
  from: string
  /** Small line under the sender (address / contact status). */
  sub?: string
  subject: string
  body: string
  /** Feminine variant of `body`, when the text is gendered. */
  bodyFem?: string
  /** Game emails: sender address and the button's link target. */
  addr?: Seg[]
  link?: Seg[]
  greeting?: string
  cta?: string
  fake: boolean
  /** Explanation shown after the choice. */
  why: string
}

const MAILS: Mail[] = [
  {
    kind: 'game',
    from: 'СуперИгри',
    subject: 'Нов вход в акаунта ти',
    greeting: 'Здравей!',
    body: 'Забелязахме вход от ново устройство. Ако не си бил ти, потвърди акаунта си от бутона.',
    bodyFem: 'Забелязахме вход от ново устройство. Ако не си била ти, потвърди акаунта си от бутона.',
    cta: 'Провери акаунта',
    addr: [['support@'], ['superigri-bg.com', true]],
    link: [['https://'], ['superigri-bg.com', true], ['/vhod']],
    fake: true,
    why: 'Фалшиво! Писмото изглежда като истинско, но подателят е @superigri-bg.com, а не @superigri.bg. Едно тире променя всичко. Изтриваш и казваш на възрастен.',
  },
  {
    kind: 'sms',
    from: 'Мама',
    sub: 'Запазен контакт',
    subject: 'Ще те взема в 5',
    body: 'Ще те взема в 5 от училище ❤️',
    fake: false,
    why: 'Истинско! Това е от мама — запазен контакт, не иска нищо тайно. Спокойно можеш да го отвориш.',
  },
  {
    kind: 'game',
    from: 'СуперИгри',
    subject: 'Седмичният ти бонус',
    greeting: 'Здравей!',
    body: 'Новата седмица започна. Вземи безплатния си бонус в играта от бутона.',
    cta: 'Вземи бонуса',
    addr: [['support@'], ['superigri.bg', true]],
    link: [['https://'], ['superigri.bg', true], ['/bonus']],
    fake: false,
    why: 'Истинско! Подателят е @superigri.bg, а бутонът води до superigri.bg. Приличат си с фалшивите, но адресите са верни.',
  },
  {
    kind: 'email',
    from: 'Г-жа Петрова (класна)',
    sub: 'petrova@school5.bg',
    subject: 'Екскурзия в петък',
    body: 'Здравейте! В петък отиваме на екскурзия до музея. Носете сандвич и вода. Г-жа Петрова',
    fake: false,
    why: 'Истинско! Идва от класната ти и е за училищна екскурзия. Не иска пароли и не те бърза.',
  },
  {
    kind: 'game',
    from: 'СуперИгри',
    subject: 'Подарък за новия сезон',
    greeting: 'Здравей!',
    body: 'Подготвихме ти подарък за новия сезон. Вземи го от бутона до края на седмицата.',
    cta: 'Вземи подаръка',
    addr: [['support@superigri.bg.'], ['account-help.xyz', true]],
    link: [['https://superigri.bg.'], ['account-help.xyz', true], ['/potvrdi']],
    fake: true,
    why: 'Фалшиво! „superigri.bg“ отпред е само етикет. Истинското име е точно преди първата /: account-help.xyz. Изтриваш и казваш на възрастен.',
  },
  {
    kind: 'sms',
    from: 'Мария (приятелка)',
    sub: 'Запазен контакт',
    subject: 'Домашното',
    body: 'Хей! Не забравяй, че за утре е домашното по български — страница 42. Искаш ли да го решим заедно?',
    fake: false,
    why: 'Истинско! Мария е твоя приятелка и пише за домашно. Всичко е наред.',
  },
]

type Choice = 'read' | 'trash'

export default function Mission5({ onFinish }: MissionProps) {
  const gg = useG()
  const bodyOf = (m: Mail) => (m.bodyFem ? gg(m.body, m.bodyFem) : m.body)
  const [choices, setChoices] = useState<(Choice | null)[]>(() => MAILS.map(() => null))
  const [sel, setSel] = useState<number | null>(null)
  /** Choice made for the currently shown message, awaiting "next". */
  const [pending, setPending] = useState(false)
  /** Per message: true = "Изтрий" is shown first (options are shuffled). */
  /** Bumped by `next` so focus returns to the first unanswered inbox row. */
  const [focusTick, setFocusTick] = useState(0)
  const firstOpenRef = useRef<HTMLButtonElement>(null)
  const [flip] = useState<boolean[]>(() => MAILS.map(() => shuffleIdx(2)[0] === 0))

  const results = MAILS.map((m, i) => (choices[i] === null ? null : (choices[i] === 'trash') === m.fake))
  const doneCount = choices.filter(Boolean).length
  const readCount = choices.filter((c) => c === 'read').length
  const trashCount = choices.filter((c) => c === 'trash').length
  const mail = sel !== null ? MAILS[sel] : null
  const myChoice = sel !== null ? choices[sel] : null
  const allDone = doneCount === MAILS.length

  const choose = (c: Choice) => {
    if (sel === null || pending) return
    setChoices((arr) => arr.map((v, i) => (i === sel ? c : v)))
    setPending(true)
  }
  const next = () => {
    if (!pending) return
    if (allDone) {
      onFinish(results.every(Boolean))
      return
    }
    setPending(false)
    setSel(null)
    setFocusTick((n) => n + 1)
  }
  const pick = (i: number) => {
    if (pending || choices[i] !== null) return
    setSel(i)
  }

  const order: Choice[] = sel !== null && flip[sel] ? ['trash', 'read'] : ['read', 'trash']

  const firstOpen = choices.findIndex((c) => c === null)
  useFocusOnChange(firstOpenRef, focusTick)

  useKeys((e) => {
    if (e.code === 'Digit1' || e.code === 'Numpad1') choose(order[0])
    else if (e.code === 'Digit2' || e.code === 'Numpad2') choose(order[1])
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && pending && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  const ok = myChoice !== null && mail !== null && (myChoice === 'trash') === mail.fake
  const wrongText = mail && myChoice
    ? mail.fake
      ? '✖ Опа! Това беше измама. Не отваряй такива съобщения.'
      : '🤔 Това беше истинско съобщение — можеше спокойно да го отвориш.'
    : ''

  return (
    <>
      <MissionHeader img="envelope" title="Мисия 2: Пощенската кутия" sub="Отвори истинските, изтрий измамите!" />
      <Dots total={MAILS.length} current={sel ?? -1} results={results} />
      <InfoStrip>
        Истинската игра СуперИгри пише само от <b>@superigri.bg</b>
      </InfoStrip>

      <div className="mx-m5-grid">
        <div style={{ display: 'grid', gap: '0.6em', alignContent: 'start' }}>
          <div className="mx-inbox-title">
            📥 Входящи <span className="mx-count">{MAILS.length - doneCount}</span>
          </div>
          <div className="mx-inbox">
            {MAILS.map((m, i) => {
              const c = choices[i]
              return (
                <button
                  key={i}
                  ref={i === firstOpen ? firstOpenRef : undefined}
                  type="button"
                  className={`mx-mail ${sel === i ? 'mx-mail-sel' : ''} ${c ? `mx-mail-out mx-mail-out-${c}` : ''}`}
                  onClick={() => pick(i)}
                  disabled={!!c || (pending && sel !== i)}
                  aria-hidden={!!c}
                  tabIndex={c ? -1 : 0}
                  data-showcase-fake={SHOWCASE && m.fake ? '' : undefined}
                >
                  <span className="mx-mail-ico">{m.kind === 'sms' ? '📱' : '✉️'}</span>
                  <span className="mx-mail-txt">
                    <span className="mx-mail-from">{m.from}</span>
                    <span className="mx-mail-subj">{m.subject}</span>
                    <span className="mx-mail-prev">{bodyOf(m)}</span>
                  </span>
                </button>
              )
            })}
            {allDone && <div className="mx-inbox-empty">Входящите са празни! 🎉</div>}
          </div>
          <div className="mx-folders">
            <div className="mx-folder">
              <span style={{ fontSize: '1.4em' }}>📖</span>
              <span>Прочетени</span>
              <span key={readCount} className="mx-count mx-bump">{readCount}</span>
            </div>
            <div className="mx-folder">
              <span style={{ fontSize: '1.4em' }}>🗑️</span>
              <span>Кошче</span>
              <span key={trashCount} className="mx-count mx-bump">{trashCount}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '0.7em', alignContent: 'start' }}>
          {mail ? (
            mail.kind === 'game' ? (
              <GameMailCard key={sel} addr={mail.addr!} link={mail.link!} subject={mail.subject} greeting={mail.greeting!} text={bodyOf(mail)} cta={mail.cta!} on={pending} />
            ) : (
              <div className="mx-reader" key={sel}>
                <div className="mx-reader-head">
                  <span className="mx-mail-ico">{mail.kind === 'sms' ? '📱' : '✉️'}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="mx-reader-from">{mail.from}</div>
                    {mail.sub && <div className="mx-reader-subj">{mail.sub}</div>}
                    <div className="mx-reader-subj">{mail.subject}</div>
                  </div>
                </div>
                <div className="mx-reader-body">{bodyOf(mail)}</div>
              </div>
            )
          ) : (
            <div className="mx-reader mx-reader-empty">{allDone ? 'Готово!' : '👈 Избери писмо от списъка, за да го прочетеш.'}</div>
          )}

          {mail && (
            <div className="mx-m5-btns">
              {order.map((c, d) => {
                const picked = pending && myChoice === c
                return (
                  <AnswerButton
                    key={c}
                    color={picked ? (ok ? 'green' : 'red') : 'blue'}
                    badge={String(d + 1)}
                    badgeColor="#2d6fe0"
                    state={pending ? (picked ? (ok ? 'correct' : 'wrong') : 'dim') : 'idle'}
                    disabled={pending}
                    onClick={() => choose(c)}
                    hint={String(d + 1)}
                    showcasePick={(c === 'trash') === mail.fake}
                    showcaseWrong={(c === 'trash') !== mail.fake}
                  >
                    {c === 'read' ? 'Отвори 📖' : 'Изтрий и кажи на възрастен 🗑️'}
                  </AnswerButton>
                )
              })}
            </div>
          )}

          {pending && mail && (
            <>
              <div className={`mx-feedback ${ok ? 'mx-fb-good' : mail.fake ? 'mx-fb-bad' : 'mx-fb-half'}`} style={{ fontSize: '1.05em' }}>
                {ok ? '✔ Точно така!' : wrongText}
              </div>
              <RobotTip>{mail.why}</RobotTip>
              <div className="mx-actions">
                <button type="button" className="mx-btn" onClick={next} ref={focusNoScroll}>
                  {allDone ? 'Готово!' : 'Напред ➜'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
