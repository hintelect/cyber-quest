/** In-memory `Storage` and the swap that keeps the showcase away from the player's real save data. Pure. */
export function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    key: (i: number) => {
      let n = 0
      for (const k of map.keys()) if (n++ === i) return k
      return null
    },
    getItem: (k: string) => map.get(String(k)) ?? null,
    setItem: (k: string, v: string) => void map.set(String(k), String(v)),
    removeItem: (k: string) => void map.delete(String(k)),
    clear: () => map.clear(),
  }
}

const PROBE = '__showcase_probe__'
const METHODS = ['getItem', 'setItem', 'removeItem', 'clear', 'key'] as const

/** Route `Storage.prototype` calls on `real` to `mem`. Returns an undo function, or null when not possible. */
function patchPrototype(real: Storage, mem: Storage): (() => void) | null {
  const S = (globalThis as { Storage?: { prototype: Storage } }).Storage
  if (!S || !(real instanceof (S as unknown as new () => Storage))) return null
  const proto = S.prototype as unknown as Record<string, unknown>
  const saved = METHODS.map((m) => [m, Object.getOwnPropertyDescriptor(proto, m)] as const)
  const savedLen = Object.getOwnPropertyDescriptor(proto, 'length')
  const undo = () => {
    for (const [m, d] of saved) if (d) Object.defineProperty(proto, m, d)
    if (savedLen) Object.defineProperty(proto, 'length', savedLen)
  }
  try {
    for (const [m, d] of saved) {
      const orig = d?.value as ((...a: unknown[]) => unknown) | undefined
      if (typeof orig !== 'function') throw new Error('no ' + m)
      Object.defineProperty(proto, m, {
        ...d,
        value: function (this: Storage, ...a: unknown[]) {
          return this === real ? (mem[m] as (...x: unknown[]) => unknown)(...a) : orig.apply(this, a)
        },
      })
    }
    const lenGet = savedLen?.get
    if (lenGet) {
      Object.defineProperty(proto, 'length', {
        ...savedLen,
        get(this: Storage) {
          return this === real ? mem.length : lenGet.call(this)
        },
      })
    }
    return undo
  } catch {
    undo()
    return null
  }
}

/** True when `target.localStorage` writes round-trip and never reach the real storage (read via `realGet`). */
function proven(target: { localStorage: Storage }, realGet: (k: string) => string | null) {
  try {
    const before = realGet(PROBE)
    target.localStorage.setItem(PROBE, '1')
    const ok = target.localStorage.getItem(PROBE) === '1' && realGet(PROBE) === before
    target.localStorage.removeItem(PROBE)
    return ok && realGet(PROBE) === before
  } catch {
    return false
  }
}

/**
 * Replace `target.localStorage` with a fresh memory storage. Returns true only when the swap is proven; on false the
 * real storage is untouched.
 */
export function isolateStorage(target: { localStorage: Storage }): boolean {
  const mem = createMemoryStorage()
  let real: Storage | null
  try {
    real = target.localStorage
  } catch {
    real = null
  }
  // primary: shadow the property
  try {
    Object.defineProperty(target, 'localStorage', { value: mem, configurable: true })
    if (target.localStorage === mem) return true
  } catch {
    /* fall through */
  }
  if (!real) return false
  // fallback: patch Storage.prototype for calls on the real storage
  const S = (globalThis as { Storage?: { prototype: Storage } }).Storage
  const origGet = S?.prototype.getItem
  const realGet = (k: string) => (origGet ? origGet.call(real, k) : null)
  const undo = patchPrototype(real, mem)
  if (!undo) return false
  if (proven(target, realGet)) return true
  undo()
  return false
}
