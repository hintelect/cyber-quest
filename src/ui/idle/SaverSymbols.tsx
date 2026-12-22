/** Hidden sprite of the saver's game pieces (ported from the approved prototype's sym-* sections). Not display:none: that breaks gradients. */
export default function SaverSymbols() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
    <linearGradient id="ss-robot-shell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stopColor="#e6ecf7"/>
      <stop offset="1" stopColor="#b9c7de"/>
    </linearGradient>
    <linearGradient id="ss-guard-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff0a8"/>
      <stop offset="0.5" stopColor="#ffc83d"/>
      <stop offset="1" stopColor="#f0961c"/>
    </linearGradient>
    <linearGradient id="ss-guard-blue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#2d9bff"/>
      <stop offset="1" stopColor="#1a6df0"/>
    </linearGradient>
    <linearGradient id="ss-reward-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#fff0a8"/>
      <stop offset="0.55" stopColor="#ffc83d"/>
      <stop offset="1" stopColor="#f0961c"/>
    </linearGradient>
    <symbol id="ss-robot" viewBox="0 0 120 120">
      <line x1="60" y1="30" x2="60" y2="17" stroke="#1a2c57" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="60" cy="15" r="5" fill="#ffc83d" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <circle cx="17" cy="68" r="7" fill="#2d9bff" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <circle cx="103" cy="68" r="7" fill="#2d9bff" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <rect x="18" y="28" width="84" height="78" rx="34" fill="url(#ss-robot-shell)" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <rect x="28" y="48" width="64" height="30" rx="14" fill="#14224a"/>
      <rect x="42" y="55" width="9" height="16" rx="4.5" fill="#7fe0ff"/>
      <rect x="69" y="55" width="9" height="16" rx="4.5" fill="#7fe0ff"/>
      <path d="M50 90 Q60 97 70 90" fill="none" stroke="#2d9bff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    </symbol>
    <symbol id="ss-shield" viewBox="0 0 120 120">
      <path d="M60 10 L104 22 C106 66 94 94 60 110 C26 94 14 66 16 22 Z" fill="url(#ss-guard-gold)" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M60 20 L94 29 C95 64 85 85 60 98 C35 85 25 64 26 29 Z" fill="url(#ss-guard-blue)" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M43 57 L55 70 L78 44" fill="none" stroke="#1a2c57" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M43 57 L55 70 L78 44" fill="none" stroke="#e6ecf7" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
    </symbol>
    <symbol id="ss-key" viewBox="0 0 120 120">
      <g stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M42 82 L90 34 L98 26 L106 34 L100 40 L106 46 L98 54 L94 50 L88 56 L50 94 Z" fill="url(#ss-guard-gold)"/>
      <path fillRule="evenodd" d="M30 70 A20 20 0 1 1 30 110 A20 20 0 1 1 30 70 Z M30 83 A7 7 0 1 0 30 97 A7 7 0 1 0 30 83 Z" fill="url(#ss-guard-gold)"/>
      </g>
    </symbol>
    <symbol id="ss-lock" viewBox="0 0 120 120">
      <path d="M36 54 V38 C36 14 84 14 84 38 V54" fill="none" stroke="#1a2c57" strokeWidth="18" strokeLinecap="round"/>
      <path d="M36 54 V38 C36 14 84 14 84 38 V54" fill="none" stroke="#b9c7de" strokeWidth="10" strokeLinecap="round"/>
      <rect x="18" y="52" width="84" height="56" rx="14" fill="url(#ss-guard-gold)" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <circle cx="60" cy="76" r="8" fill="#1a2c57"/>
      <path d="M55 80 L52 94 H68 L65 80 Z" fill="#1a2c57" stroke="#1a2c57" strokeWidth="2" strokeLinejoin="round"/>
    </symbol>
    <symbol id="ss-glitch" viewBox="0 0 120 120">
      <path fill="#1a2c57" stroke="#1a2c57" strokeWidth="8" strokeLinejoin="miter" d="M32 40H88V80H32Z M40 32H80V40H40Z M40 16H48V32H40Z M32 16H40V24H32Z M72 16H80V32H72Z M80 16H88V24H80Z M16 40H32V48H16Z M16 56H32V64H16Z M16 72H32V80H16Z M88 40H104V48H88Z M88 56H104V64H88Z M88 72H104V80H88Z M96 16H104V24H96Z M8 88H16V96H8Z M8 32H16V40H8Z M96 96H104V104H96Z"/>
      <path fill="#a64bff" d="M32 40H88V80H32Z M40 32H80V40H40Z M40 16H48V32H40Z M32 16H40V24H32Z M72 16H80V32H72Z M80 16H88V24H80Z M16 40H32V48H16Z M16 56H32V64H16Z M16 72H32V80H16Z M88 40H104V48H88Z M88 56H104V64H88Z M88 72H104V80H88Z"/>
      <path fill="#5a22c8" d="M32 64H88V80H32Z M16 72H32V80H16Z M88 72H104V80H88Z M40 32H48V40H40Z"/>
      <path fill="#e6ecf7" d="M40 48H56V64H40Z M64 48H80V64H64Z"/>
      <path fill="#1a0b33" d="M48 48H56V56H48Z M72 48H80V56H72Z"/>
      <path fill="#1a2c57" d="M52 68H68V72H52Z M68 64H72V68H68Z"/>
      <path fill="#ff3dcb" d="M96 16H104V24H96Z M8 88H16V96H8Z"/>
      <path fill="#2fe6ff" d="M8 32H16V40H8Z M96 96H104V104H96Z"/>
    </symbol>
    <symbol id="ss-portal" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="37" fill="currentColor" fillOpacity="0.18"/>
      <circle cx="60" cy="60" r="44" fill="none" stroke="#1a2c57" strokeWidth="22"/>
      <circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" strokeWidth="14"/>
      <circle cx="60" cy="60" r="32" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="4"/>
    </symbol>
    <symbol id="ss-rosette" viewBox="0 0 120 120">
      <g transform="translate(6 4) scale(0.9)">
      <g transform="translate(10 0)">
      <path d="M30 70 L16 116 L36 106 L46 118 L54 74 Z" fill="#2d9bff" stroke="#1a2c57" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M70 70 L84 116 L64 106 L54 118 L46 74 Z" fill="#1a6df0" stroke="#1a2c57" strokeWidth="3" strokeLinejoin="round"/>
      <circle cx="50" cy="48" r="40" fill="url(#ss-reward-gold)" stroke="#1a2c57" strokeWidth="4"/>
      <circle cx="50" cy="48" r="30" fill="none" stroke="#1a2c57" strokeWidth="3"/>
      <path d="M50 24 L56.5 40 L74 41 L60.5 52 L65 69 L50 59.5 L35 69 L39.5 52 L26 41 L43.5 40 Z" fill="#1a2c57" stroke="#1a2c57" strokeWidth="2" strokeLinejoin="round"/>
      </g>
      </g>
    </symbol>
    <symbol id="ss-chest" viewBox="0 0 120 120">
      <path d="M14 58 H106 V100 Q106 108 98 108 H22 Q14 108 14 100 Z" fill="#c9772a" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M16 74 H104 M16 90 H104" stroke="#8a4a14" strokeWidth="4" fill="none"/>
      <path d="M16 58 H104 L102 50 H18 Z" fill="#fff0a8" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M14 46 Q14 14 60 14 Q106 14 106 46 L102 50 H18 Z" fill="#c9772a" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M26 40 Q28 24 60 22" stroke="#8a4a14" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <path d="M30 17 Q28 30 29 50 H41 Q40 30 42 15 Z" fill="#ffc83d" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M90 17 Q92 30 91 50 H79 Q80 30 78 15 Z" fill="#ffc83d" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <rect x="29" y="58" width="12" height="50" fill="#ffc83d" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <rect x="79" y="58" width="12" height="50" fill="#ffc83d" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <rect x="48" y="60" width="24" height="26" rx="5" fill="#ffc83d" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <circle cx="60" cy="70" r="3.5" fill="#1a2c57"/>
      <path d="M60 71 V79" stroke="#1a2c57" strokeWidth="4" strokeLinecap="round"/>
    </symbol>
    <symbol id="ss-chat" viewBox="0 0 120 120">
      <path d="M30 14 H90 Q110 14 110 34 V66 Q110 86 90 86 H52 L30 106 V86 Q10 86 10 66 V34 Q10 14 30 14 Z" fill="#e6ecf7" stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round"/>
      <circle cx="36" cy="50" r="7" fill="#2d9bff" stroke="#1a2c57" strokeWidth="3"/>
      <circle cx="60" cy="50" r="7" fill="#2d9bff" stroke="#1a2c57" strokeWidth="3"/>
      <circle cx="84" cy="50" r="7" fill="#2d9bff" stroke="#1a2c57" strokeWidth="3"/>
    </symbol>
    <symbol id="ss-server" viewBox="0 0 120 120">
      <g stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <rect x="28" y="10" width="64" height="100" rx="10" fill="#4a5c8c"/>
      <rect x="34" y="16" width="52" height="28" rx="6" fill="#2c3a66"/>
      <rect x="34" y="46" width="52" height="28" rx="6" fill="#2c3a66"/>
      <rect x="34" y="76" width="52" height="28" rx="6" fill="#2c3a66"/>
      <path d="M42 30h22M42 60h22M42 90h22" fill="none"/>
      <circle cx="74" cy="24" r="4" fill="#3ddc4a"/><circle cx="74" cy="36" r="4" fill="#7fe0ff"/>
      <circle cx="74" cy="54" r="4" fill="#3ddc4a"/><circle cx="74" cy="66" r="4" fill="#7fe0ff"/>
      <circle cx="74" cy="84" r="4" fill="#3ddc4a"/><circle cx="74" cy="96" r="4" fill="#7fe0ff"/>
      </g>
    </symbol>
    <symbol id="ss-browser" viewBox="0 0 120 120">
      <g stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <rect x="8" y="20" width="104" height="80" rx="10" fill="#e6ecf7"/>
      <path d="M8 30a10 10 0 0 1 10-10h84a10 10 0 0 1 10 10v14H8z" fill="#2d9bff"/>
      <circle cx="21" cy="32" r="4" fill="#ffc83d"/>
      <circle cx="33" cy="32" r="4" fill="#e6ecf7"/>
      <circle cx="45" cy="32" r="4" fill="#7fe0ff"/>
      <rect x="55" y="27" width="48" height="10" rx="5" fill="#b9c7de"/>
      <path d="M63 31v-2a3 3 0 0 1 6 0v2" fill="none"/>
      <rect x="61" y="31" width="10" height="5" rx="2" fill="#ffc83d"/>
      <rect x="18" y="54" width="54" height="9" rx="4.5" fill="#b9c7de"/>
      <rect x="18" y="68" width="40" height="9" rx="4.5" fill="#b9c7de"/>
      <rect x="78" y="54" width="24" height="34" rx="6" fill="#7fe0ff"/>
      </g>
    </symbol>
    <symbol id="ss-fakesite" viewBox="0 0 120 120">
      <g stroke="#1a2c57" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <rect x="8" y="20" width="104" height="80" rx="10" fill="#e6ecf7"/>
      <path d="M8 30a10 10 0 0 1 10-10h84a10 10 0 0 1 10 10v14H8z" fill="#ff6b6b"/>
      <circle cx="21" cy="32" r="4" fill="#ffc83d"/>
      <circle cx="33" cy="32" r="4" fill="#e6ecf7"/>
      <circle cx="45" cy="32" r="4" fill="#7fe0ff"/>
      <path d="M56 29l46-3 1 11-47 2z" fill="#b9c7de"/>
      <path d="M67 31v-3a3 3 0 0 1 6 0" fill="none"/>
      <rect x="62" y="31" width="10" height="5" rx="2" fill="#ffc83d" transform="rotate(-4 67 33)"/>
      <rect x="14" y="52" width="30" height="9" rx="4.5" fill="#b9c7de"/>
      <rect x="14" y="66" width="46" height="9" rx="4.5" fill="#b9c7de"/>
      <rect x="14" y="80" width="22" height="9" rx="4.5" fill="#b9c7de"/>
      <path d="M84 56l16 28a3 3 0 0 1-2.600 4.500H70.600A3 3 0 0 1 68 84z" fill="#ffc83d" transform="translate(4 -2)"/>
      <rect x="86" y="64" width="4" height="12" rx="2" fill="#1a2c57" stroke="none"/>
      <circle cx="88" cy="81" r="2.500" fill="#1a2c57" stroke="none"/>
      </g>
    </symbol>
    </svg>
  )
}
