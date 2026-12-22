import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { STRINGS } from '../../src/state/startup.mjs'

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const html = read('index.html')
const overlay = read('src/ui/LoadingOverlay.tsx')
const splashSrc = read('src/ui/splash.ts')
const introCss = read('src/ui/loader/intro.css')
const creditCss = read('src/ui/loader/intro-credit.css')
const splash = html.slice(html.indexOf('<div id="cq-splash"'), html.indexOf('<script type="module"'))
const splashMarkup = splash.slice(0, splash.indexOf('<script>'))

const loaderDir = new URL('../../src/ui/loader/', import.meta.url)
const loaderFiles = readdirSync(loaderDir).filter((f) => /\.(tsx?|css)$/.test(f))
const loaderSrc = loaderFiles.map((f) => [f, readFileSync(new URL(f, loaderDir), 'utf8')])
const loaderCode = loaderSrc.filter(([f]) => /\.tsx?$/.test(f))
const loaderAll = loaderSrc.map(([, s]) => s).join('\n')
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = new URL(`${f}`, dir)
    return statSync(p).isDirectory() ? walk(new URL(`${f}/`, dir)) : [[p, readFileSync(p, 'utf8')]]
  })
const srcFiles = walk(new URL('../../src/', import.meta.url))

test('index.html: #cq-splash after #root and before the module entry', () => {
  const root = html.indexOf('<div id="root">')
  const sp = html.indexOf('<div id="cq-splash" data-state="boot">')
  const mod = html.indexOf('<script type="module"')
  assert.ok(root >= 0 && sp > root && mod > sp)
})

