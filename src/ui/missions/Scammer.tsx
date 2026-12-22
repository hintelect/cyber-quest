import { useId } from 'react'

/** Hooded "scammer" avatar: dark hoodie, purple trim, black mask, angry eyes. Pure SVG. */
export default function Scammer() {
  const uid = useId()
  const hood = `${uid}-hood`
  const glow = `${uid}-glow`
  return (
    <svg viewBox="0 0 120 140" width="100%" style={{ maxWidth: '6.6em', filter: 'drop-shadow(0 0.3em 0.4em rgba(0,0,0,0.5))' }} aria-hidden>
      <defs>
        <linearGradient id={hood} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2a42" />
          <stop offset="1" stopColor="#14131f" />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#8a4dff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#8a4dff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="68" r="62" fill={`url(#${glow})`} />
      <path d="M8 140 C8 108 30 96 60 96 C90 96 112 108 112 140 Z" fill={`url(#${hood})`} stroke="#8a4dff" strokeWidth="3" />
      <path d="M46 98 L60 126 L74 98" fill="none" stroke="#8a4dff" strokeWidth="3" strokeLinejoin="round" />
      <line x1="53" y1="112" x2="52" y2="128" stroke="#b58bff" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="67" y1="112" x2="68" y2="128" stroke="#b58bff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M60 6 C28 6 14 34 18 62 C20 84 36 100 60 100 C84 100 100 84 102 62 C106 34 92 6 60 6 Z" fill={`url(#${hood})`} stroke="#8a4dff" strokeWidth="3.5" />
      <path d="M60 26 C40 26 30 44 32 62 C34 80 46 90 60 90 C74 90 86 80 88 62 C90 44 80 26 60 26 Z" fill="#07060d" />
      <ellipse cx="60" cy="58" rx="24" ry="12" fill="#e9b894" />
      <ellipse cx="48" cy="58" rx="7" ry="5" fill="#fff" />
      <ellipse cx="72" cy="58" rx="7" ry="5" fill="#fff" />
      <circle cx="49" cy="59" r="3" fill="#2a1a0a" />
      <circle cx="71" cy="59" r="3" fill="#2a1a0a" />
      <path d="M38 48 L56 55" stroke="#14131f" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M82 48 L64 55" stroke="#14131f" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M33 66 C40 76 80 76 87 66 L86 84 C78 94 42 94 34 84 Z" fill="#111019" stroke="#2c2a42" strokeWidth="1.5" />
    </svg>
  )
}
