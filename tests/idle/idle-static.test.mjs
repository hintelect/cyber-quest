import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const read = (p) => readFileSync(p, 'utf8')
const dir = 'src/ui/idle'
const files = readdirSync(dir).map((f) => join(dir, f))
const tsx = files.filter((f) => /\.(tsx|ts)$/.test(f))
const css = read(join(dir, 'screensaver.css'))
const idleSources = [...tsx, 'src/state/idle.mjs', 'src/state/idleDrift.mjs', 'src/state/screenSaver.ts']
const all = idleSources.map((f) => [f, read(f)])
const tsxAll = tsx.map(read).join('\n')

test('App wires frameloop, ClockKeeper and the saver', () => {
  const app = read('src/App.tsx')
  assert.match(app, /import \{[^}]*useScreenSaver[^}]*\} from '\.\/state\/screenSaver'/)
  assert.match(app, /frameloop=\{covering \? 'never' : 'always'\}/)
  assert.match(app, /<ClockKeeper \/>/)
  assert.match(app, /<ScreenSaver \/>/)
  assert.match(read('src/game/SceneKit.tsx'), /useFrame\([\s\S]*?, -1000\)/)
})

test('blocked predicate, loader publication and minimap guard', () => {
  const ss = read('src/state/screenSaver.ts')
  for (const k of ['isInputBlocked', 'defeatPlaying', 'overlay', 'failed', 'SHOWCASE']) assert.ok(ss.includes(k), k)
  assert.match(read('src/ui/LoadingOverlay.tsx'), /overlay: phase !== 'hidden'/)
  assert.match(read('src/state/loading.ts'), /overlay: true/)
  assert.match(read('src/ui/minimap/Minimap.tsx'), /useScreenSaver\.getState\(\)\.phase === 'on'\) return/)
})

test('input handling: window capture, stopPropagation, never stopImmediatePropagation', () => {
  for (const [f, src] of all) assert.ok(!src.includes('stopImmediatePropagation'), f)
  const c = read(join(dir, 'useIdleController.ts'))
  assert.match(c, /capture: true/)
  assert.match(c, /e\.stopPropagation\(\)/)
  assert.match(c, /passive: false/)
})

test('IDLE_MS is the one 60 s constant and nothing else hard-codes it', () => {
  for (const [f, src] of all) {
    const hits = src.match(/\b60_?000\b/g) ?? []
    assert.equal(hits.length, f === 'src/state/idle.mjs' ? 1 : 0, f) // only the IDLE_MS declaration
  }
  assert.match(read('src/state/idle.mjs'), /export const IDLE_MS = 60_000/)
})

test('credit line: exactly one STRINGS.credit, no link', () => {
  assert.equal((tsxAll.match(/STRINGS\.credit/g) ?? []).length, 1)
  assert.match(tsxAll, /from '\.\.\/\.\.\/state\/startup\.mjs'/)
  for (const bad of ['creditUrl', 'creditHref', '<a ', 'href=']) assert.ok(!tsxAll.replace(/<use href=/g, '').includes(bad), bad)
  assert.match(css, /--ss-fs-made: calc\(var\(--ss-fs-title\) \* 0\.4\)/)
  const made = css.match(/\.ss-made \{[^}]*\}/)[0]
  assert.match(made, /color: #fff/)
  assert.ok(!/shadow|opacity|background/.test(made))
})

test('CSS: tokens scoped to .ss, legibility bans, z-order, fades', () => {
  assert.ok(!/:root/.test(css))
  assert.ok(!/text-shadow:\s*(?!none)/.test(css))
  for (const bad of ['filter', 'text-stroke', 'backdrop-filter', '::before', '::after']) assert.ok(!css.includes(bad), bad)
  assert.match(css, /background-clip: text/)
  assert.match(css, /\.ss \{[\s\S]*?z-index: 80;[\s\S]*?container-type: size/)
  assert.match(css, /\.ss-credit \{[\s\S]*?z-index: 2;/)
  assert.match(css, /ss-in 1000ms linear/)
  assert.match(css, /ss-out 240ms linear/)
  const kf = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?\})\s*\}/g)].map((m) => m[1])
  for (const k of kf) assert.ok(!/transform|left|top/.test(k))
})

test('rendering: per-frame writes are transform/opacity only, no React state per frame', () => {
  const writes = [...tsxAll.matchAll(/\.style\.(\w+)\s*=/g)].map((m) => m[1])
  for (const w of writes) assert.ok(['transform', 'opacity'].includes(w), w)
  assert.ok(writes.length > 0)
  assert.ok(!/requestAnimationFrame/.test(tsxAll))
})

test('reduced motion uses the live media query and no frame clock', () => {
  const s = read(join(dir, 'ScreenSaver.tsx'))
  assert.match(s, /useMedia\('\(prefers-reduced-motion: reduce\)'\)/)
  const reducedBranch = s.slice(s.indexOf('if (reduced) {'), s.indexOf('const clock'))
  assert.ok(reducedBranch.includes('setInterval') && !reducedBranch.includes('createFrameClock'))
})

test('accessibility: polite live region, both strings, no focus trap', () => {
  const s = read(join(dir, 'ScreenSaver.tsx'))
  assert.match(s, /role="status" aria-live="polite"/)
  assert.match(s, /IDLE_STRINGS\.on/)
  assert.match(s, /IDLE_STRINGS\.off/)
  for (const bad of ['role="dialog"', 'autoFocus', '.focus(', 'tabIndex']) assert.ok(!tsxAll.includes(bad), bad)
  const idle = read('src/state/idle.mjs')
  assert.ok(idle.includes('Скрийнсейвърът е включен') && idle.includes('Скрийнсейвърът е изключен'))
})

test('art: 12 ss- symbols, card reads live progress, stage data, no emoji', () => {
  const sym = read(join(dir, 'SaverSymbols.tsx'))
  assert.equal((sym.match(/<symbol id="ss-/g) ?? []).length, 12)
  const card = read(join(dir, 'ProgressCard.tsx'))
  for (const k of ['s.stagesCompleted', 's.xp', 's.level', 'STAGES', 'STAGE_SHORT_NAMES', '<path d={STAR}']) assert.ok(card.includes(k), k)
  assert.ok(!/\p{Extended_Pictographic}/u.test(card))
  assert.match(read('src/data/stages.ts'), /'Лични данни'/)
  assert.match(read('src/ui/missions/certificatePng.ts'), /export const SHORT_NAMES = STAGE_SHORT_NAMES/)
})

test('no network, assets, audio or prototype paths in the saver', () => {
  for (const [f, src] of all.filter(([f]) => f !== 'src/state/screenSaver.ts')) {
    for (const bad of ['fetch(', '<img', 'url(http', 'iframe', '/design/', 'setMusicDuck', "from '../../audio", 'AudioContext']) assert.ok(!src.includes(bad), `${f}: ${bad}`)
  }
  assert.ok(!/url\(http|<img/.test(css))
})
