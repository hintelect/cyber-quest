/** The lifeguard helper of Mission 15 (05b §6.2). */
export default function Lifeguard({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 150" role="img" aria-label="Спасителят">
      <path d="M22 150 L26 100 Q60 86 94 100 L98 150 Z" fill="#e5383b" />
      <path d="M22 128 L98 128 L98 138 L22 138 Z" fill="#fff" />
      <path d="M48 96 L60 118 L72 96" fill="none" stroke="#ffd75a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="55" y="116" width="10" height="14" rx="4" fill="#ffd75a" stroke="#c98b10" strokeWidth="2" />
      <circle cx="60" cy="62" r="30" fill="#f6d2ad" />
      <path d="M28 54 Q30 22 60 22 Q90 22 92 54 Z" fill="#e5383b" />
      <path d="M22 54 Q60 44 98 54 L98 60 Q60 50 22 60 Z" fill="#c1272d" />
      <circle cx="60" cy="38" r="9" fill="#fff" />
      <path d="M60 32 V44 M54 38 H66" stroke="#e5383b" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="48" cy="68" r="3.5" fill="#1b2547" />
      <circle cx="72" cy="68" r="3.5" fill="#1b2547" />
      <circle cx="40" cy="78" r="5" fill="#f5a38b" opacity="0.8" />
      <circle cx="80" cy="78" r="5" fill="#f5a38b" opacity="0.8" />
      <path d="M50 82 Q60 92 70 82" fill="none" stroke="#8a3b2a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
