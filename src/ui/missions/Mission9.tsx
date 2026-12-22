import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { AnswerButton, MissionHeader, RobotTip, useKeys, type AnsState, type MissionProps } from './shared'
import { choiceColor, enterOnButton, focusNoScroll } from './choice'
import { useG } from '../../state/profile'
import './mission9.css'

interface Clue {
  id: string
  label: string
  /** ellipse used for the red circle */
  cx: number
  cy: number
  rx: number
  ry: number
  /** label pill position (centre x, y) */
  lx: number
  ly: number
  tip: string
  /** feminine wording of the tip, when it differs */
  tipF?: string
  hint: string
}

const CLUES: Clue[] = [
  { id: 'num', label: 'Номер на къщата', cx: 182, cy: 252, rx: 34, ry: 34, lx: 120, ly: 205, tip: 'Номерът на къщата показва точния ти адрес!', hint: 'Погледни стената до вратата на къщата. Има ли нещо с цифри?' },
  { id: 'logo', label: 'Училище', cx: 300, cy: 288, rx: 32, ry: 28, lx: 300, ly: 345, tip: 'Логото на тениската издава в кое училище учиш.', hint: 'Какво има на тениската на детето?' },
  { id: 'sign', label: 'Име на улицата', cx: 496, cy: 207, rx: 76, ry: 30, lx: 496, ly: 165, tip: 'Табелата с улицата казва къде живееш или си.', hint: 'Търси табела на тънък стълб вдясно.' },
  { id: 'tag', label: 'Къде си', cx: 108, cy: 38, rx: 100, ry: 26, lx: 330, ly: 38, tip: 'Етикетът за локация показва къде точно си бил.', tipF: 'Етикетът за локация показва къде точно си била.', hint: 'Погледни горния ляв ъгъл на снимката.' },
  { id: 'plate', label: 'Номер на колата', cx: 580, cy: 389, rx: 54, ry: 24, lx: 580, ly: 340, tip: 'Номерът на колата може да се свърже със семейството ти.', hint: 'Погледни колата вдясно. Има ли нещо с букви и цифри?' },
]

type DecoyId = 'sky' | 'tree' | 'cat'
interface Decoy {
  id: DecoyId
  name: string
  /** flash rect x, y, w, h */
  flash: [number, number, number, number]
}
const DECOYS: Decoy[] = [
  { id: 'sky', name: 'небе', flash: [0, 0, 720, 95] },
  { id: 'tree', name: 'дърво', flash: [575, 123, 124, 124] },
  { id: 'cat', name: 'коте', flash: [50, 355, 85, 50] },
]

const clueOf = (id: string) => CLUES.find((c) => c.id === id)!

/** Invisible touch margin around each clue ellipse, in viewBox units. */
const HIT_PAD = 22

/** Area kept by the crop animation (just the kid). */
const HOLE = { x: 225, y: 95, w: 170, h: 290 }

const START_MSG = 'Намери 5 скрити неща, които издават къде живееш и учиш. Докосни ги!'

/** Enter / Space on a focused hotspot. Handled on the element itself, not through useKeys. */
function activate(e: KeyboardEvent, fn: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    e.stopPropagation()
    fn()
  }
}

