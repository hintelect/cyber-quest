// Cyber Quest service worker (classic script). scripts/pwa-build.mjs injects the config below at build time and emits dist/sw.js.
// No skipWaiting: a new version activates only when no page of the old version is open, so a running session never loses its lazy chunks.
const CONFIG = __SW_CONFIG__

const SCOPE = self.registration.scope
// Cached files are immutable and content-hashed, so Vary (e.g. Origin from vite preview or a CDN) must not cause cache misses.
const MATCH = { ignoreVary: true }
const PRECACHE = new Set(CONFIG.precache)
const INDEX_URL = new URL('index.html', SCOPE).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CONFIG.shellCache)
      .then((cache) => cache.addAll(CONFIG.precache.map((p) => new Request(new URL(p, SCOPE), { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith('cq-') && n !== CONFIG.shellCache && n !== CONFIG.assetsCache)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

async function navigate(request) {
  try {
    return await fetch(request)
  } catch {
    const cache = await caches.open(CONFIG.shellCache)
    return (await cache.match(INDEX_URL, MATCH)) || Response.error()
  }
}

async function fromShell(request) {
  const cache = await caches.open(CONFIG.shellCache)
  return (await cache.match(request, MATCH)) || fetch(request)
}

async function fromRuntime(request) {
  const cache = await caches.open(CONFIG.assetsCache)
  const hit = await cache.match(request, MATCH)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok && response.status === 200 && response.type === 'basic') {
    try {
      await cache.put(request, response.clone())
    } catch {
      // Quota or eviction: still serve the response.
    }
  }
  return response
}

async function fromAnyCache(request) {
  return (await caches.match(request, MATCH)) || fetch(request)
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  if (request.headers.has('range')) return
  if (!request.url.startsWith(SCOPE)) return
  const url = new URL(request.url)
  const rel = url.pathname.slice(new URL(SCOPE).pathname.length)

  if (rel.startsWith('docs/')) return
  if (request.mode === 'navigate') return event.respondWith(navigate(request))
  if (PRECACHE.has(rel)) return event.respondWith(fromShell(request))
  if (CONFIG.runtimePrefixes.some((p) => rel.startsWith(p))) return event.respondWith(fromRuntime(request))
  if (rel.startsWith('assets/')) return event.respondWith(fromAnyCache(request))
})
