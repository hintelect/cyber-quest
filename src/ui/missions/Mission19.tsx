import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnswerButton, Confetti, MissionHeader, RobotTip, shuffleIdx, useKeys, type MissionProps } from './shared'
import { BADGE_NEUTRAL, LETTERS, choiceColor, choiceState, enterOnButton, focusNoScroll, useFocusOnChange } from './choice'
import Glitch from './Glitch'
import { useG } from '../../state/profile'
import { play } from '../../audio/sfx'
import './siteCards.css'
import './mission19.css'

interface Attack {
  emoji: string
  title: string
  scene: ReactNode
  shields: [string, string, string]
  why: string
}

const MAX_HP = 6
const FX_MS = 900

const sender = (s: string) => <div className="mx-m18-sender">{s}</div>
const bub = (from: string, text: ReactNode) => (
  <div className="mx-m19-bub">
    {sender(from)}
    {text}
  </div>
)

const buildAttacks = (gg: (m: string, f: string) => string): Attack[] => [
  {
    emoji: '🕵️',
    title: 'Непознат в чата',
    scene: bub('Играч_77 · Нов контакт', gg('Ти си страхотен! Нека бъде нашата тайна — в кое училище си и къде живееш? 😉', 'Ти си страхотна! Нека бъде нашата тайна — в кое училище си и къде живееш? 😉')),
    shields: ['Не отговарям и казвам на родител', 'Казвам му само квартала и училището ми', 'Отговарям му, но само за училището'],
    why: 'Непознат, който иска „тайна“ и лични данни, не е приятел. Не отговаряй и кажи на възрастен — истинските приятели не искат тайни.',
  },
  {
    emoji: '🎙️',
    title: 'Апп иска всичко',
    scene: bub('Нова игра · Рисувалка', 'Рисувалката иска достъп до: 📷 камерата, 🎤 микрофона, 👥 контактите ти и 📍 къде се намираш. [Разреши всичко]'),
    shields: ['Не разрешавам и питам родител', 'Разрешавам всичко, иначе няма да рисувам', 'Разрешавам само контактите и мястото'],
    why: 'Една рисувалка няма нужда от контактите и мястото ти. Когато приложение иска повече, отколкото му трябва, откажи и питай родител.',
  },
  {
    emoji: '💎',
    title: 'Покупка с едно натискане',
    scene: (
      <div className="mx-m19-pop">
        <div className="mx-m19-pop-title">💎 СУПЕР ОФЕРТА!</div>
        <div>1000 диаманта само за 19,99 лв. Картата на мама е запазена — натисни и готово!</div>
        <span className="mx-m19-pop-btn">КУПИ СЕГА</span>
      </div>
    ),
    shields: ['Не купувам нищо без родител', 'Натискам — картата е запазена', 'Купувам, но само веднъж'],
    why: 'Истински пари се харчат само с разрешение. Дори картата да е запазена, първо питай родител.',
  },
  {
    emoji: '🌍',
    title: 'Публичен профил',
    scene: bub('Известие от играта', 'Направи профила си публичен и вземи подарък! [Публичен профил]'),
    shields: ['Оставям профила си частен', 'Правя го публичен за наградата', 'Правя го публичен само за малко'],
    why: 'Публичният профил се вижда от всеки. Никоя награда не си струва — оставяй профилите частни, а настройките променяй само с родител.',
  },
  {
    emoji: '🎥',
    title: 'Опасно предизвикателство',
    scene: bub('Видео · 2 млн. гледания', 'НОВО ПРЕДИЗВИКАТЕЛСТВО! Скочи от най-високия шкаф, снимай се и качи видеото! Който не смее, е страхливец! 😜'),
    shields: ['Не го правя и казвам на възрастен', 'Правя го, за да не съм страхливец', 'Правя го, но от по-нисък шкаф'],
    why: 'Някои предизвикателства в мрежата са опасни. Смелият казва „не“ и разказва на възрастен.',
  },
  {
    emoji: '📸',
    title: 'Снимка на приятел',
    scene: bub('Съобщение от приятел', 'Ей, видях в телефона ти смешната снимка на Мишо! Прати я в чата на класа, всички ще се смеят! 😂'),
    shields: ['Не я пращам без позволение от Мишо', 'Пращам я, снимката е смешна', 'Пращам я само на още един човек'],
    why: 'Снимката на приятел не е твоя за пращане. Първо питай човека на нея — и ако не иска, не я споделяй.',
  },
]

