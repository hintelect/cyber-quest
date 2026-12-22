// Parses the two tables of THIRD_PARTY_LICENSES.md that the in-game About view shows.
// Shared by scripts/check-licenses.mjs and the `virtual:license-audit` Vite module.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const ASSET_HEADER = ['Asset', 'Source (URL)', 'License', 'Public use allowed', 'Commercial use allowed', 'Attribution required']
export const NPM_HEADER = ['Package', 'Version', 'License', 'Copyright', 'Runtime/dev', 'In built bundle']
export const VIRTUAL_ID = 'virtual:license-audit'

export class LicenseAuditError extends Error {
  constructor(message) {
    super(message)
    this.name = 'LicenseAuditError'
  }
}

const SEPARATOR = /^\|(\s*:?-{3,}:?\s*\|)+\s*$/

const splitRow = (line) => {
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return inner.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim())
}

function parseTable(lines, heading, label, header, columns) {
  const start = lines.findIndex((l) => l.trimEnd() === heading)
  if (start === -1) throw new LicenseAuditError(`license-audit: section "${heading}" not found`)
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    if (/^###? /.test(lines[i])) {
      end = i
      break
    }
  }
  let h = -1
  for (let i = start + 1; i < end; i++) {
    if (lines[i].startsWith('|')) {
      h = i
      break
    }
  }
  if (h === -1) throw new LicenseAuditError(`license-audit: ${label}: no table found`)
  const cells = splitRow(lines[h])
  if (cells.length !== header.length || cells.some((c, i) => c !== header[i])) {
    const i = header.findIndex((e, k) => cells[k] !== e)
    throw new LicenseAuditError(`license-audit: ${label}: header mismatch at line ${h + 1}: expected "${header[i] ?? ''}", got "${cells[i] ?? ''}"`)
  }
  if (h + 1 >= end || !SEPARATOR.test(lines[h + 1].trim())) {
    throw new LicenseAuditError(`license-audit: ${label}: separator row missing at line ${h + 2}`)
  }
  const rows = []
  for (let i = h + 2; i < end && lines[i].startsWith('|'); i++) {
    const c = splitRow(lines[i])
    if (c.length !== header.length) {
      throw new LicenseAuditError(`license-audit: ${label}: line ${i + 1} has ${c.length} cells, expected ${header.length}`)
    }
    for (const k of [0, 2]) {
      if (c[k] === '') throw new LicenseAuditError(`license-audit: ${label}: line ${i + 1} has an empty ${header[k]} cell`)
    }
    rows.push(Object.fromEntries(columns.map((key, k) => [key, c[k]])))
  }
  if (rows.length === 0) throw new LicenseAuditError(`license-audit: ${label}: table has no rows`)
  return rows
}

export function parseLicenseAudit(markdown) {
  const lines = markdown.split(/\r?\n/)
  return {
    assets: parseTable(lines, '## License table', 'License table', ASSET_HEADER, ['asset', 'source', 'license', 'publicUse', 'commercialUse', 'attribution']),
    npm: parseTable(lines, '## npm dependencies', 'npm dependencies', NPM_HEADER, ['name', 'version', 'license', 'copyright', 'scope', 'inBundle']),
  }
}

export function licenseAuditModule(opts = {}) {
  const resolved = '\0' + VIRTUAL_ID
  let root = process.cwd()
  return {
    name: 'license-audit',
    configResolved(c) {
      root = c.root
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return resolved
      return undefined
    },
    load(id) {
      if (id !== resolved) return undefined
      const name = opts.source ?? 'THIRD_PARTY_LICENSES.md'
      const path = join(root, name)
      if (!existsSync(path)) this.error('license-audit: THIRD_PARTY_LICENSES.md not found')
      this.addWatchFile(path)
      let data
      try {
        data = parseLicenseAudit(readFileSync(path, 'utf8'))
      } catch (err) {
        if (err instanceof LicenseAuditError) this.error(err.message)
        throw err
      }
      return `export default ${JSON.stringify(data)}\n`
    },
  }
}