test('index.html: reduced-motion block and display:none for handed/hidden', () => {
  assert.match(html, /prefers-reduced-motion: reduce/)
  assert.match(html, /#cq-splash\[hidden\][^}]*display: none/)
})

test('index.html: pre-JS script contract', () => {
  assert.match(html, /fail\('stalled'\)[\s\S]*?20000/)
  assert.match(html, /addEventListener\(\s*'error'[\s\S]*true,?\s*\)/)
  assert.match(html, /'SCRIPT'/)
  assert.match(html, /'LINK'/)
  assert.match(html, /location\.reload\(\)/)
  assert.doesNotMatch(html, /'IMG'/)
})

test('splash: first frame of the scene (banner, scene, bar at 0, label, hidden status), no image, no link', () => {
  assert.match(splashMarkup, /<h1 class="cq-s-title">Cyber Quest<\/h1>/)
  assert.match(splashMarkup, /class="cq-scene"/)
  assert.match(splashMarkup, /class="cq-bar"/)
  assert.equal(splashMarkup.match(/class="cq-label"[^>]*>([\s\S]*?)<\/p>/)[1].replace(/<[^>]*>/g, ''), 'Зареждане… 0%')
  assert.match(splashMarkup, /<p class="cq-vh" role="status" aria-live="polite">Зареждане<\/p>/)
  assert.doesNotMatch(splashMarkup, /<img|<a[\s>]|href|worca\.dev/i)
  assert.doesNotMatch(html, /robot\.png/)
  for (const k of ['errorTitle', 'errorFailed', 'retry']) assert.ok(splash.includes(STRINGS[k]), k)
  assert.ok(splash.includes(STRINGS.errorStalled))
})

test('splash geometry equals the scene geometry (intro.css)', () => {
  for (const frag of [
    'clamp(10px, min(0.95vw, 1.75vh), 17px)',
    'aspect-ratio: 2 / 1',
    'max-aspect-ratio: 4/5',
    'min(100cqw, 200cqh)',
    'min(100cqw, 100cqh)',
    'width: min(30em, 86vw)',
    'grid-template-rows: auto minmax(0, 1fr) auto',
  ]) {
    assert.ok(html.includes(frag), `index.html: ${frag}`)
    assert.ok(introCss.includes(frag), `intro.css: ${frag}`)
  }
})

test('the old reward screen is gone', () => {
  assert.equal(existsSync(new URL('../../src/ui/loading.css', import.meta.url)), false)
  for (const [p, s] of srcFiles) assert.doesNotMatch(s, /cq-loading|Награда|rewardTitle|rewardPlayed/, String(p))
  assert.doesNotMatch(html, /cq-loading|Награда/)
})

test('LoadingOverlay.tsx: startup module, layout-effect hand-over, live region, one onClick (retry)', () => {
  assert.match(overlay, /from '\.\.\/state\/startup\.mjs'/)
  assert.match(overlay, /useLayoutEffect\(\(\) => handOverSplash\(\)/)
  assert.match(overlay, /role=\{error \? 'alert' : 'status'\} aria-live="polite"/)
  assert.match(overlay, /className="cq-vh"/)
  assert.equal(overlay.match(/onClick/g).length, 1)
  assert.match(overlay, /onClick=\{\(\) => location\.reload\(\)\}/)
  assert.doesNotMatch(overlay, /onPointer|onTouch|onMouse|<a[\s>]/)
})

test('loader: exactly one link, to STRINGS.creditHref, in a new tab with noopener noreferrer', () => {
  const anchors = loaderCode.flatMap(([f, s]) => (s.match(/<a[\s>]/g) ?? []).map(() => f))
  assert.deepEqual(anchors, ['Credit.tsx'])
  const credit = read('src/ui/loader/Credit.tsx')
  assert.match(credit, /<a className="cq-credit-url" href=\{STRINGS\.creditHref\} target="_blank" rel="noopener noreferrer">/)
  assert.match(credit, /\{STRINGS\.creditUrl\}/)
  assert.doesNotMatch(loaderAll, /<a[\s>][^>]*href="/)
})

test('Worca literals live only in startup STRINGS; STRINGS.credit is used once', () => {
  for (const [p, s] of srcFiles) {
    const path = String(p)
    if (/startup\.(mjs|d\.mts)$/.test(path)) continue
    assert.doesNotMatch(s, /worca/i, path)
  }
  assert.equal(loaderCode.map(([, s]) => (s.match(/STRINGS\.credit\b(?!Url|Href)/g) ?? []).length).reduce((a, b) => a + b, 0), 1)
  assert.match(read('src/ui/loader/Credit.tsx'), /STRINGS\.credit\)/)
})

test('credit text is one solid layer; the link pill is 44px, flat white and hidden until the hold', () => {
  const line = creditCss.match(/\.ct-line \.cq-gold \{[^}]*\}/)[0]
  assert.match(line, /color: var\(--gold-2\)/)
  assert.match(line, /text-shadow: none/)
  assert.match(line, /filter: none/)
  assert.doesNotMatch(line, /background|stroke|clip/)
  assert.doesNotMatch(creditCss.slice(creditCss.indexOf('.ct-line')), /\.ct-line[^{]*::(before|after)/)
  const url = creditCss.match(/\.cq-credit-url \{[^}]*\}/)[0]
  assert.match(url, /min-height: 44px/)
  assert.match(url, /color: #fff/)
  assert.match(url, /text-decoration: none/)
  const pill = creditCss.match(/\.ct-pill \{[^}]*\}/)[0]
  assert.match(pill, /visibility: hidden/)
  assert.match(creditCss, /\.cq\[data-phase="hold"\] \.ct-pill \{[^}]*visibility: visible/)
  assert.match(creditCss, /\.cq-credit-url:focus-visible \{ outline: 3px solid var\(--focus\)/)
})

test('intro.css: tokens also cover .cq-overlay, where the error scrim renders', () => {
  const sel = introCss.slice(0, introCss.indexOf('{'))
  assert.match(sel, /\.cq-overlay/)
  assert.match(creditCss, /\.cq-error-scrim/)
})

test('intro.css: reduced motion blocks', () => {
  assert.match(introCss, /@media \(prefers-reduced-motion: reduce\)/)
  assert.match(introCss, /\.cq\[data-reduced="true"\] \*[^{]*\{ animation: none !important/)
})

test('loader: no pointer handlers, one rAF (in the clock), no timers, no images or outside art', () => {
  for (const [f, s] of loaderCode) {
    assert.doesNotMatch(s, /onClick|onPointer|onTouch|onMouse|setInterval|requestAnimationFrame/, f)
  }
  assert.doesNotMatch(overlay, /requestAnimationFrame|setInterval/)
  assert.match(read('src/state/introClock.mjs'), /requestAnimationFrame/)
  assert.doesNotMatch(loaderAll, /<img|url\(http|iframe|\.png|\/design\//)
})

test('intro HUD is scripted: it never reads real load state', () => {
  const hud = read('src/ui/loader/Hud.tsx')
  assert.doesNotMatch(hud, /useLoading|useProgress/)
  assert.match(hud, /STRINGS\.loading/)
  assert.match(hud, /useIntroFrame/)
  assert.match(overlay, /<SwitchCard pct=\{pct\} \/>/)
})

test('portal labels come from PORTAL_NAMES', () => {
  assert.match(read('src/ui/loader/Actors.tsx'), /PORTAL_NAMES\[/)
})

test('App.tsx: Canvas inside LoadErrorBoundary, overlay outside', () => {
  const app = read('src/App.tsx')
  const open = app.indexOf('<LoadErrorBoundary>')
  const close = app.indexOf('</LoadErrorBoundary>')
  assert.ok(open >= 0 && close > open)
  const inner = app.slice(open, close)
  assert.ok(inner.includes('<Canvas') && inner.includes('</Canvas>'))
  assert.ok(!inner.includes('<LoadingOverlay'))
  assert.ok(app.indexOf('<LoadingOverlay') > close)
})

test('LoadErrorBoundary.tsx reports through loadingFailed', () => {
  const b = read('src/ui/LoadErrorBoundary.tsx')
  assert.match(b, /getDerivedStateFromError/)
  assert.match(b, /componentDidCatch[\s\S]*loadingFailed\(\)/)
})

test('main.tsx: onUncaughtError set; showcase/boot stays first import', () => {
  const m = read('src/main.tsx')
  assert.match(m, /onUncaughtError/)
  assert.ok(m.indexOf('./showcase/boot') < m.indexOf("from 'react'"))
})

test('splash DOM contract appears in index.html and splash.ts', () => {
  for (const t of ['cq-splash', 'cq-splash-retry', 'boot', 'handed', 'error']) {
    assert.ok(html.includes(t) && splashSrc.includes(t), t)
  }
})

test('splash: a timeout hands over, a real failure stays; overlay key guard is capture + stopPropagation', () => {
  assert.match(html, /fail\('stalled'\)/)
  assert.match(html, /fail\('failed'\)/)
  assert.match(splashSrc, /reason === 'stalled'/)
  assert.match(overlay, /addEventListener\(t, h, true\)/)
  assert.match(overlay, /'keyup'/)
  assert.match(overlay, /e\.stopPropagation\(\)/)
  assert.doesNotMatch(overlay, /stopImmediatePropagation/)
})

test('overlay forwards visibility to the reducer and rounds the deadline up', () => {
  assert.match(overlay, /type: 'visibility', hidden: document\.hidden/)
  assert.match(overlay, /Math\.ceil\(/)
})

test('credit hold duration lives only in startup', () => {
  assert.match(read('src/state/startup.mjs'), /CREDIT_HOLD_MS = 3000/)
  for (const [p, s] of srcFiles) {
    const path = String(p)
    if (/startup\.(mjs|d\.mts)$/.test(path)) continue
    assert.doesNotMatch(s, /CREDIT_HOLD_MS/, path)
  }
  // the overlay and the loader never re-derive the hold as a literal (other 3000s in src/ are unrelated)
  for (const s of [overlay, loaderAll, read('src/state/introClock.mjs')]) assert.doesNotMatch(s, /\b3_?000\b/)
})
