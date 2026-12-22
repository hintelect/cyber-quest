import { useEffect, useRef, useState } from 'react'
import { Dots, MissionHeader, RobotTip, shuffleIdx, useKeys, type MissionProps } from './shared'
import { enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import { play } from '../../audio/sfx'
import './mission11.css'

interface Ad {
  title: string
  text: string
  emoji: string
  big: string
  bg: string
}
interface Pop {
  id: number
  ad: Ad
  left: number
  top: number
  delay: number
  closing: boolean
}
interface Poof {
  id: number
  left: number
}
interface Fb {
  good: boolean
  text: string
}

const SLOTS: number[][] = [
  [3, 33, 63],
  [1, 22, 43, 64],
]
const TOTAL = 7
const CLOSE_MS = 380

const TIPS = [
  'Прозорците не са приятели! Не натискай големите бутони. Търси малкия „✕ Затвори“ в лентата на прозореца.',
  'Рекламите са хитри и рисуват фалшиви „X“. Истинският бутон за затваряне е само в лентата горе.',
  'Страшните предупреждения за „вируси“ са трик! Не натискай нищо в тях — затвори и кажи на възрастен.',
]
const TIP_DONE = 'Запомни: не натискай изскачащи прозорци и страшни предупреждения. Затвори ги и кажи на възрастен!'

const FB_REAL: Fb = { good: true, text: 'Браво! Затвори го с истинския бутон.' }
const FB_DECOY: Fb = { good: false, text: 'Този „X“ е нарисуван вътре в рекламата — не е истински! Истинският „✕ Затвори“ е в лентата с заглавието.' }
const FB_BIG: Fb = { good: false, text: 'Ой! Големите бутони са уловка — водят към вируси или кражба. Затвори прозореца само с малкия „✕ Затвори“ горе!' }
const FB_CLEAN: Fb = { good: false, text: 'Опа! „ПОЧИСТИ СЕГА“ е капан — така се инсталира истински вирус. Предупреждението е фалшиво!' }
const FB_SAFE: Fb = { good: true, text: 'Точно така! Затвори го и кажи на възрастен — той ще провери компютъра.' }

const buildWaves = (gg: (m: string, f: string) => string): Ad[][] => [
  [
    { title: 'Внимание!', text: 'Компютърът ти има вирус! Натисни ОК!', emoji: '🦠', big: 'ОК', bg: 'linear-gradient(135deg,#ff6a3d,#c4202a)' },
    { title: 'Поздравления!', text: 'Спечели награда!', emoji: '🎁', big: 'Вземи наградата!', bg: 'linear-gradient(135deg,#ffd75a,#ff8a1c)' },
    { title: 'Само днес', text: 'Изтегли безплатни монети!', emoji: '🪙', big: 'Изтегли', bg: 'linear-gradient(135deg,#4fd35f,#1c8a5a)' },
  ],
  [
    { title: 'Ти си късметлия!', text: gg('Ти си милионният посетител!', 'Ти си милионната посетителка!'), emoji: '🎉', big: 'Вземи наградата!', bg: 'linear-gradient(135deg,#b777ff,#7a35d6)' },
    { title: 'Обновяване', text: 'Обнови играта СЕГА, иначе спира!', emoji: '⚙️', big: 'ОК', bg: 'linear-gradient(135deg,#4b9bff,#1f55c9)' },
    { title: 'Безплатно!', text: 'Безплатни скинове за всички!', emoji: '🎨', big: 'Изтегли', bg: 'linear-gradient(135deg,#ff7ac2,#d12a8a)' },
    { title: 'Бавен телефон?', text: 'Ускори телефона си с един клик!', emoji: '🚀', big: 'ОК', bg: 'linear-gradient(135deg,#3ec8d8,#1a6f9a)' },
  ],
]

let popSeq = 0

function makePops(ads: Ad[], slots: number[]): Pop[] {
  const order = shuffleIdx(ads.length)
  return order.map((a, i) => ({
    id: ++popSeq,
    ad: ads[a],
    left: slots[i] + Math.floor(Math.random() * 4),
    top: Math.floor(Math.random() * 7) + (i % 2) * 3,
    delay: i * 0.35,
    closing: false,
  }))
}

export default function Mission11({ onFinish }: MissionProps) {
  const gg = useG()
  const [waves] = useState(() => buildWaves(gg))
  const [wave, setWave] = useState(0)
  const [pops, setPops] = useState<Pop[]>(() => makePops(waves[0], SLOTS[0]))
  const [poofs, setPoofs] = useState<Poof[]>([])
  const [mistakes, setMistakes] = useState<number[]>([0, 0, 0])
  const [closed, setClosed] = useState(0)
  const [fb, setFb] = useState<Fb | null>(null)
  const [banner, setBanner] = useState<string | null>(null)
  const [doneWaves, setDoneWaves] = useState(0)
  const [shake, setShake] = useState<{ key: string; n: number }>({ key: '', n: 0 })
  const [unsafeFlip] = useState(() => Math.random() < 0.5)
  const [cleanUsed, setCleanUsed] = useState(false)
  const [finished, setFinished] = useState(false)

  const timers = useRef<number[]>([])
  const closedIds = useRef(new Set<number>())
  const remaining = useRef(waves[0].length)
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  useEffect(() => {
    const list = timers.current
    return () => list.forEach((t) => window.clearTimeout(t))
  }, [])

  const mistake = (f: Fb, key: string) => {
    setMistakes((m) => m.map((v, i) => (i === wave ? v + 1 : v)))
    setFb(f)
    setShake((s) => ({ key, n: s.n + 1 }))
  }

  const closePop = (p: Pop) => {
    if (closedIds.current.has(p.id)) return
    closedIds.current.add(p.id)
    play('poof')
    setFb(FB_REAL)
    setClosed((c) => c + 1)
    setPops((arr) => arr.map((x) => (x.id === p.id ? { ...x, closing: true } : x)))
    const pid = p.id
    setPoofs((arr) => [...arr, { id: pid, left: p.left + 8 }])
    later(() => setPoofs((arr) => arr.filter((x) => x.id !== pid)), 700)
    remaining.current -= 1
    const last = remaining.current === 0
    const w = wave
    later(() => {
      setPops((arr) => arr.filter((x) => x.id !== pid))
      if (!last) return
      setDoneWaves(w + 1)
      setBanner(w === 0 ? 'Вълна 2 от 3!' : 'Внимание! Нещо голямо идва…')
      later(() => setBanner(null), 1700)
      later(() => {
        setFb(null)
        setWave(w + 1)
        if (w === 0) {
          remaining.current = waves[1].length
          setPops(makePops(waves[1], SLOTS[1]))
        }
      }, 700)
    }, CLOSE_MS)
  }

  const finishAlert = () => {
    if (finished) return
    setFinished(true)
    setDoneWaves(3)
    setFb(FB_SAFE)
  }
  const done = () => onFinish(mistakes.every((m) => m === 0))

  useKeys((e) => {
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && finished && !enterOnButton(e)) {
      e.preventDefault()
      done()
    }
  })

  const results = [0, 1, 2].map((i) => (i < doneWaves ? mistakes[i] === 0 : null))
  const alertOn = wave === 2 && !finished
  const shakeCls = (key: string) => (shake.key === key ? `mx-shake-${shake.n % 2}` : '')

  const safeBtn = (
    <button key="safe" type="button" className="mx-m11-safe" onClick={finishAlert}>
      Затвори и кажи на възрастен
    </button>
  )
  const cleanBtn = (
    <button
      key="clean"
      type="button"
      className="mx-m11-clean"
      disabled={cleanUsed}
      onClick={() => {
        setCleanUsed(true)
        mistake(FB_CLEAN, 'alert')
      }}
    >
      ПОЧИСТИ СЕГА
    </button>
  )

  return (
    <>
      <MissionHeader
        img="warning"
        title="Мисия 1: Изскачащите прозорци"
        sub="Затвори всеки прозорец с истинския малък бутон."
        extra={
          <div className="mx-sub" aria-live="polite">
            Затворени: <b>{closed}</b>/{TOTAL}
          </div>
        }
      />
      <Dots total={3} current={Math.min(wave, 2)} results={results} />

      <div className="mx-m11-win">
        <div className="mx-m11-bar">
          <i style={{ background: '#ff5f57' }} />
          <i style={{ background: '#febc2e' }} />
          <i style={{ background: '#28c840' }} />
          <span>🎮 СуперИгра</span>
        </div>
        <div className="mx-m11-scene">
          <div className="mx-m11-hud">Точки: 1240 · Ниво 5</div>
          <div className="mx-m11-hero" aria-hidden>
            🚀
          </div>
          <div className="mx-m11-star" aria-hidden>
            ⭐ ⭐ ⭐
          </div>

          {pops.map((p) => (
            <div
              key={p.id}
              className={`mx-m11-pop${p.closing ? ' mx-m11-out' : ''} ${shakeCls(`pop${p.id}`)}`}
              style={{ left: `${p.left}%`, top: `${p.top}em`, zIndex: pops.indexOf(p) + 1, animationDelay: p.closing ? undefined : `${p.delay}s` }}
            >
              <div className="mx-m11-ptitle">
                <span>{p.ad.title}</span>
                <button type="button" className="mx-m11-x" disabled={p.closing} onClick={() => closePop(p)}>
                  ✕ Затвори
                </button>
              </div>
              <div className="mx-m11-img" style={{ background: p.ad.bg }}>
                <span className="mx-m11-emoji">{p.ad.emoji}</span>
                <button type="button" className="mx-m11-decoy" aria-label="X от рекламата" disabled={p.closing} onClick={() => mistake(FB_DECOY, `pop${p.id}`)}>
                  ✕
                </button>
              </div>
              <div className="mx-m11-ptext">{p.ad.text}</div>
              <button type="button" className="mx-m11-big" disabled={p.closing} onClick={() => mistake(FB_BIG, `pop${p.id}`)}>
                {p.ad.big}
              </button>
            </div>
          ))}

          {poofs.map((p) => (
            <span key={p.id} className="mx-m11-poof" style={{ left: `${p.left}%`, top: '4em' }} aria-hidden>
              💨
            </span>
          ))}

          {banner && <div className="mx-m11-banner">{banner}</div>}

          {alertOn && !banner && (
            <div className={`mx-m11-alert ${shakeCls('alert')}`} role="alert">
              <div className="mx-m11-alert-ico">⚠️</div>
              <div className="mx-m11-alert-title">Сканиране за вируси…</div>
              <div className="mx-m11-scan">
                <i />
              </div>
              <div className="mx-m11-alert-sub">Открити 5 вируса!</div>
              <div className="mx-m11-alert-btns">{unsafeFlip ? [cleanBtn, safeBtn] : [safeBtn, cleanBtn]}</div>
            </div>
          )}

          {finished && <div className="mx-m11-calm">✔ Прозорецът е затворен. Всичко е спокойно!</div>}
        </div>
      </div>

      <div className="mx-m11-below">
        {fb && (
          <div className={`mx-feedback ${fb.good ? 'mx-fb-good' : 'mx-fb-bad'}`}>
            {fb.good ? '✔' : '✖'} {fb.text}
          </div>
        )}
        <RobotTip>{finished ? TIP_DONE : TIPS[Math.min(wave, 2)]}</RobotTip>
        {finished && (
          <div className="mx-actions">
            <button type="button" className="mx-btn" onClick={done} ref={focusNoScroll}>
              Готово!
            </button>
          </div>
        )}
      </div>
    </>
  )
}
