import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { renderServiceWorker } from '../../scripts/pwa-build.mjs'

const SCOPE = 'https://cq.test/game/'
const CONFIG = {
  version: 'v1',
  shellCache: 'cq-shell-v1',
  assetsCache: 'cq-assets-v1',
  precache: ['index.html', 'assets/chunk-1.js', 'manifest.webmanifest'],
  runtimePrefixes: ['assets/models/', 'assets/textures/'],
}
const template = fs.readFileSync('src/pwa/sw.js', 'utf8')

// Mimics Cache.match: a stored response with Vary: Origin only matches a request carrying the same Origin, unless ignoreVary.
function vary(res, req, opts) {
  if (!res || opts?.ignoreVary || typeof req === 'string') return res
  const v = res.headers.get('vary')
  if (v && v.toLowerCase().includes('origin') && req.headers.get('origin')) return undefined
  return res
}

function makeCaches(store) {
  const open = async (name) => {
    if (!store.has(name)) store.set(name, new Map())
    const m = store.get(name)
    const key = (r) => (typeof r === 'string' ? r : r.url)
    return {
      put: async (r, res) => {
        if (open.putFails) throw new Error('quota')
        m.set(key(r), res)
      },
      match: async (r, opts) => vary(m.get(key(r)), r, opts),
      addAll: async (reqs) => {
        const results = await Promise.all(reqs.map((r) => globalThis.__fetch(r)))
        reqs.forEach((r, i) => m.set(key(r), results[i]))
      },
    }
  }
  return {
    open,
    keys: async () => [...store.keys()],
    delete: async (n) => store.delete(n),
    match: async (r, opts) => {
      for (const m of store.values()) {
        const hit = vary(m.get(typeof r === 'string' ? r : r.url), r, opts)
        if (hit) return hit
      }
    },
    _open: open,
  }
}

function setup({ online = true, fetchImpl } = {}) {
  const handlers = {}
  const store = new Map()
  const calls = []
  const spies = { claim: 0, skipWaiting: 0 }
  const caches = makeCaches(store)
  const net = fetchImpl || (async (r) => {
    calls.push(typeof r === 'string' ? r : r.url)
    if (!state.online) throw new TypeError('offline')
    const res = new Response('net:' + (typeof r === 'string' ? r : r.url), { status: 200 })
    Object.defineProperty(res, 'type', { value: 'basic' })
    return res
  })
  const state = { online }
  globalThis.__fetch = net
  const self = {
    addEventListener: (t, h) => (handlers[t] = h),
    registration: { scope: SCOPE },
    clients: { claim: async () => void spies.claim++ },
    skipWaiting: async () => void spies.skipWaiting++,
    location: new URL(SCOPE + 'sw.js'),
  }
  const ctx = vm.createContext({ self, caches, fetch: net, URL, Request, Response, Headers, Promise, Set, Map, Error, TypeError, JSON })
  vm.runInContext(renderServiceWorker(template, CONFIG), ctx)
  const dispatch = async (type, extra = {}) => {
    let waited, responded
    const event = { ...extra, waitUntil: (p) => (waited = p), respondWith: (p) => (responded = p) }
    handlers[type](event)
    return { waited: waited && (await waited), responded: responded ? await responded : undefined, didRespond: responded !== undefined }
  }
  const fetchEvent = (url, init = {}, mode) => {
    const request = new Request(url, init)
    if (mode) Object.defineProperty(request, 'mode', { value: mode })
    return dispatch('fetch', { request })
  }
  return { store, calls, spies, state, dispatch, fetchEvent, caches, handlers }
}

test('install precaches every entry against the subpath scope and never skips waiting', async () => {
  const t = setup()
  await t.dispatch('install')
  assert.deepEqual([...t.store.get('cq-shell-v1').keys()].sort(), CONFIG.precache.map((p) => SCOPE + p).sort())
  assert.equal(t.spies.skipWaiting, 0)
})

test('install rejects when one precache fetch fails', async () => {
  const t = setup({
    fetchImpl: async (r) => {
      if (r.url.endsWith('chunk-1.js')) throw new TypeError('fail')
      return new Response('ok')
    },
  })
  await assert.rejects(t.dispatch('install'), /fail/)
  assert.equal(t.spies.skipWaiting, 0)
})