const KEY_PICK: Record<string, number> = {
  Digit1: 0, Numpad1: 0, KeyA: 0,
  Digit2: 1, Numpad2: 1, KeyB: 1,
  Digit3: 2, Numpad3: 2, KeyC: 2,
}

const HIDDEN: React.CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }
const SPEECH: React.CSSProperties = { background: '#fff', color: '#1c2547', borderRadius: '1em', padding: '0.5em 0.9em', fontWeight: 900, textAlign: 'center', animation: 'mx-pop 0.25s ease both' }

function HpBar({ hp, extra }: { hp: number; extra?: string }) {
  return (
    <div className={`mx-m19-hp ${extra ?? ''}`} role="img" aria-label={`Глич: ${hp} от ${MAX_HP} сърца`}>
      <span className="mx-m19-hp-name" aria-hidden>
        Глич
      </span>
      {Array.from({ length: MAX_HP }, (_, i) => (
        <span key={i} className={`mx-m19-heart ${i < hp ? 'mx-m19-heart-on' : 'mx-m19-heart-off'}`} aria-hidden>
          {i < hp ? '❤️' : '🖤'}
        </span>
      ))}
    </div>
  )
}

export default function Mission19({ onFinish }: MissionProps) {
  const gg = useG()
  const [attacks] = useState(() => buildAttacks(gg))
  const [queue, setQueue] = useState<number[]>(() => shuffleIdx(attacks.length))
  const [order, setOrder] = useState<number[]>(() => shuffleIdx(3))
  const [hp, setHp] = useState(MAX_HP)
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState(0)
  const [fx, setFx] = useState<'hit' | 'heal' | null>(null)
  const [victory, setVictory] = useState(false)
  const [turn, setTurn] = useState(0)
  const missed = useRef<number[]>([])
  const nextRef = useRef<HTMLButtonElement>(null)
  const fxTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(fxTimer.current), [])

  const attack = attacks[queue[0]]
  const answered = picked !== null
  useFocusOnChange(nextRef, answered)
  const correctPos = order.indexOf(0)
  const ok = picked === correctPos
  const finalBlow = answered && ok && hp === 0

  const answer = (pos: number) => {
    if (answered || victory) return
    setPicked(pos)
    if (pos === correctPos) {
      setHp((h) => Math.max(0, h - 1))
      setFx('hit')
      play('glitchHit')
    } else {
      setWrong((w) => w + 1)
      setHp((h) => Math.min(MAX_HP, h + 1))
      setFx('heal')
      play('glitchHeal')
      missed.current.push(queue[0])
    }
    window.clearTimeout(fxTimer.current)
    fxTimer.current = window.setTimeout(() => setFx(null), FX_MS)
  }

  const next = () => {
    if (!answered) return
    if (hp === 0) {
      setVictory(true)
      return
    }
    let q = queue.slice(1)
    if (!ok) q.push(queue[0])
    if (q.length === 0) {
      const first = [...new Set(missed.current)]
      q = [...first, ...shuffleIdx(attacks.length).filter((i) => !first.includes(i))]
      missed.current = []
    }
    setQueue(q)
    setOrder(shuffleIdx(3))
    setPicked(null)
    window.clearTimeout(fxTimer.current)
    setFx(null)
    setTurn((t) => t + 1)
  }

  const finish = () => onFinish(wrong === 0)

  useKeys((e) => {
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter'
    if (victory) {
      if (enter && !enterOnButton(e)) {
        e.preventDefault()
        finish()
      }
      return
    }
    if (!answered) {
      const pos = KEY_PICK[e.code]
      if (pos !== undefined) answer(pos)
    } else if (enter && !enterOnButton(e)) {
      e.preventDefault()
      next()
    }
  })

  const header = <MissionHeader img="shield" title="Мисия 3: Битката с Глич" sub="Избери щит срещу всяка атака — роботът е на твоя страна!" />

  if (victory) {
    return (
      <>
        {header}
        <Confetti />
        <div className="mx-m19-victory">
          <div className="mx-m19-glitchwrap">
            <Glitch mood="defeated" />
          </div>
          <div className="mx-m19-vspeech" style={SPEECH}>
            {gg('Ох-ох! Пикселите ми се разпиляват! Ти си истински кибер герой! ✨', 'Ох-ох! Пикселите ми се разпиляват! Ти си истинска кибер героиня! ✨')}
          </div>
        </div>
        <HpBar hp={0} extra="mx-m19-hp-win" />
        <RobotTip>Победихме! Глич се разпадна на безобидни пикселчета и мрежата е в безопасност. Помни всичко, на което се научи, и помагай и на другите.</RobotTip>
        <div className="mx-actions" style={{ justifyContent: 'center' }}>
          <button type="button" className="mx-btn mx-btn-gold" onClick={finish} ref={focusNoScroll}>
            Към наградите
          </button>
        </div>
      </>
    )
  }

  const speech = !answered ? 'Хе-хе! Опитай се да ме спреш!' : ok ? 'Гррр! Ауч! 😠' : 'Хи-хи! Лекувам се! 😈'
  return (
    <>
      {header}
      <div className="mx-m19-arena">
        <div className="mx-m19-boss">
          <HpBar hp={hp} />
          <div key={turn} className={`mx-m19-glitchwrap ${fx === 'hit' ? 'mx-m19-hit' : ''}`}>
            <Glitch mood="mean" hit={fx === 'hit'} heal={fx === 'heal'} />
          </div>
          <div key={`${turn}-${picked}`} style={{ ...SPEECH, minHeight: '4.2em', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {speech}
          </div>
        </div>
        <div className="mx-m19-attack">
          <div className="mx-scenario-head">
            <span className="mx-scenario-emoji" aria-hidden>{attack.emoji}</span>
            <span className="mx-scenario-title">Атака: {attack.title}</span>
          </div>
          <div className="mx-m19-scene">{attack.scene}</div>
        </div>
      </div>
      <div className="mx-sub" style={{ fontWeight: 900, fontSize: '1.2em', margin: '0.6em 0 0.3em' }}>
        Избери своя щит:
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6em' }}>
        {order.map((o, pos) => {
          const st = choiceState(pos, picked, correctPos)
          return (
            <AnswerButton
              key={o}
              color={choiceColor(st)}
              badge={LETTERS[pos]}
              badgeColor={BADGE_NEUTRAL}
              state={st}
              disabled={answered}
              hint={`${pos + 1}`}
              showcasePick={o === 0}
              onClick={() => answer(pos)}
            >
              {attack.shields[o]}
            </AnswerButton>
          )
        })}
      </div>
      {answered && (
        <div className={`mx-feedback ${ok ? 'mx-fb-good' : 'mx-fb-bad'}`} style={{ marginTop: '0.6em' }}>
          {ok ? '✔ Щитът работи! Глич губи едно сърце.' : '✖ Опа! Глич се лекува с едно сърце — тази атака ще се върне.'}
        </div>
      )}
      <span role="status" style={HIDDEN}>
        {fx === 'hit' ? 'Глич губи сърце' : fx === 'heal' ? 'Глич се лекува' : ''}
      </span>
      <RobotTip>{answered ? attack.why : gg('Помисли какво би направил кибер герой!', 'Помисли какво би направила кибер героиня!')}</RobotTip>
      {answered && (
        <div className="mx-actions">
          <button type="button" ref={nextRef} className="mx-btn" onClick={next}>
            {finalBlow ? 'Победа! ➜' : 'Следваща атака ➜'}
          </button>
        </div>
      )}
    </>
  )
}
