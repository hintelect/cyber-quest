// Generates the PWA icons (original artwork: a gold shield with a navy "Q"). Run: node scripts/generate-icons.mjs
//   -> public/icons/icon-192.png, icon-512.png (transparent, purpose "any"), icon-maskable-512.png, apple-touch-icon-180.png (opaque), public/favicon.svg
import fs from 'node:fs'
import sharp from 'sharp'

const NAVY = '#14224a'
const BANNER = '#1a2c57'
const GOLD_BORDER = '#e7b94a'

// Shield + Q on a 100x100 canvas. `scale` shrinks the mark around the centre so maskable icons keep it inside the safe zone.
function mark(scale) {
  return `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff0a8"/><stop offset="0.5" stop-color="#ffc83d"/><stop offset="1" stop-color="#f0961c"/>
    </linearGradient></defs>
    <path d="M50 8 L85 21 V48 C85 71 70 86 50 93 C30 86 15 71 15 48 V21 Z" fill="url(#g)" stroke="${GOLD_BORDER}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="50" cy="48" r="20" fill="none" stroke="${BANNER}" stroke-width="9"/>
    <path d="M52 56 L66 74" stroke="${BANNER}" stroke-width="9" stroke-linecap="round"/>
  </g>`
}

// Maskable/apple icons are full-bleed navy with the mark inside the central 80% (radius 0.4 * size).
export function iconSvg({ size, maskable }) {
  const bg = maskable ? `<rect width="100" height="100" fill="${NAVY}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${bg}${mark(maskable ? 0.72 : 1)}</svg>`
}

fs.mkdirSync('public/icons', { recursive: true })

const OUTPUTS = [
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
  ['public/icons/apple-touch-icon-180.png', 180, true],
]
for (const [file, size, maskable] of OUTPUTS) {
  await sharp(Buffer.from(iconSvg({ size, maskable }))).png().toFile(file)
  console.log(file, `${(fs.statSync(file).size / 1024).toFixed(1)} KB`)
}
fs.writeFileSync('public/favicon.svg', iconSvg({ size: 64, maskable: false }) + '\n')
console.log('public/favicon.svg')