test('activate deletes stale cq- caches, keeps current and foreign ones, then claims', async () => {
  const t = setup()
  for (const n of ['cq-shell-old', 'cq-assets-old', 'cq-shell-v1', 'cq-assets-v1', 'other-app-cache']) await t.caches.open(n)
  await t.dispatch('activate')
  assert.deepEqual([...t.store.keys()].sort(), ['cq-assets-v1', 'cq-shell-v1', 'other-app-cache'])
  assert.equal(t.spies.claim, 1)
})

test('online navigation hits the network and leaves the shell cache untouched', async () => {
  const t = setup()
  await t.dispatch('install')
  const before = t.store.get('cq-shell-v1').get(SCOPE + 'index.html')
  t.calls.length = 0
  const r = await t.fetchEvent(SCOPE, {}, 'navigate')
  assert.equal(await r.responded.text(), 'net:' + SCOPE)
  assert.equal(t.store.get('cq-shell-v1').get(SCOPE + 'index.html'), before)
})

test('offline navigation with a query falls back to the cached index.html', async () => {
  const t = setup()
  await t.dispatch('install')
  t.state.online = false
  const r = await t.fetchEvent(SCOPE + '?showcase=1', {}, 'navigate')
  assert.equal(await r.responded.text(), 'net:' + SCOPE + 'index.html')
})

test('offline navigation with an empty cache gives an error response', async () => {
  const t = setup({ online: false })
  const r = await t.fetchEvent(SCOPE, {}, 'navigate')
  assert.equal(r.responded.type, 'error')
})

test('a precached chunk is served from cache without a network call', async () => {
  const t = setup()
  await t.dispatch('install')
  t.calls.length = 0
  const r = await t.fetchEvent(SCOPE + 'assets/chunk-1.js')
  assert.equal(await r.responded.text(), 'net:' + SCOPE + 'assets/chunk-1.js')
  assert.equal(t.calls.length, 0)
})

test('runtime media is cache-first and stored after the first network hit', async () => {
  const t = setup()
  const url = SCOPE + 'assets/models/x.glb'
  await t.fetchEvent(url)
  assert.equal(t.calls.length, 1)
  assert.ok(t.store.get('cq-assets-v1').has(url))
  await t.fetchEvent(url)
  assert.equal(t.calls.length, 1)
})

test('a 404 media response is not stored', async () => {
  const t = setup({ fetchImpl: async () => new Response('nope', { status: 404 }) })
  const url = SCOPE + 'assets/models/missing.glb'
  const r = await t.fetchEvent(url)
  assert.equal(r.responded.status, 404)
  assert.equal(t.store.get('cq-assets-v1').has(url), false)
})

test('a cache put rejection still returns the response', async () => {
  const t = setup()
  t.caches._open.putFails = true
  const r = await t.fetchEvent(SCOPE + 'assets/textures/t.webp')
  assert.equal(r.responded.status, 200)
})

test('an unknown hashed chunk is not stored in the assets cache', async () => {
  const t = setup()
  const r = await t.fetchEvent(SCOPE + 'assets/index-zzz.js')
  assert.equal(await r.responded.text(), 'net:' + SCOPE + 'assets/index-zzz.js')
  assert.equal(t.store.get('cq-assets-v1')?.size ?? 0, 0)
})

test('Range, POST, cross-origin, docs/ and sw.js requests are not intercepted', async () => {
  const t = setup()
  const cases = [
    [SCOPE + 'assets/models/x.glb', { headers: { Range: 'bytes=0-9' } }],
    [SCOPE + 'assets/models/x.glb', { method: 'POST', body: 'x' }],
    ['https://other.test/game/assets/models/x.glb', {}],
    [SCOPE + 'docs/promo/video.mp4', {}],
    [SCOPE + 'sw.js', {}],
  ]
  for (const [url, init] of cases) assert.equal((await t.fetchEvent(url, init)).didRespond, false, url)
})

test('a precached chunk with Vary: Origin is served offline to a request carrying an Origin', async () => {
  const t = setup({
    fetchImpl: async (r) => {
      if (t.state.online === false) throw new TypeError('offline')
      return new Response('cached:' + r.url, { headers: { Vary: 'Origin' } })
    },
  })
  await t.dispatch('install')
  t.state.online = false
  const r = await t.fetchEvent(SCOPE + 'assets/chunk-1.js', { headers: { Origin: 'https://cq.test' } })
  assert.equal(await r.responded.text(), 'cached:' + SCOPE + 'assets/chunk-1.js')
})