export default function Mission9({ onFinish }: MissionProps) {
  const gg = useG()
  const [found, setFound] = useState<string[]>([])
  const [wrong, setWrong] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [hintId, setHintId] = useState<string | null>(null)
  const [flash, setFlash] = useState<{ id: DecoyId; k: number } | null>(null)
  const [msg, setMsg] = useState(START_MSG)
  const [choice, setChoice] = useState<number | null>(null) // 0 publish, 1 crop, 2 skip
  const [mistake, setMistake] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const foundRef = useRef<string[]>([])
  const hintRef = useRef<string | null>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const all = found.length === CLUES.length
  const safeChoice = choice === 1 || choice === 2
  const cropped = choice === 1
  const cursor = all ? 'default' : 'pointer'

  const clearHint = () => {
    window.clearTimeout(timer.current)
    hintRef.current = null
    setHintId(null)
  }

  const tapClue = (id: string) => {
    if (foundRef.current.length === CLUES.length || foundRef.current.includes(id)) return
    const updated = [...foundRef.current, id]
    foundRef.current = updated
    setFound(updated)
    if (hintRef.current === id) clearHint()
    const c = clueOf(id)
    const tip = gg(c.tip, c.tipF ?? c.tip)
    setMsg(updated.length === CLUES.length ? `${tip} Намери всичките 5!` : tip)
  }
  const tapDecoy = (d: Decoy) => {
    if (foundRef.current.length === CLUES.length) return
    setWrong((w) => w + 1)
    setFlash({ id: d.id, k: Date.now() })
    setMsg(`Тук няма тайна — това е ${d.name}. Опитай пак!`)
  }
  const hint = () => {
    const rest = CLUES.filter((c) => !foundRef.current.includes(c.id))
    if (rest.length === 0) return
    const c = rest[Math.floor(Math.random() * rest.length)]
    setHinted(true)
    setMsg(c.hint)
    window.clearTimeout(timer.current)
    hintRef.current = c.id
    setHintId(c.id)
    timer.current = window.setTimeout(clearHint, 3500)
  }
  const choose = (i: number) => {
    if (!all || safeChoice) return
    setChoice(i)
    if (i === 0) setMistake(true)
  }
  const finish = () => {
    if (safeChoice) onFinish(!mistake && wrong === 0 && !hinted)
  }

  useKeys((e) => {
    if (!all) return
    const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
    const n = k >= 0 ? k : ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code)
    if (n >= 0) choose(n)
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && safeChoice && !enterOnButton(e)) {
      e.preventDefault()
      finish()
    }
  })

  const stateFor = (i: number): AnsState => {
    if (choice === null) return 'idle'
    if (choice === i) return i === 0 ? 'wrong' : 'correct'
    if (safeChoice) return 'dim'
    return 'idle'
  }

  const counter = (
    <div className="mx-found" aria-live="polite">
      Намерени: <b>{found.length}/{CLUES.length}</b>
    </div>
  )

  const hintClue = hintId && !found.includes(hintId) ? clueOf(hintId) : null
  const flashDecoy = flash ? DECOYS.find((d) => d.id === flash.id)! : null

  return (
    <>
      <MissionHeader img="world_map" title="Мисия 3: Снимката издава" sub="Намери всичко, което издава къде живееш и учиш." extra={counter} />

      <div className="mx-m9-scene">
        <svg viewBox="0 0 720 450" role="group" aria-label="Селфи на дете пред къща" className="mx-m9-svg">
          <defs>
            <linearGradient id="m9sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7cc4ff" />
              <stop offset="1" stopColor="#d6efff" />
            </linearGradient>
            <filter id="m9blur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>
          {/* sky + sun + cloud */}
          <rect width="720" height="450" fill="url(#m9sky)" />
          <circle cx="650" cy="50" r="28" fill="#ffe27a" />
          <g fill="#fff" opacity="0.95">
            <ellipse cx="480" cy="55" rx="46" ry="16" />
            <ellipse cx="510" cy="45" rx="30" ry="18" />
          </g>
          {/* ground + road */}
          <rect y="365" width="720" height="85" fill="#7ccb6a" />
          <rect y="400" width="720" height="50" fill="#6b7280" />
          <g fill="#f4f4f4">
            <rect x="40" y="422" width="60" height="6" rx="3" />
            <rect x="180" y="422" width="60" height="6" rx="3" />
            <rect x="320" y="422" width="60" height="6" rx="3" />
          </g>
          {/* house */}
          <rect x="40" y="130" width="340" height="240" fill="#f4d9a8" />
          <path d="M20 135L210 35l190 100z" fill="#c4533d" />
          <rect x="70" y="250" width="64" height="120" rx="4" fill="#7a4a2a" />
          <circle cx="122" cy="315" r="4" fill="#ffd75a" />
          <rect x="70" y="170" width="80" height="62" fill="#9fd4ff" stroke="#fff" strokeWidth="5" />
          <rect x="260" y="170" width="90" height="62" fill="#9fd4ff" stroke="#fff" strokeWidth="5" />
          <line x1="305" y1="170" x2="305" y2="232" stroke="#fff" strokeWidth="4" />
          {/* house number plate */}
          <rect x="158" y="230" width="48" height="44" rx="6" fill="#fff" stroke="#14264f" strokeWidth="3" />
          <text x="182" y="262" fontSize="30" fontWeight="900" textAnchor="middle" fill="#14264f" fontFamily="Nunito, sans-serif">12</text>
          {/* tree (decoy) */}
          <rect x="628" y="215" width="18" height="140" fill="#7a4a2a" />
          <circle cx="637" cy="185" r="62" fill="#3f9c4a" />
          <circle cx="600" cy="215" r="34" fill="#4fb35a" />
          <circle cx="676" cy="212" r="32" fill="#4fb35a" />
          {/* street sign */}
          <rect x="491" y="225" width="9" height="145" fill="#8a94a8" />
          <rect x="432" y="186" width="128" height="40" rx="6" fill="#1f6fd0" stroke="#fff" strokeWidth="3" />
          <text x="496" y="214" fontSize="22" fontWeight="900" textAnchor="middle" fill="#fff" fontFamily="Nunito, sans-serif">ул. Липа</text>
          {/* cat (decoy) */}
          <g>
            <ellipse cx="85" cy="392" rx="26" ry="15" fill="#f0a04b" />
            <circle cx="108" cy="378" r="13" fill="#f0a04b" />
            <path d="M99 368l3-12 7 8zM115 368l-1-12-8 7z" fill="#f0a04b" />
            <circle cx="104" cy="377" r="2" fill="#222" />
            <circle cx="113" cy="377" r="2" fill="#222" />
            <path d="M60 392q-18-6-10-22" stroke="#f0a04b" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
          {/* car */}
          <g>
            <path d="M488 372l28-34h98l40 34z" fill="#e9eef7" stroke="#9aa6c0" strokeWidth="2" />
            <rect x="480" y="360" width="236" height="52" rx="14" fill="#d9363e" />
            <path d="M530 338h66l24 24h-120z" fill="#bfe3ff" />
            <circle cx="534" cy="414" r="18" fill="#222" />
            <circle cx="534" cy="414" r="8" fill="#aaa" />
            <circle cx="664" cy="414" r="18" fill="#222" />
            <circle cx="664" cy="414" r="8" fill="#aaa" />
            <rect x="534" y="374" width="94" height="30" rx="4" fill="#fff" stroke="#14264f" strokeWidth="2" />
            <text x="581" y="395" fontSize="13" textLength="76" lengthAdjust="spacingAndGlyphs" fontWeight="900" textAnchor="middle" fill="#14264f" fontFamily="Nunito, sans-serif">СА 1234 АВ</text>
          </g>
          {/* kid */}
          <g>
            <rect x="268" y="320" width="22" height="48" rx="8" fill="#2d4a9c" />
            <rect x="310" y="320" width="22" height="48" rx="8" fill="#2d4a9c" />
            <path d="M255 332v-70q0-22 22-22h46q22 0 22 22v70z" fill="#ffd75a" />
            <path d="M345 258l40-40" stroke="#f6c9a0" strokeWidth="18" strokeLinecap="round" />
            <circle cx="390" cy="212" r="10" fill="#f6c9a0" />
            <rect x="388" y="196" width="20" height="30" rx="4" fill="#222" transform="rotate(20 398 211)" />
            <circle cx="300" cy="195" r="46" fill="#f6c9a0" />
            <path d="M254 190c0-34 22-48 46-48s46 14 46 48c-12-16-26-24-46-24s-34 8-46 24z" fill="#5a3a22" />
            <circle cx="284" cy="198" r="5" fill="#222" />
            <circle cx="316" cy="198" r="5" fill="#222" />
            <path d="M282 215q18 18 36 0" stroke="#a24a2e" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="274" cy="212" r="7" fill="#ff9aa0" opacity="0.6" />
            <circle cx="326" cy="212" r="7" fill="#ff9aa0" opacity="0.6" />
            {/* school logo on shirt */}
            <circle cx="300" cy="288" r="26" fill="#fff" stroke="#1f55c9" strokeWidth="4" />
            <text x="300" y="285" fontSize="13" fontWeight="900" textAnchor="middle" fill="#1f55c9" fontFamily="Nunito, sans-serif">125</text>
            <text x="300" y="300" fontSize="13" fontWeight="900" textAnchor="middle" fill="#1f55c9" fontFamily="Nunito, sans-serif">СУ</text>
          </g>
          {/* location tag overlay */}
          <g>
            <rect x="14" y="16" width="190" height="44" rx="22" fill="rgba(20,30,60,0.78)" />
            <text x="108" y="45" fontSize="19" fontWeight="800" textAnchor="middle" fill="#fff" fontFamily="Nunito, sans-serif">📍 Парк Липа, София</text>
          </g>

          {/* crop + blur animation (choice 1: "Изрежи") */}
          {cropped && (
            <g>
              <ellipse cx="300" cy="288" rx="40" ry="36" fill="#9aa6c0" filter="url(#m9blur)" className="mx-m9-blur" />
              <rect className="mx-crop mx-crop-t" x="0" y="0" width="720" height={HOLE.y} />
              <rect className="mx-crop mx-crop-b" x="0" y={HOLE.y + HOLE.h} width="720" height={450 - HOLE.y - HOLE.h} />
              <rect className="mx-crop mx-crop-l" x="0" y={HOLE.y} width={HOLE.x} height={HOLE.h} />
              <rect className="mx-crop mx-crop-r" x={HOLE.x + HOLE.w} y={HOLE.y} width={720 - HOLE.x - HOLE.w} height={HOLE.h} />
              <rect className="mx-crop-frame" x={HOLE.x} y={HOLE.y} width={HOLE.w} height={HOLE.h} fill="none" stroke="#ffd75a" strokeWidth="4" strokeDasharray="14 8" />
            </g>
          )}

          {/* decoy hotspots (under the clues) */}
          {!cropped && (
            <>
              <g role="button" tabIndex={all ? -1 : 0} aria-label="Небе" onClick={() => tapDecoy(DECOYS[0])} onKeyDown={(e) => activate(e, () => tapDecoy(DECOYS[0]))} style={{ cursor }}>
                <rect className="mx-m9-focus" x="0" y="0" width="720" height="95" fill="transparent" />
              </g>
              <g role="button" tabIndex={all ? -1 : 0} aria-label="Дърво" onClick={() => tapDecoy(DECOYS[1])} onKeyDown={(e) => activate(e, () => tapDecoy(DECOYS[1]))} style={{ cursor }}>
                <circle className="mx-m9-focus" cx="637" cy="185" r="62" fill="transparent" />
              </g>
              <g role="button" tabIndex={all ? -1 : 0} aria-label="Коте" onClick={() => tapDecoy(DECOYS[2])} onKeyDown={(e) => activate(e, () => tapDecoy(DECOYS[2]))} style={{ cursor }}>
                <rect className="mx-m9-focus" x="50" y="355" width="85" height="50" fill="transparent" />
              </g>
              {flashDecoy && <rect key={flash!.k} className="mx-m9-flash" x={flashDecoy.flash[0]} y={flashDecoy.flash[1]} width={flashDecoy.flash[2]} height={flashDecoy.flash[3]} rx="14" />}
            </>
          )}

          {/* clue hotspots (above the decoys) */}
          {!cropped &&
            CLUES.map((c) => {
              const isFound = found.includes(c.id)
              return (
                <g
                  key={c.id}
                  role="button"
                  tabIndex={isFound ? -1 : 0}
                  aria-label={isFound ? c.label : 'Скрита следа'}
                  aria-disabled={isFound || undefined}
                  onClick={() => tapClue(c.id)}
                  onKeyDown={(e) => activate(e, () => tapClue(c.id))}
                  style={{ cursor: isFound ? 'default' : cursor }}
                >
                  <ellipse className="mx-m9-focus" cx={c.cx} cy={c.cy} rx={c.rx + HIT_PAD} ry={c.ry + HIT_PAD} fill="transparent" />
                </g>
              )
            })}

          {/* hint glow */}
          {hintClue && <ellipse className="mx-m9-hint" cx={hintClue.cx} cy={hintClue.cy} rx={hintClue.rx + 8} ry={hintClue.ry + 8} fill="none" stroke="#ffd75a" strokeWidth="5" strokeDasharray="10 7" pointerEvents="none" />}

          {/* found marks */}
          {!cropped &&
            found.map((id) => {
              const c = clueOf(id)
              const w = c.label.length * 9.5 + 22
              return (
                <g key={id} pointerEvents="none" className="mx-m9-found">
                  <ellipse cx={c.cx} cy={c.cy} rx={c.rx + 6} ry={c.ry + 6} fill="rgba(255,40,40,0.12)" stroke="#ff2d2d" strokeWidth="5" />
                  <rect x={c.lx - w / 2} y={c.ly - 15} width={w} height="30" rx="15" fill="#d9232d" stroke="#fff" strokeWidth="2" />
                  <text x={c.lx} y={c.ly + 6} fontSize="16" fontWeight="900" textAnchor="middle" fill="#fff" fontFamily="Nunito, sans-serif">{c.label}</text>
                </g>
              )
            })}
        </svg>
      </div>

      <div style={{ marginTop: '0.7em', display: 'flex', flexDirection: 'column', gap: '0.6em' }}>
        {!all ? (
          <div className="mx-m9-bar">
            <div style={{ flex: 1 }} role="status">
              <RobotTip>{msg}</RobotTip>
            </div>
            <button type="button" className="mx-btn mx-btn-small" onClick={hint}>
              💡 Подсказка
            </button>
          </div>
        ) : (
          <>
            <RobotTip>
              {choice === null && 'Браво, намери всичко! Заедно тези следи показват къде живееш и учиш. Какво ще направиш със снимката?'}
              {choice === 0 && 'Опа! Така всеки може да разбере къде живееш, къде учиш и къде си в момента. Избери по-безопасно!'}
              {choice === 1 && 'Много добре! Изрязахме снимката и размазахме логото — така не издава нищо. Можеш да я споделиш само с близки.'}
              {choice === 2 && gg('Също добър избор! Ако не си сигурен, по-добре не публикувай и попитай родител.', 'Също добър избор! Ако не си сигурна, по-добре не публикувай и попитай родител.')}
            </RobotTip>
            <div className="mx-m9-choices">
              <AnswerButton color={choiceColor(stateFor(0))} state={stateFor(0)} disabled={safeChoice} onClick={() => choose(0)} hint="1">
                Публикувай я така
              </AnswerButton>
              <AnswerButton color={choiceColor(stateFor(1))} state={stateFor(1)} disabled={safeChoice} onClick={() => choose(1)} hint="2">
                ✂️ Изрежи и скрий детайлите
              </AnswerButton>
              <AnswerButton color={choiceColor(stateFor(2))} state={stateFor(2)} disabled={safeChoice} onClick={() => choose(2)} hint="3">
                Не я публикувай
              </AnswerButton>
            </div>
            {safeChoice && (
              <div className="mx-actions">
                <button type="button" className="mx-btn" onClick={finish} ref={focusNoScroll}>
                  Готово!
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
