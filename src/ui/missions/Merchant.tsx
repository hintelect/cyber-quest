/** Sly merchant avatar for mission 12 (05b §3.2). */
export default function Merchant() {
  return (
    <svg viewBox="0 0 120 150" aria-hidden style={{ width: '100%', maxWidth: '7.4em', filter: 'drop-shadow(0 0.3em 0.4em rgba(0,0,0,0.45))' }}>
      <defs>
        <radialGradient id="mx-mer-glow" cx="60" cy="80" r="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff9a3c" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mx-mer-coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a3fd8" />
          <stop offset="1" stopColor="#53208f" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="80" r="64" fill="url(#mx-mer-glow)" />
      {/* coat */}
      <path d="M18 150 C18 120 32 106 60 106 C88 106 102 120 102 150 Z" fill="url(#mx-mer-coat)" stroke="#2c1048" strokeWidth="2" />
      <path d="M60 106 L42 118 L52 150 L60 128 Z" fill="#ff9a3c" />
      <path d="M60 106 L78 118 L68 150 L60 128 Z" fill="#ff9a3c" />
      <circle cx="60" cy="136" r="3" fill="#ff9a3c" stroke="#2c1048" strokeWidth="1" />
      <circle cx="60" cy="146" r="3" fill="#ff9a3c" stroke="#2c1048" strokeWidth="1" />
      {/* bow tie */}
      <path d="M60 110 L48 104 L48 116 Z M60 110 L72 104 L72 116 Z" fill="#ff5a3c" stroke="#2c1048" strokeWidth="1" />
      <circle cx="60" cy="110" r="3" fill="#ff5a3c" stroke="#2c1048" strokeWidth="1" />
      {/* face */}
      <ellipse cx="60" cy="74" rx="27" ry="30" fill="#f1c4a0" stroke="#2c1048" strokeWidth="1.5" />
      {/* hat */}
      <ellipse cx="60" cy="48" rx="40" ry="8" fill="#1d1230" />
      <path d="M38 48 L42 14 Q60 8 78 14 L82 48 Z" fill="#2a1a46" />
      <path d="M39 42 L81 42 L82 48 L38 48 Z" fill="#ff9a3c" />
      <rect x="54" y="40" width="12" height="9" rx="1.5" fill="none" stroke="#ffe0a8" strokeWidth="2" />
      {/* eyes and brows */}
      <ellipse cx="48" cy="68" rx="6" ry="5" fill="#fff" />
      <ellipse cx="72" cy="68" rx="6" ry="5" fill="#fff" />
      <circle cx="50" cy="68.5" r="2.6" fill="#1a1230" />
      <circle cx="70" cy="68.5" r="2.6" fill="#1a1230" />
      <path d="M40 60 L55 64" stroke="#2a1a0a" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M80 60 L65 64" stroke="#2a1a0a" strokeWidth="3.2" strokeLinecap="round" />
      {/* mustache */}
      <path d="M60 80 C54 74 40 76 36 84 C42 82 48 86 60 84 C72 86 78 82 84 84 C80 76 66 74 60 80 Z" fill="#2a1a0a" />
      <path d="M36 84 C32 82 31 78 34 76 M84 84 C88 82 89 78 86 76" fill="none" stroke="#2a1a0a" strokeWidth="2.5" strokeLinecap="round" />
      {/* sly smile */}
      <path d="M50 92 Q60 98 72 90" fill="none" stroke="#7a3c28" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}
