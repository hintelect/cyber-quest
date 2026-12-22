import { useId } from 'react'
import { tone } from '../game/tint'
import { useProfile } from '../state/profile'

/** Round framed HUD portrait of the current hero (03 §3.8). */
export default function Avatar() {
  const gradId = useId()
  const hoodie = useProfile((s) => s.colors.hoodie)
  const hair = useProfile((s) => s.colors.hair)
  const skin = useProfile((s) => s.colors.skin)
  const girl = useProfile((s) => s.gender === 'girl')
  const t = (k: number) => tone(hair, k)

  const hoodieShapes = (string: string) => (
    <>
      <path d="M6 104 C8 84 24 78 50 78 C76 78 92 84 94 104 Z" fill={hoodie} />
      <path d="M32 80 C38 92 62 92 68 80 C62 76 38 76 32 80 Z" fill={tone(hoodie, 0.82)} />
      <path d="M44 86 l-3 16 M56 86 l3 16" stroke={string} strokeWidth="1.6" strokeLinecap="round" />
    </>
  )

  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-full"
      style={{
        width: '5.6em',
        height: '5.6em',
        border: '0.26em solid #3ea6ff',
        boxShadow: '0 0 1em rgba(62,166,255,0.75), inset 0 0 0.6em rgba(0,40,120,0.4), 0 0.3em 0.7em rgba(0,0,0,0.35)',
        background: 'linear-gradient(180deg,#8fd3ff,#4fa4f2)',
      }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="35%" r="75%">
            <stop offset="0" stopColor="#bfeaff" />
            <stop offset="1" stopColor="#4a9be8" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${gradId})`} />
        {girl ? (
          <>
            <path d="M21 46 C17 22 32 9 50 9 C68 9 83 22 79 46 L83 80 C68 86 32 86 17 80 Z" fill={t(0.86)} />
            <g fill={t(1)}>
              <path d="M20 40 C6 44 4 66 8 84 C10 92 20 92 22 84 C26 70 26 54 24 42 Z" />
              <path d="M80 40 C94 44 96 66 92 84 C90 92 80 92 78 84 C74 70 74 54 76 42 Z" />
            </g>
            <g fill={t(1.14)} opacity="0.85">
              <path d="M12 56 C10 66 11 76 13 84 C15 76 16 66 15 56 Z" />
              <path d="M88 56 C90 66 89 76 87 84 C85 76 84 66 85 56 Z" />
            </g>
            {hoodieShapes('#efe6ff')}
          </>
        ) : (
          hoodieShapes('#dbe8ff')
        )}
        <rect x="42" y="68" width="16" height="14" rx="6" fill={tone(skin, 0.93)} />
        <ellipse cx="22.5" cy="52" rx="4.6" ry="6.4" fill={skin} />
        <ellipse cx="77.5" cy="52" rx="4.6" ry="6.4" fill={skin} />
        <ellipse cx="50" cy="50" rx="27" ry="28.5" fill={tone(skin, 1.07)} />
        {girl ? (
          <>
            <path d="M22 48 C18 22 33 10 50 10 C67 10 82 22 78 48 C76 34 66 24 50 23 C34 24 24 34 22 48 Z" fill={t(1)} />
            <path d="M24 46 C22 28 34 20 52 22 C66 24 76 34 76 48 C70 36 62 32 52 32 C44 38 34 44 24 46 Z" fill={t(1)} />
            <path d="M30 44 C34 32 46 26 62 30 C54 34 44 38 36 46 Z" fill={t(1.14)} />
            <path d="M48 34 C58 30 70 32 76 46 C68 40 58 38 48 40 Z" fill={t(0.86)} opacity="0.7" />
            <path d="M23 44 C22 36 26 30 32 28 C30 34 29 40 30 48 Z" fill={t(1)} />
            <g transform="translate(66 20)">
              <ellipse cx="-4.5" cy="0" rx="4.8" ry="3.2" fill="#8f5bff" transform="rotate(-18 -4.5 0)" />
              <ellipse cx="4.5" cy="0" rx="4.8" ry="3.2" fill="#8f5bff" transform="rotate(18 4.5 0)" />
              <circle r="2.2" fill="#c3a6ff" />
            </g>
            {[14, 86].map((x) => (
              <g key={x} transform={`translate(${x} 42)`}>
                <ellipse cx="-3.6" cy="0" rx="4" ry="2.8" fill="#8f5bff" transform="rotate(-25 -3.6 0)" />
                <ellipse cx="3.6" cy="0" rx="4" ry="2.8" fill="#8f5bff" transform="rotate(25 3.6 0)" />
                <circle r="2" fill="#c3a6ff" />
              </g>
            ))}
          </>
        ) : (
          <>
            <g fill={t(0.84)}>
              <circle cx="24" cy="44" r="9" />
              <circle cx="76" cy="44" r="9" />
              <circle cx="22" cy="32" r="9" />
              <circle cx="78" cy="32" r="9" />
            </g>
            <g fill={t(1)}>
              <circle cx="28" cy="22" r="11" />
              <circle cx="72" cy="22" r="11" />
              <circle cx="40" cy="14" r="12" />
              <circle cx="60" cy="14" r="12" />
              <circle cx="50" cy="11" r="11" />
              <circle cx="20" cy="40" r="7" />
              <circle cx="80" cy="40" r="7" />
            </g>
            <g fill={t(1.17)}>
              <circle cx="34" cy="26" r="9" />
              <circle cx="66" cy="26" r="9" />
              <circle cx="46" cy="22" r="9" />
              <circle cx="58" cy="23" r="9" />
              <circle cx="26" cy="36" r="6.5" />
              <circle cx="74" cy="36" r="6.5" />
            </g>
            <g fill={t(1.26)}>
              <circle cx="36" cy="33" r="7" />
              <circle cx="47" cy="31" r="7.5" />
              <circle cx="59" cy="32" r="7" />
              <circle cx="69" cy="35" r="6" />
            </g>
            <g fill={t(1.69)} opacity="0.8">
              <circle cx="44" cy="27" r="2.6" />
              <circle cx="62" cy="21" r="2.4" />
              <circle cx="31" cy="19" r="2.2" />
            </g>
          </>
        )}
        <ellipse cx="38" cy="53" rx="6" ry="7" fill="#fff" />
        <ellipse cx="62" cy="53" rx="6" ry="7" fill="#fff" />
        <ellipse cx="38.6" cy="54" rx="4.4" ry="5.4" fill="#7a4a22" />
        <ellipse cx="61.4" cy="54" rx="4.4" ry="5.4" fill="#7a4a22" />
        <ellipse cx="38.6" cy="54.4" rx="2.4" ry="3.2" fill="#0a0a10" />
        <ellipse cx="61.4" cy="54.4" rx="2.4" ry="3.2" fill="#0a0a10" />
        <circle cx="40.4" cy="51.4" r="1.9" fill="#fff" />
        <circle cx="63.2" cy="51.4" r="1.9" fill="#fff" />
        <circle cx="37" cy="57" r="0.9" fill="#fff" opacity="0.85" />
        <circle cx="59.8" cy="57" r="0.9" fill="#fff" opacity="0.85" />
        <path d="M31 41.5 Q38 37 45 40.5" stroke={t(0.8)} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M55 40.5 Q62 37 69 41.5" stroke={t(0.8)} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <ellipse cx="50" cy="60" rx="2.4" ry="2" fill={tone(skin, 0.93)} />
        <ellipse cx="29" cy="63" rx="5" ry="3.2" fill="#ff6f91" opacity="0.42" />
        <ellipse cx="71" cy="63" rx="5" ry="3.2" fill="#ff6f91" opacity="0.42" />
        <path d="M39 66 Q50 69 61 66 C60 78 40 78 39 66 Z" fill="#6e1824" stroke="#d9737a" strokeWidth="1.6" strokeLinejoin="round" />
        <ellipse cx="50" cy="73.4" rx="5.6" ry="2.6" fill="#ff8fa3" />
        <path d="M42 67 Q50 69.6 58 67 L57 69.6 Q50 71.8 43 69.6 Z" fill="#fff" />
      </svg>
    </div>
  )
}
