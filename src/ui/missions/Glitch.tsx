/** Glitch, the mischievous pixel-cube blob (05b §10.5). Pure SVG, decorative for the mission's story. */
export default function Glitch({ mood, hit, heal }: { mood: 'mean' | 'defeated'; hit?: boolean; heal?: boolean }) {
  const defeated = mood === 'defeated'
  const body = '#8b3dff'
  const accent = '#ff2fd0'
  const cyan = '#2ff3ff'
  const dark = '#5b1fc9'
  const ink = '#1b0b3a'
  const angry = !!hit && !defeated
  const cls = `mx-glitch ${defeated ? 'mx-glitch-defeated' : ''} ${hit ? 'mx-glitch-hit' : ''} ${heal ? 'mx-glitch-heal' : ''}`
  return (
    <svg className={cls} viewBox="0 0 160 160" role="img" aria-label={defeated ? 'Глич се разпада на пиксели' : angry ? 'Глич е ядосан' : 'Глич'}>
      <ellipse cx="80" cy="146" rx="46" ry="7" fill="rgba(0,0,0,.28)" />
      <rect x="26" y="26" width="14" height="14" fill={body} />
      <rect x="120" y="22" width="12" height="12" fill={accent} />
      <rect x="136" y="64" width="10" height="10" fill={cyan} />
      <rect x="12" y="84" width="10" height="10" fill={accent} />
      <g className="mx-glitch-body">
        <rect x="46" y="34" width="68" height="14" fill={body} />
        <rect x="34" y="48" width="92" height="74" fill={body} />
        <rect x="46" y="122" width="68" height="12" fill={body} />
        <rect x="34" y="48" width="18" height="18" fill={accent} />
        <rect x="108" y="104" width="18" height="18" fill={cyan} />
        <rect x="62" y="20" width="16" height="16" fill={cyan} />
        <rect x="86" y="14" width="16" height="16" fill={accent} />
        <rect x="40" y="108" width="14" height="14" fill={dark} />
        <rect x="100" y="48" width="14" height="14" fill={dark} />
        <rect className="mx-glitch-slice" x="30" y="84" width="100" height="8" fill={cyan} opacity={0.55} />
        <rect className="mx-glitch-slice mx-glitch-s2" x="30" y="60" width="100" height="6" fill={accent} opacity={0.5} />
        <circle cx="62" cy="78" r="19" fill="#fff" />
        <circle cx="100" cy="78" r="19" fill="#fff" />
        {defeated ? (
          <g className="mx-glitch-dizzy" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round">
            <path d="M62 78 m0 -2 a2 2 0 1 1 3 2 a6 6 0 1 1 -8 -4 a10 10 0 1 1 13 9" />
            <path d="M100 78 m0 -2 a2 2 0 1 1 3 2 a6 6 0 1 1 -8 -4 a10 10 0 1 1 13 9" />
          </g>
        ) : (
          <g className="mx-glitch-pupils">
            <circle cx={angry ? 68 : 65} cy="81" r={angry ? 8 : 9} fill={ink} />
            <circle cx={angry ? 100 : 103} cy="81" r={angry ? 8 : 9} fill={ink} />
            <circle cx={angry ? 65 : 62} cy="77" r="3.2" fill="#fff" />
            <circle cx={angry ? 97 : 100} cy="77" r="3.2" fill="#fff" />
          </g>
        )}
        {defeated ? (
          <>
            <line x1="46" y1="56" x2="78" y2="56" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <line x1="84" y1="56" x2="116" y2="56" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <ellipse className="mx-glitch-o" cx="80" cy="112" rx="8" ry="9" fill={ink} />
          </>
        ) : angry ? (
          <>
            <line x1="44" y1="48" x2="78" y2="64" stroke={ink} strokeWidth="6" strokeLinecap="round" />
            <line x1="82" y1="64" x2="116" y2="48" stroke={ink} strokeWidth="6" strokeLinecap="round" />
            <rect x="58" y="102" width="44" height="14" rx="3" fill="#fff" stroke={ink} strokeWidth="3" />
            <line x1="58" y1="109" x2="102" y2="109" stroke={ink} strokeWidth="3" />
            {[67, 76, 85, 94].map((x) => (
              <line key={x} x1={x} y1="102" x2={x} y2="116" stroke={ink} strokeWidth="3" />
            ))}
          </>
        ) : (
          <>
            <line x1="46" y1="54" x2="78" y2="60" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <line x1="84" y1="60" x2="116" y2="54" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <path d="M60 108 Q70 118 80 110 Q90 118 100 108" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {angry && (
          <>
            <rect x="118" y="30" width="5" height="5" fill="#ff3b3b" />
            <rect x="123" y="30" width="5" height="5" fill="#ff3b3b" />
            <rect x="118" y="35" width="5" height="5" fill="#ff3b3b" />
            <rect x="123" y="35" width="5" height="5" fill="#ff3b3b" />
            <rect className="mx-glitch-redflash" x="34" y="48" width="92" height="74" fill="#ff2a2a" />
          </>
        )}
      </g>
    </svg>
  )
}
