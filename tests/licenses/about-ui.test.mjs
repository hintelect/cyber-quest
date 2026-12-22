import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = (p) => readFileSync(p, 'utf8')

test('About is wired into Settings and the HUD', () => {
  assert.match(src('src/state/ui.ts'), /ModalId = [^\n]*'about'/)
  const hud = src('src/ui/Hud.tsx')
  assert.ok(hud.includes("modal === 'about'") && hud.includes('<AboutModal'))
  const modals = src('src/ui/Modals.tsx')
  assert.ok(modals.includes("openModal('about')"))
  assert.ok(!modals.includes('third-party-licenses.txt'))
  const about = src('src/ui/About.tsx')
  assert.ok(about.includes('third-party-licenses.txt') && about.includes("openModal('settings')"))
  assert.ok(about.indexOf('autoFocus') !== -1 && about.indexOf('autoFocus') < about.indexOf('audit.assets'))
})

test('About shows fixed strings and only generated data', () => {
  const about = src('src/ui/About.tsx')
  assert.ok(about.includes('The Hintelect Authors'))
  assert.ok(about.includes('href="mailto:contact@hintelect.com"'))
  assert.ok(about.includes("from 'virtual:license-audit'"))
  assert.ok(about.includes('audit.assets.map') && about.includes('audit.npm.map'))
  for (const n of ['Poly Haven', 'zzfx', 'Fluent', 'Nunito', 'react-dom']) assert.ok(!about.includes(n), n)
})
