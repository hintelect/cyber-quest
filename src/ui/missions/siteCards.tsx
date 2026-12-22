import { useState } from 'react'
import './siteCards.css'

/** Text segment; `{hl}` marks the part that differs between the two cards. */
export type Seg = string | { hl: string }

export interface Variant {
  /** Primary line (address / sender / number). */
  main: Seg[]
  /** Second line: certificate domain (web), link target (email), link in the message (chat). */
  second?: Seg[]
  saved?: boolean
  history?: boolean
}

/** Renders segments; the differing part is highlighted yellow only when `show`. */
export function Segs({ segs, show }: { segs: Seg[]; show: boolean }) {
  return (
    <>
      {segs.map((s, i) =>
        typeof s === 'string' ? (
          <span key={i}>{s}</span>
        ) : (
          <span key={i} className={show ? 'mx-m13-hl' : undefined}>
            {s.hl}
          </span>
        ),
      )}
    </>
  )
}

interface CardBase {
  /** Highlight the differing parts. */
  show?: boolean
  compact?: boolean
  glow?: boolean
}

const cardClass = (base: string, compact?: boolean) => `mx-m13-card ${base}${compact ? ' mx-m13-compact' : ''}`

export function WebCard({ url, cert, autoCert = false, compact, glow = false, show = false }: CardBase & { url: Seg[]; cert: Seg[]; autoCert?: boolean }) {
  const [open, setOpen] = useState(false)
  const certOpen = open || autoCert
  return (
    <div className={cardClass('mx-m13-browser', compact)}>
      <div className="mx-m13-url">
        <button type="button" className="mx-m13-lockbtn" aria-label="Катинарче — покажи сертификата" onClick={() => setOpen(!open)}>
          🔒
        </button>
        <span className={`mx-m13-urltext${glow ? ' mx-m13-glow' : ''}`}>
          <Segs segs={url} show={show} />
        </span>
      </div>
      {certOpen && (
        <div className="mx-m13-cert">
          <div className="mx-m13-cert-ok">🔒 Връзката е защитена</div>
          <div className="mx-m13-cert-for">Сертификат издаден за:</div>
          <span className="mx-m13-cert-dom">
            <Segs segs={cert} show={show} />
          </span>
        </div>
      )}
      <div className="mx-m13-page">
        <div className="mx-m13-brand">🎮 Гейм Шоп</div>
        <div className="mx-m13-prod">
          <span className="mx-m13-prod-img">🕹️</span>
          <div>
            <div className="mx-m13-prod-name">Геймпад Про</div>
            <span className="mx-m13-price">19,99 €</span>
          </div>
        </div>
        <span className="mx-m13-cta">Добави в количката</span>
        <div className="mx-m13-rev"><span className="mx-m13-stars">★★★★☆</span> <b>Бърза доставка</b></div>
        <div className="mx-m13-rev"><span className="mx-m13-stars">★★★★★</span> <b>Удобен е в ръцете</b></div>
        <div className="mx-m13-rev"><span className="mx-m13-stars">★★★★☆</span> <b>Добра цена за качеството</b></div>
      </div>
    </div>
  )
}

export function EmailCard({ addr, link, autoLink = false, compact, glow = false, show = false }: CardBase & { addr: Seg[]; link: Seg[]; autoLink?: boolean }) {
  const [open, setOpen] = useState(false)
  const linkOpen = open || autoLink
  return (
    <div className={cardClass('mx-m13-mail', compact)}>
      <div className="mx-m13-mail-head">
        <span className="mx-m13-mail-av">🎮</span>
        <div style={{ minWidth: 0 }}>
          <div className="mx-m13-mail-name">Гейм Шоп</div>
          <div className={`mx-m13-mail-addr${glow ? ' mx-m13-glow' : ''}`}>
            &lt;<Segs segs={addr} show={show} />&gt;
          </div>
        </div>
      </div>
      <div className="mx-m13-mail-subj">Потвърди поръчката си</div>
      <div className="mx-m13-mail-body">
        <div className="mx-m13-brand">🎮 Гейм Шоп</div>
        <div>Здравей! Поръчката ти е почти готова. Потвърди я с бутона по-долу.</div>
        <span className="mx-m13-cta">Виж поръчката</span>
        <button type="button" className="mx-btn mx-btn-small mx-m13-linkbtn" onClick={() => setOpen(!open)}>
          🔗 Покажи къде води бутонът
        </button>
        {linkOpen && (
          <div className="mx-m13-linkbar">
            → <Segs segs={link} show={show} />
          </div>
        )}
      </div>
    </div>
  )
}

