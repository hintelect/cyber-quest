// Node-only license/credits check. Usage: npm run licenses:check
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseLicenseAudit } from './license-audit.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const DOC = 'THIRD_PARTY_LICENSES.md'
const SHIPPED = join('dist', 'third-party-licenses.txt')

const REQUIRED = [
  'Items whose license cannot be confirmed',
  'Copyright (c) Microsoft Corporation',
  'Copyright (c) 2019 Frank Force',
  'SIL OPEN FONT LICENSE Version 1.1',
  'Copyright 2014 The Nunito Project Authors',
  'Asset | Source (URL) | License | Public use allowed | Commercial use allowed | Attribution required',
]

let failed = false
const fail = (check, detail) => {
  failed = true
  console.log(`FAIL ${check}: ${detail}`)
}
const ok = (check, detail) => console.log(`OK ${check}: ${detail}`)
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null)

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })

const doc = read(DOC)

// 1. every public/assets file is credited: a doc row names its stem (whole word) and its asset folder
if (doc === null) {
  fail('assets', `${DOC} is missing`)
} else {
  const missing = []
  const assets = walk(join(root, 'public', 'assets'))
  for (const file of assets) {
    const parts = relative(join(root, 'public', 'assets'), file).split(sep)
    const folder = parts[0] === 'textures' ? parts[1] : null
    const rel = parts.join('/')
    const stem = basename(file, extname(file)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const word = new RegExp(`(?<![A-Za-z0-9_])${stem}(?![A-Za-z0-9_])`)
    const dirs = [`public/assets/${parts[0]}/`, folder && `public/assets/textures/${folder}`].filter(Boolean)
    // credited = one doc row names both the file stem (whole word) and the file's asset folder
    const credited = doc.split('\n').some((line) => dirs.some((d) => line.includes(d)) && (word.test(line) || (folder && line.includes(folder))))
    if (!credited) missing.push(rel)
  }
  if (missing.length) fail('assets', `no credit for: ${missing.join(', ')}`)
  else ok('assets', `${assets.length} files credited`)
}

// 2. required strings in the doc
if (doc === null) fail('doc', `${DOC} is missing`)
else {
  const lacking = REQUIRED.filter((s) => !doc.includes(s))
  if (lacking.length) fail('doc', `${DOC} lacks: ${lacking.map((s) => JSON.stringify(s)).join(', ')}`)
  else ok('doc', `${DOC} has all required strings`)
}

// 3. removed media must stay removed
const present = []
if (existsSync(join(root, 'reference'))) present.push('reference/')
const promoDir = join(root, 'docs', 'promo')
if (existsSync(promoDir)) {
  for (const f of readdirSync(promoDir)) if (/\.(mp4|pdf|srt)$/i.test(f)) present.push(`docs/promo/${f}`)
}
if (present.length) fail('removed-media', `still present: ${present.join(', ')}`)
else ok('removed-media', 'reference/ and docs/promo media are absent')

// 4. shipped notices in dist
if (!existsSync(join(root, 'dist'))) {
  console.log('SKIP dist: run npm run build first')
} else {
  const shipped = read(SHIPPED)
  if (shipped === null) fail('dist', `${SHIPPED} is missing`)
  else {
    const need = [...REQUIRED, '=== Bundled npm packages', '--- three@', '--- react@', '--- zzfx@', '--- @fontsource/nunito@']
    const lacking = need.filter((s) => !shipped.includes(s))
    if (lacking.length) fail('dist', `${SHIPPED} lacks: ${lacking.map((s) => JSON.stringify(s)).join(', ')}`)
    else ok('dist', `${SHIPPED} has doc and npm appendix`)
  }
}

// 5. the project license is the owner's choice: warn only
if (existsSync(join(root, 'LICENSE')) || existsSync(join(root, 'LICENSE.md'))) {
  console.log('WARN license: a project LICENSE file exists (owner choice, not checked)')
} else {
  ok('license', 'no project LICENSE chosen (owner action required)')
}

// 6. the About tables parse (same parser as the build's virtual:license-audit module)
if (doc !== null) {
  try {
    const { assets, npm } = parseLicenseAudit(doc)
    ok('audit-tables', `${assets.length} assets, ${npm.length} npm packages parsed`)
  } catch (err) {
    fail('audit-tables', err.message)
  }
}

process.exit(failed ? 1 : 0)
