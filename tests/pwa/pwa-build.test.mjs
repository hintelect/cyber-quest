import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  PWA_PUBLIC_FILES,
  buildPrecacheList,
  listRuntimePrefixes,
  hashDirectory,
  renderServiceWorker,
  assertNoPrefixCollision,
} from '../../scripts/pwa-build.mjs'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cq-pwa-'))
const BUNDLE = ['index.html', 'sw.js', 'assets/index-abc.js', 'assets/index-abc.js.map', 'assets/Scene-1.js', 'assets/main-2.css', 'assets/nunito-3.woff2']

test('buildPrecacheList excludes maps and sw.js, includes chunks/css/fonts/index/public files', () => {
  const list = buildPrecacheList(BUNDLE, [...PWA_PUBLIC_FILES])
  assert.ok(!list.some((f) => f.endsWith('.map')))
  assert.ok(!list.includes('sw.js'))
  for (const f of ['assets/Scene-1.js', 'assets/main-2.css', 'assets/nunito-3.woff2', 'index.html', ...PWA_PUBLIC_FILES]) {
    assert.ok(list.includes(f), f)
  }
})

test('buildPrecacheList is sorted, unique, relative and free of docs/', () => {
  const list = buildPrecacheList([...BUNDLE, 'docs/promo/video.mp4', 'index.html'], [...PWA_PUBLIC_FILES, 'favicon.svg'])
  assert.deepEqual(list, [...new Set(list)].sort())
  assert.ok(!list.some((f) => f.startsWith('docs/') || f.startsWith('/') || /^[a-z]+:/i.test(f)))
})

test('buildPrecacheList throws without index.html', () => {
  assert.throws(() => buildPrecacheList(['assets/a.js'], []), /index\.html/)
})

test('listRuntimePrefixes lists directories only, sorted', () => {
  const d = tmp()
  fs.mkdirSync(path.join(d, 'b'))
  fs.mkdirSync(path.join(d, 'a'))
  fs.writeFileSync(path.join(d, 'file.txt'), 'x')
  assert.deepEqual(listRuntimePrefixes(d), ['assets/a/', 'assets/b/'])
})

test('hashDirectory is stable and changes on content and rename', () => {
  const d = tmp()
  fs.mkdirSync(path.join(d, 'sub'))
  fs.writeFileSync(path.join(d, 'sub', 'a.bin'), 'one')
  const h = hashDirectory(d)
  assert.match(h, /^[0-9a-f]{12}$/)
  assert.equal(hashDirectory(d), h)
  fs.writeFileSync(path.join(d, 'sub', 'a.bin'), 'onf')
  const h2 = hashDirectory(d)
  assert.notEqual(h2, h)
  fs.renameSync(path.join(d, 'sub', 'a.bin'), path.join(d, 'sub', 'b.bin'))
  assert.notEqual(hashDirectory(d), h2)
})

test('renderServiceWorker substitutes exactly one placeholder', () => {
  const cfg = { version: 'v', shellCache: 's', assetsCache: 'a', precache: ['index.html'], runtimePrefixes: [] }
  const out = renderServiceWorker('const CONFIG = __SW_CONFIG__', cfg)
  assert.equal(out, `const CONFIG = ${JSON.stringify(cfg)}`)
  assert.ok(!out.includes('__SW_CONFIG__'))
  assert.throws(() => renderServiceWorker('nothing', cfg), /found 0/)
  assert.throws(() => renderServiceWorker('__SW_CONFIG__ __SW_CONFIG__', cfg), /found 2/)
})

test('assertNoPrefixCollision throws on build output inside a media folder', () => {
  assert.doesNotThrow(() => assertNoPrefixCollision(['assets/index-1.js'], ['assets/models/']))
  assert.throws(
    () => assertNoPrefixCollision(['assets/models/x.js'], ['assets/models/']),
    /\[cq-sw\] build output collides with public media folder: assets\/models\/x\.js/,
  )
})