export function ChatCard({
  name,
  avatar,
  num,
  saved = true,
  history,
  note,
  text,
  link,
  extra,
  single,
  compact,
  glow = false,
  show = false,
}: CardBase & {
  name: string
  avatar: string
  /** Number line (segments, may carry the highlight). */
  num: Seg[]
  /** Unsaved contact shows the «Нов номер» banner. */
  saved?: boolean
  /** Earlier bubbles: [text, mine]. */
  history?: [string, boolean][]
  /** Extra "them" bubble before the request (fake card). */
  note?: string
  /** Request bubble text. */
  text: string
  /** Link line under the request bubble. */
  link?: Seg[]
  /** Bubbles appended after the request: [text, mine]. */
  extra?: [string, boolean][]
  /** Round-7 single card (no А/Б). */
  single?: boolean
}) {
  const bub = ([t, mine]: [string, boolean], i: number) => (
    <div key={i} className={`mx-m13-bub ${mine ? 'mx-m13-bub-me' : 'mx-m13-bub-them'}`}>
      {t}
    </div>
  )
  return (
    <div className={cardClass(`mx-m13-chat${single ? ' mx-m13-single' : ''}`, compact)}>
      <div className="mx-m13-chat-head">
        <span className="mx-m13-chat-back">‹</span>
        <span className="mx-m13-chat-av">{avatar}</span>
        <div style={{ minWidth: 0 }}>
          <div className="mx-m13-chat-name">{name}</div>
          <div className={`mx-m13-chat-num${glow ? ' mx-m13-glow' : ''}`}>
            <Segs segs={num} show={show} />
          </div>
        </div>
      </div>
      <div className="mx-m13-chat-log">
        {!saved && <div className="mx-m13-chat-banner">Нов номер</div>}
        {history?.map(bub)}
        {note && <div className="mx-m13-bub mx-m13-bub-them">{note}</div>}
        <div className="mx-m13-bub mx-m13-bub-them">
          {text}
          {link && (
            <div className="mx-m13-bub-link">
              <Segs segs={link} show={show} />
            </div>
          )}
        </div>
        {extra?.map(bub)}
      </div>
    </div>
  )
}

export function TruthCard({ shown, actual }: { shown: string; actual: string }) {
  return (
    <div className="mx-m13-truth mx-slide">
      <div className="mx-m13-truth-title">Истината</div>
      <div className="mx-m13-truth-row">
        <div>
          <div className="mx-m13-truth-cap">Показва се като</div>
          <div className="mx-m13-truth-val">{shown}</div>
        </div>
        <span className="mx-m13-truth-arrow" aria-hidden>→</span>
        <div>
          <div className="mx-m13-truth-cap">Всъщност е</div>
          <div className="mx-m13-truth-val mx-m13-truth-real">{actual}</div>
        </div>
      </div>
    </div>
  )
}

export function LessonCard({ text, tip }: { text: string; tip?: string }) {
  return (
    <div className="mx-m13-lesson mx-slide">
      <div className="mx-m13-lesson-ico">🔖</div>
      <div className="mx-m13-lesson-text">{text}</div>
      {tip && <div className="mx-m13-lesson-tip">{tip}</div>}
    </div>
  )
}
