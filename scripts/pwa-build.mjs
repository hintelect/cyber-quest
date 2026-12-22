// Build helpers for the PWA service worker plus the Vite plugin that emits dist/sw.js from src/pwa/sw.js.
// The plugin injects a precache list and cache names in place of the single __SW_CONFIG__ token.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const PWA_PUBLIC_FILES = [
  'manifest.webmanifest',
  'favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon-180.png',
]

export function buildPrecacheList(bundleFileNames, publicFiles) {
  if (!bundleFileNames.includes('index.html')) throw new Error('[cq-sw] index.html is missing from the bundle')
  const files = bundleFileNames.filter((f) => !f.endsWith('.map') && f !== 'sw.js' && !f.startsWith('docs/'))
  return [...new Set([...files, 'index.html', ...publicFiles])].sort()
}

export function listRuntimePrefixes(publicAssetsDir) {
  return fs
    .readdirSync(publicAssetsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => `assets/${e.name}/`)
    .sort()
}

function walk(dir, base = '') {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const rel = base ? `${base}/${e.name}` : e.name
      return e.isDirectory() ? walk(path.join(dir, e.name), rel) : [rel]
    })
    .sort()
}

export function hashDirectory(dir) {
  const h = crypto.createHash('sha256')
  for (const rel of walk(dir)) {
    h.update(rel)
    h.update('\0')
    h.update(fs.readFileSync(path.join(dir, rel)))
    h.update('\0')
  }
  return h.digest('hex').slice(0, 12)
}

export function renderServiceWorker(template, config) {
  const count = template.split('__SW_CONFIG__').length - 1
  if (count !== 1) throw new Error(`[cq-sw] expected exactly one __SW_CONFIG__ placeholder in src/pwa/sw.js, found ${count}`)
  return template.replace('__SW_CONFIG__', () => JSON.stringify(config))
}

export function assertNoPrefixCollision(fileNames, prefixes) {
  const hit = fileNames.find((f) => prefixes.some((p) => f.startsWith(p)))
  if (hit) throw new Error(`[cq-sw] build output collides with public media folder: ${hit}`)
}

export function serviceWorkerPlugin() {
  let root = process.cwd()
  let publicDir = path.resolve(root, 'public')
  let outDir = path.resolve(root, 'dist')
  return {
    name: 'cq-service-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root
      publicDir = config.publicDir
      outDir = path.resolve(config.root, config.build.outDir)
    },
    writeBundle(_, bundle) {
      for (const f of PWA_PUBLIC_FILES) {
        if (!fs.existsSync(path.join(publicDir, f))) this.error(`[cq-sw] missing public file: ${f} (run npm run icons:build)`)
      }
      const assetsDir = path.join(publicDir, 'assets')
      const runtimePrefixes = listRuntimePrefixes(assetsDir)
      const bundleFiles = Object.keys(bundle)
      try {
        assertNoPrefixCollision(bundleFiles, runtimePrefixes)
      } catch (err) {
        this.error(err.message)
      }
      // Vite copies public/ into outDir, so index.html is in the bundle; public files are added explicitly.
      const precache = buildPrecacheList([...new Set([...bundleFiles, 'index.html'])], PWA_PUBLIC_FILES)
      const template = fs.readFileSync(path.resolve(root, 'src/pwa/sw.js'), 'utf8')
      const indexSource = fs.readFileSync(path.resolve(root, 'index.html'), 'utf8')
      const versionHash = crypto.createHash('sha256').update(template).update(JSON.stringify(precache)).update(indexSource)
      for (const f of PWA_PUBLIC_FILES) versionHash.update(f).update('\0').update(fs.readFileSync(path.join(publicDir, f)))
      const version = versionHash
        .digest('hex')
        .slice(0, 12)
      const config = {
        version,
        shellCache: `cq-shell-${version}`,
        assetsCache: `cq-assets-${hashDirectory(assetsDir)}`,
        precache,
        runtimePrefixes,
      }
      fs.writeFileSync(path.join(outDir, 'sw.js'), renderServiceWorker(template, config))
      console.log(`sw.js: ${precache.length} precached files, version ${version}`)
    },
  }
}
