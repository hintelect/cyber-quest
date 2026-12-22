import { useId } from 'react'

/** Friendly-looking stranger "Геймър_2012": bright cap, big smile, headset. Pure SVG. */
export default function Gamer() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const hood = `gm-hood-${uid}`
  const cap = `gm-cap-${uid}`
  const glow = `gm-glow-${uid}`
  return (
    <svg viewBox="0 0 120 140" width="100%" style={{ maxWidth: '6.6em', filter: 'drop-shadow(0 0.3em 0.4em rgba(0,0,0,0.45))' }} aria-hidden>
      <defs>
        <linearGradient id={hood} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3ee0c0" />
          <stop offset="1" stopColor="#14a98e" />
        </linearGradient>
        <linearGradient id={cap} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb13a" />
          <stop offset="1" stopColor="#ff7a18" />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#ffe08a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="68" r="62" fill={`url(#${glow})`} />
      {/* hoodie */}
      <path d="M8 140 C8 108 30 98 60 98 C90 98 112 108 112 140 Z" fill={`url(#${hood})`} stroke="#0e7d69" strokeWidth="3" />
      <path d="M44 100 C50 112 70 112 76 100" fill="none" stroke="#0e7d69" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="118" r="5" fill="#ffd75a" stroke="#0e7d69" strokeWidth="2" />
      {/* neck + head */}
      <rect x="51" y="86" width="18" height="16" rx="6" fill="#f2b98f" />
      <ellipse cx="60" cy="62" rx="31" ry="32" fill="#ffd2a8" stroke="#d99a6c" strokeWidth="2" />
      {/* ears + headset */}
      <ellipse cx="29" cy="64" rx="5" ry="8" fill="#ffc196" />
      <ellipse cx="91" cy="64" rx="5" ry="8" fill="#ffc196" />
      <path d="M26 58 C26 28 94 28 94 58" fill="none" stroke="#3a3f6b" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="20" y="54" width="10" height="20" rx="5" fill="#ff4f7b" stroke="#3a3f6b" strokeWidth="2.5" />
      <rect x="90" y="54" width="10" height="20" rx="5" fill="#ff4f7b" stroke="#3a3f6b" strokeWidth="2.5" />
      <path d="M24 72 C24 86 40 90 50 88" fill="none" stroke="#3a3f6b" strokeWidth="3" strokeLinecap="round" />
      <circle cx="52" cy="88" r="3.4" fill="#3a3f6b" />
      {/* cap */}
      <path d="M28 52 C28 24 92 24 92 52 Z" fill={`url(#${cap})`} stroke="#c75a08" strokeWidth="2.5" />
      <path d="M60 28 L60 51" stroke="#fff" strokeWidth="3" opacity="0.55" />
      <path d="M26 52 C40 46 78 46 100 56 C86 60 44 60 26 52 Z" fill="#ff6a00" stroke="#c75a08" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="60" cy="25" r="3.5" fill="#fff" />
      {/* eyes */}
      <ellipse cx="47" cy="68" rx="5.5" ry="6.5" fill="#fff" />
      <ellipse cx="73" cy="68" rx="5.5" ry="6.5" fill="#fff" />
      <circle cx="48" cy="69" r="3.4" fill="#2a3a8a" />
      <circle cx="74" cy="69" r="3.4" fill="#2a3a8a" />
      <circle cx="49.2" cy="67.6" r="1.2" fill="#fff" />
      <circle cx="75.2" cy="67.6" r="1.2" fill="#fff" />
      {/* cheeks + smile */}
      <circle cx="39" cy="78" r="5" fill="#ff9aa0" opacity="0.55" />
      <circle cx="81" cy="78" r="5" fill="#ff9aa0" opacity="0.55" />
      <path d="M45 79 C50 92 70 92 75 79 Z" fill="#fff" stroke="#b5503c" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M52 84 C56 88 64 88 68 84" fill="none" stroke="#e96a73" strokeWidth="2" strokeLinecap="round" />
      {/* friendly brows */}
      <path d="M40 58 Q47 53 54 58" fill="none" stroke="#7a4a2a" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M66 58 Q73 53 80 58" fill="none" stroke="#7a4a2a" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}
