import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'

const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'))
const html = fs.readFileSync('index.html', 'utf8')

test('manifest has the required fields', () => {
  assert.equal(manifest.name, 'Cyber Quest')
  assert.equal(manifest.short_name, 'Cyber Quest')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.lang, 'bg')
  assert.equal(manifest.dir, 'ltr')
  assert.equal(manifest.theme_color, '#1a2c57')
  assert.equal(manifest.background_color, '#14224a')
  assert.ok(manifest.description.length > 0)
})

test('manifest has no orientation lock', () => {
  assert.equal('orientation' in manifest, false)
})

test('start_url, scope and id are relative', () => {
  for (const k of ['start_url', 'scope', 'id']) {
    assert.equal(manifest[k], './')
    assert.doesNotMatch(manifest[k], /^(\/|[a-z]+:)/i)
  }
})

test('icons exist with their declared real size, and exactly one is maskable', async () => {
  for (const icon of manifest.icons) {
    const m = await sharp(`public/${icon.src}`).metadata()
    assert.equal(`${m.width}x${m.height}`, icon.sizes, icon.src)
  }
  assert.equal(manifest.icons.filter((i) => i.purpose === 'maskable').length, 1)
  assert.deepEqual(manifest.icons.map((i) => i.sizes).sort(), ['192x192', '512x512', '512x512'])
})

test('index.html links the manifest and carries matching theme-color', () => {
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest"/)
  assert.ok(html.includes(`<meta name="theme-color" content="${manifest.theme_color}"`))
})

test('index.html has a 180x180 apple-touch-icon and the capable/title tags', async () => {
  const href = html.match(/<link rel="apple-touch-icon" href="\/([^"]+)"/)?.[1]
  assert.ok(href)
  const m = await sharp(`public/${href}`).metadata()
  assert.equal(`${m.width}x${m.height}`, '180x180')
  assert.match(html, /<meta name="mobile-web-app-capable" content="yes"/)
  assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes"/)
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="Cyber Quest"/)
})
