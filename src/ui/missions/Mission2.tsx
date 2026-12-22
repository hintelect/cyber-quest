import { useMemo, useState } from 'react'
import { MissionHeader, RobotTip, shuffled, useKeys, type MissionProps } from './shared'
import './mission2.css'

type Kind = 'word' | 'digit' | 'sym'
interface Token {
  kind: Kind
  text: string
}

const WORD_POOL = ['Слон', 'Луна', 'Кекс', 'Ракета', 'Тигър', 'Облак', 'Дъга', 'Пингвин', 'Дракон', 'Ябълка', 'Вулкан', 'Делфин', 'Звезда', 'Костенурка', 'Пирати', 'Мравка']
const SYMBOLS = ['!', '#', '?', '@', '*']
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const CAP: Record<Kind, number> = { word: 4, digit: 2, sym: 2 }

const suggest = () => ({
  words: shuffled(WORD_POOL).slice(0, 8),
  digits: shuffled(DIGITS).slice(0, 3),
})

const LEVELS = [
  { label: 'Много слаба', color: '#ef4a4a' },
  { label: 'Слаба', color: '#ff8a3c' },
  { label: 'Средна', color: '#ffd23c' },
  { label: 'Силна', color: '#3fd65a' },
]

export default function Mission2({ onFinish }: MissionProps) {
  const [sug, setSug] = useState(suggest)
  const [sel, setSel] = useState<Token[]>([])

  const pw = sel.map((t) => t.text).join('')
  const count = (k: Kind) => sel.filter((t) => t.kind === k).length
  const rules = useMemo(
    () => [
      { text: 'Поне 3 думи', ok: count('word') >= 3 },
      { text: 'Има цифра', ok: count('digit') >= 1 },
      { text: 'Има знак', ok: count('sym') >= 1 },
      { text: 'Поне 12 символа', ok: [...pw].length >= 12 },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sel],
  )
  const score = rules.filter((r) => r.ok).length
  const level = score <= 1 ? 0 : score - 1
  const strong = level === 3

  const isUsed = (kind: Kind, text: string) => sel.some((t) => t.kind === kind && t.text === text)
  const toggle = (kind: Kind, text: string) => {
    if (isUsed(kind, text)) {
      setSel((s) => s.filter((t) => !(t.kind === kind && t.text === text)))
    } else if (count(kind) < CAP[kind]) {
      setSel((s) => [...s, { kind, text }])
    }
  }
  const undo = () => setSel((s) => s.slice(0, -1))
  const done = () => {
    if (strong) onFinish(true)
  }

  useKeys((e) => {
    if (e.code === 'Backspace') {
      e.preventDefault()
      undo()
    } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && strong) {
      // a focused Done button finishes through its own click
      if (e.target instanceof HTMLElement && e.target.dataset.mxDone) return
      e.preventDefault()
      done()
    }
  })

  const row = (title: string, emoji: string, kind: Kind, items: string[], cls: string) => (
    <div className="mx-card">
      <div className="mx-row-title">
        <span>{emoji}</span>
        <span>{title}</span>
      </div>
      <div className="mx-chips">
        {items.map((it) => {
          const used = isUsed(kind, it)
          return (
            <button key={it} type="button" className={`mx-chip ${cls} ${used ? 'mx-chip-used' : ''}`} disabled={!used && count(kind) >= CAP[kind]} onClick={() => toggle(kind, it)}>
              {it}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <>
      <MissionHeader img="shield" title="Мисия 2: Създай защитата" sub="Събери блокчетата в силна парола!" />
      <div className="mx-m2-grid">
        <div style={{ display: 'grid', gap: '0.7em', alignContent: 'start' }}>
          {row('Думи (избери 3)', '📝', 'word', sug.words, 'mx-chip-word')}
          {row('Цифра', '🔢', 'digit', sug.digits, 'mx-chip-digit')}
          {row('Знак', '✨', 'sym', SYMBOLS, 'mx-chip-sym')}
        </div>

        <div style={{ display: 'grid', gap: '0.7em', alignContent: 'start' }}>
          <div>
            <div className="mx-pwfield mx-m2-pw" aria-label="Твоята парола">
              {pw ? <span>{pw}</span> : <span className="mx-pwfield-placeholder">Натискай блокчетата…</span>}
            </div>
            <div className="mx-tools" style={{ marginTop: 0 }}>
              <button type="button" className="mx-btn mx-btn-small" onClick={undo} disabled={sel.length === 0}>
                ⌫ Изтрий
              </button>
              <button type="button" className="mx-btn mx-btn-small" onClick={() => setSug(suggest())}>
                🔀 Разбъркай
              </button>
            </div>
          </div>

          <div className="mx-card">
            <div className="mx-meter-label">
              <span style={{ color: LEVELS[level].color }}>{LEVELS[level].label}</span>
              <span style={{ fontSize: '0.7em', color: '#9fc4ff' }}>{[...pw].length} символа</span>
            </div>
            <div className="mx-meter-bar">
              {LEVELS.map((l, i) => {
                const lit = pw ? i <= level : false
                return <div key={l.label} className="mx-meter-seg" style={lit ? { background: LEVELS[level].color, boxShadow: `0 0 0.6em ${LEVELS[level].color}` } : undefined} />
              })}
            </div>
            <ul className="mx-rules">
              {rules.map((r) => (
                <li key={r.text} className={`mx-rule ${r.ok ? 'mx-rule-ok' : ''}`}>
                  <span className="mx-tick">{r.ok ? '✔' : ''}</span>
                  {r.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '0.9em' }}>
        <RobotTip>Никога не използвай тази парола наистина — измисли своя по същия начин!</RobotTip>
      </div>
      <div className="mx-actions" style={{ marginTop: '0.8em' }}>
        <button type="button" className="mx-btn" data-mx-done="1" disabled={!strong} onClick={done}>
          Готово!
        </button>
      </div>
    </>
  )
}
