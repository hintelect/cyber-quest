import { useState, type ReactNode } from 'react'

/** Text segment; the second item marks the part that matters (domain, sender...). */
export type Seg = [string, boolean?]

export function Segs({ s, on }: { s: Seg[]; on: boolean }) {
  return (
    <>
      {s.map(([t, hl], i) => (
        <span key={i} className={on && hl ? 'mx-m13-hl' : undefined}>
          {t}
        </span>
      ))}
    </>
  )
}

/** "Показва се като → Всъщност е" card (same look as in mission 13). */
export function TruthCard({ shows, actual, realLook }: { shows: string; actual: string; realLook?: string }) {
  return (
    <div className="mx-m13-truth mx-slide">
      <div className="mx-m13-truth-title">Истината</div>
      <div className="mx-m13-truth-row">
        <div>
          <div className="mx-m13-truth-cap">Показва се като</div>
          <div className="mx-m13-truth-val">{shows}</div>
        </div>
        <span className="mx-m13-truth-arrow" aria-hidden>→</span>
        <div>
          <div className="mx-m13-truth-cap">Всъщност е</div>
          <div className="mx-m13-truth-val mx-m13-truth-real">{actual}</div>
        </div>
      </div>
      {realLook && <div className="mx-ntf-reallook">{realLook}</div>}
    </div>
  )
}

/** Top strip with a fact the kid can rely on. */
export function InfoStrip({ children }: { children: ReactNode }) {
  return (
    <div className="mx-m13-strip">
      <span className="mx-m13-strip-ico">🔖</span>
      <span>{children}</span>
    </div>
  )
}

/**
 * The game's email. Header, logo, layout and signature are the SAME for real and fake mails;
 * only the sender address and the button's link target differ.
 */
export function GameMailCard({
  addr,
  link,
  subject,
  greeting,
  text,
  cta,
  on,
}: {
  addr: Seg[]
  link: Seg[]
  subject: string
  greeting: string
  text: string
  cta: string
  /** Answered: reveal the link and highlight what matters. */
  on: boolean
}) {
  const [open, setOpen] = useState(false)
  const show = open || on
  return (
    <div className="mx-m13-mail mx-m5-mailcard">
      <div className="mx-m13-mail-head">
        <span className="mx-m13-mail-av">🎮</span>
        <div style={{ minWidth: 0 }}>
          <div className="mx-m13-mail-name">СуперИгри</div>
          <div className="mx-m13-mail-addr">
            &lt;<Segs s={addr} on={on} />&gt;
          </div>
        </div>
      </div>
      <div className="mx-m13-mail-subj">{subject}</div>
      <div className="mx-m13-mail-body">
        <div className="mx-m13-brand">🎮 СуперИгри</div>
        <div>{greeting}</div>
        <div>{text}</div>
        <span className="mx-m13-cta">{cta}</span>
        {!on && (
          <button type="button" className="mx-btn mx-btn-small mx-m13-linkbtn" aria-expanded={open} onClick={() => setOpen(!open)}>
            🔗 Покажи къде води бутонът
          </button>
        )}
        {show && (
          <div className="mx-m13-linkbar">
            → <Segs s={link} on={on} />
          </div>
        )}
        <div className="mx-m5-sign">Екипът на СуперИгри</div>
      </div>
    </div>
  )
}
