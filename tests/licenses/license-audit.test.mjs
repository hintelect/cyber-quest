import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LicenseAuditError, VIRTUAL_ID, licenseAuditModule, parseLicenseAudit } from '../../scripts/license-audit.mjs'

const AH = '| Asset | Source (URL) | License | Public use allowed | Commercial use allowed | Attribution required |'
const NH = '| Package | Version | License | Copyright | Runtime/dev | In built bundle |'
const SEP6 = '|---|---|---|---|---|---|'
const assetRow = (n = 'A', lic = 'MIT') => `| ${n} | https://x | ${lic} | Yes | Yes | Yes — MIT notice |`
const npmRow = (n = 'react') => `| ${n} | 1.0.0 | MIT | Meta | Runtime | Yes |`

const doc = ({ assets = [assetRow()], npm = [npmRow()], extra = '' } = {}) =>
  [
    '# T',
    '',
    '## License table',
    '',
    AH,
    SEP6,
    ...assets,
    '',
    '## npm dependencies',
    'prose here',
    NH,
    SEP6,
    ...npm,
    '',
    '### Copyleft',
    '| Package | Version |',
    '|---|---|',
    '| @img/sharp-libvips | 1 |',
    extra,
  ].join('\n')

test('parses the asset and npm tables from a minimal doc', () => {
  const r = parseLicenseAudit(doc({ assets: [assetRow('A'), assetRow('B')], npm: [npmRow('react'), npmRow('three')] }))
  assert.equal(r.assets.length, 2)
  assert.equal(r.npm.length, 2)
  assert.ok(!JSON.stringify(r).includes('sharp-libvips'))
})

test('handles escaped pipes, backticks and CRLF', () => {
  const r = parseLicenseAudit(doc({ assets: ['| `a` | u | a \\| b | Yes | Yes | Yes |'] }).replace(/\n/g, '\r\n'))
  assert.equal(r.assets[0].license, 'a | b')
  assert.equal(r.assets[0].asset, '`a`')
})

test('throws LicenseAuditError on malformed tables', () => {
  const cases = {
    'missing section': doc().replace('## License table', '## Other'),
    'header renamed': doc().replace('Asset |', 'Thing |'),
    'missing separator': doc().replace(SEP6 + '\n' + assetRow(), assetRow()),
    'row with 5 cells': doc({ assets: ['| A | u | MIT | Yes | Yes |'] }),
    'empty license': doc({ assets: [assetRow('A', '')] }),
    'zero rows': doc({ assets: [] }),
  }
  for (const [name, md] of Object.entries(cases)) {
    assert.throws(() => parseLicenseAudit(md), (e) => e instanceof LicenseAuditError && e.message.startsWith('license-audit:'), name)
  }
})

const real = () => readFileSync('THIRD_PARTY_LICENSES.md', 'utf8')

test('real audit: required attributions are verbatim', () => {
  const r = parseLicenseAudit(real())
  assert.ok(r.assets.length > 0 && r.npm.length > 0)
  const attr = (re) => r.assets.find((a) => re.test(a.asset))?.attribution
  assert.equal(attr(/Fluent Emoji/i), 'Yes — MIT notice with copyright')
  assert.equal(attr(/Nunito/i), 'Yes — OFL text and copyright must accompany the font')
  assert.equal(attr(/zzfx/i), 'Yes — MIT notice')
})

test('only the two tables reach the data', () => {
  const r = parseLicenseAudit(real())
  assert.deepEqual(Object.keys(r), ['assets', 'npm'])
  const s = JSON.stringify(r)
  for (const t of ['cannot be confirmed', 'Owner action', '@img/sharp-libvips']) assert.ok(!s.includes(t), t)
})

test('row shapes match the declared types', () => {
  const r = parseLicenseAudit(real())
  assert.deepEqual(Object.keys(r.assets[0]), ['asset', 'source', 'license', 'publicUse', 'commercialUse', 'attribution'])
  assert.deepEqual(Object.keys(r.npm[0]), ['name', 'version', 'license', 'copyright', 'scope', 'inBundle'])
})

const ctx = { error: (m) => { throw new Error(m) }, addWatchFile() {} }
const RID = '\0' + VIRTUAL_ID

test('virtual module equals the parsed audit (displayed list = audit)', async () => {
  const p = licenseAuditModule()
  p.configResolved({ root: process.cwd() })
  assert.equal(p.resolveId(VIRTUAL_ID), RID)
  assert.equal(p.resolveId('other'), undefined)
  assert.equal(p.load.call(ctx, 'other'), undefined)
  const code = p.load.call(ctx, RID)
  const mod = await import('data:text/javascript,' + encodeURIComponent(code))
  assert.deepEqual(mod.default, parseLicenseAudit(real()))
})

test('plugin fails loudly on a malformed doc or a missing file', () => {
  const tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'la-'))
  const p = licenseAuditModule()
  p.configResolved({ root: tmp })
  assert.throws(() => p.load.call(ctx, RID), /license-audit:/)
  writeFileSync(join(tmp, 'THIRD_PARTY_LICENSES.md'), '# nothing\n')
  assert.throws(() => p.load.call(ctx, RID), /license-audit:/)
})

test('licenses:check uses the shared parser', () => {
  const r = spawnSync(process.execPath, ['scripts/check-licenses.mjs'], { encoding: 'utf8' })
  assert.ok(r.stdout.includes('OK audit-tables'), r.stdout)
  assert.ok(readFileSync('scripts/check-licenses.mjs', 'utf8').includes("from './license-audit.mjs'"))
})
