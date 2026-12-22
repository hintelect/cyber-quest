import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'

const ICONS = [
  ['public/icons/icon-192.png', 192, 'any'],
  ['public/icons/icon-512.png', 512, 'any'],
  ['public/icons/icon-maskable-512.png', 512, 'opaque'],
  ['public/icons/apple-touch-icon-180.png', 180, 'opaque'],
]

async function alphaAt(file, x, y) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return data[(y * info.width + x) * info.channels + 3]
}

for (const [file, size, kind] of ICONS) {
  test(`${file} is ${size}x${size}`, async () => {
    const m = await sharp(file).metadata()
    assert.equal(m.width, size)
    assert.equal(m.height, size)
  })
  test(`${file} corners are ${kind === 'any' ? 'transparent' : 'opaque'}`, async () => {
    const edge = size - 1
    for (const [x, y] of [[0, 0], [edge, 0], [0, edge], [edge, edge]]) {
      assert.equal(await alphaAt(file, x, y), kind === 'any' ? 0 : 255)
    }
  })
}

test('favicon.svg is an svg', () => {
  assert.match(fs.readFileSync('public/favicon.svg', 'utf8'), /<svg/)
})
