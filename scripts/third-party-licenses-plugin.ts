import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

export interface BundledPackage {
  name: string
  version: string
  license: string
  licenseText: string | null
  author: string | null
}

const LICENSE_FILE = /^(licen[cs]e|copying)(\.(md|txt))?$/i
const NM = /[\\/]node_modules[\\/]/

/** Package root (the dir holding package.json) for a module id inside node_modules, or null. */
function packageRoot(id: string): string | null {
  const clean = id.split('?')[0]
  const parts = clean.split(NM)
  if (parts.length < 2) return null
  const rest = parts[parts.length - 1].split(/[\\/]/)
  const nameLen = rest[0].startsWith('@') ? 2 : 1
  if (rest.length < nameLen) return null
  const prefix = clean.slice(0, clean.length - parts[parts.length - 1].length)
  return prefix + rest.slice(0, nameLen).join('/')
}

function normalizeLicense(raw: unknown): string {
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return raw.map(normalizeLicense).filter(Boolean).join(' OR ')
  if (raw && typeof raw === 'object' && typeof (raw as { type?: unknown }).type === 'string') return (raw as { type: string }).type
  return ''
}

export function collectBundledPackages(moduleIds: Iterable<string>, _root: string): BundledPackage[] {
  const roots = new Set<string>()
  for (const id of moduleIds) {
    const r = packageRoot(id)
    if (r) roots.add(r)
  }
  const byKey = new Map<string, BundledPackage>()
  for (const dir of roots) {
    const pkgPath = join(dir, 'package.json')
    if (!existsSync(pkgPath)) continue
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
    if (typeof pkg.name !== 'string') continue
    const file = readdirSync(dir).find((f) => LICENSE_FILE.test(f))
    const author = typeof pkg.author === 'string' ? pkg.author : typeof pkg.author?.name === 'string' ? pkg.author.name : null
    byKey.set(`${pkg.name}@${pkg.version}`, {
      name: pkg.name,
      version: String(pkg.version),
      license: normalizeLicense(pkg.license ?? pkg.licenses),
      licenseText: file ? readFileSync(join(dir, file), 'utf8').trim() : null,
      author,
    })
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
}

export function renderNotices(doc: string, pkgs: BundledPackage[]): string {
  const entries = pkgs.map((p) => {
    const body = p.licenseText ?? `License: ${p.license} (no license file in package${p.author ? `; author: ${p.author}` : ''})`
    return `--- ${p.name}@${p.version} — ${p.license || 'unknown'} ---\n${body}\n`
  })
  return `${doc}\n\n=== Bundled npm packages (auto-generated at build) ===\n${entries.join('\n')}`
}

export function thirdPartyLicenses(
  opts: { source?: string; fileName?: string; denyLicenses?: RegExp } = {},
): Plugin {
  const source = opts.source ?? 'THIRD_PARTY_LICENSES.md'
  const fileName = opts.fileName ?? 'third-party-licenses.txt'
  const deny = opts.denyLicenses ?? /\b(A?GPL|LGPL|MPL|EUPL|CC-BY-SA|CC-BY-NC|BUSL|SSPL)\b/i
  let root = process.cwd()
  return {
    name: 'third-party-licenses',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    generateBundle(_options, bundle) {
      const docPath = join(root, source)
      if (!existsSync(docPath)) this.error(`third-party-licenses: ${source} not found`)
      // Only modules that survive tree-shaking (rendered length > 0), plus the emitted font files.
      const ids: string[] = []
      for (const item of Object.values(bundle)) {
        if (item.type === 'chunk') {
          for (const [id, m] of Object.entries(item.modules)) if (m.renderedLength > 0) ids.push(id)
        } else {
          const names = (item as { originalFileNames?: string[] }).originalFileNames ?? []
          for (const n of names) ids.push(join(root, n))
        }
      }
      const pkgs = collectBundledPackages(ids, root)
      for (const p of pkgs) {
        if (p.license && deny.test(p.license)) {
          this.error(`third-party-licenses: copyleft license "${p.license}" in bundled package ${p.name}@${p.version}`)
        }
        if (!p.license && !p.licenseText) this.error(`third-party-licenses: no license info for ${p.name}@${p.version}`)
      }
      if (!pkgs.some((p) => p.name === '@fontsource/nunito')) {
        this.error('third-party-licenses: @fontsource/nunito not found in the module graph')
      }
      this.emitFile({ type: 'asset', fileName, source: renderNotices(readFileSync(docPath, 'utf8'), pkgs) })
    },
  }
}
