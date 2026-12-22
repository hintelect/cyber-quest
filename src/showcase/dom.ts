/** DOM helpers for the showcase autopilot: abortable waits and the visible "highlight, pause, click". */

/** The only place to tune the tour's pace (ms). Every delay is 0 in turbo (goto fast-forward). */
export const PACE = {
  pickHover: 850,
  feedbackHold: 1700,
  /** the red feedback of a mistake beat, long enough to read and film */
  mistakeHold: 3600,
  afterNext: 450,
  resultHold: 2600,
  celebrateHold: 3400,
  hudHold: 2500,
  certHold: 6000,
  settle: 400,
} as const

export type PaceKey = keyof typeof PACE

export interface DomCtx {
  signal: AbortSignal
  turbo: boolean
  sleep(ms: number): Promise<void>
}

export const abortError = () => new DOMException('showcase step aborted', 'AbortError')

export function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw abortError()
}

/** Sleep for a PACE delay (0 in turbo). */
export const hold = (ctx: DomCtx, key: PaceKey) => ctx.sleep(ctx.turbo ? 0 : PACE[key])

/** Resolves on the next animation frame; rejects with AbortError on abort. */
export function nextFrame(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(abortError())
    const onAbort = () => {
      cancelAnimationFrame(id)
      reject(abortError())
    }
    const id = requestAnimationFrame(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    })
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** Polls `probe` once per animation frame until it returns a truthy value. */
export async function waitFor<T>(
  probe: () => T | null | false | undefined,
  opts: { signal: AbortSignal; timeoutMs?: number; label: string },
): Promise<T> {
  const timeout = opts.timeoutMs ?? 8000
  const t0 = performance.now()
  for (;;) {
    throwIfAborted(opts.signal)
    const v = probe()
    if (v) return v
    if (performance.now() - t0 > timeout) throw new Error(`timeout: ${opts.label}`)
    await nextFrame(opts.signal)
  }
}

export const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)

/**
 * Highlight the element the autopilot is about to click, pause so the viewer sees it, then click.
 * `wrong`: a deliberate mistake (mistake beats), shown with the red `.sc-pick-wrong` ring instead.
 */
export async function pickClick(el: HTMLElement, ctx: DomCtx, opts: { wrong?: boolean } = {}): Promise<void> {
  const ring = opts.wrong ? 'sc-pick-wrong' : 'sc-pick'
  el.classList.add(ring)
  try {
    await hold(ctx, 'pickHover')
    throwIfAborted(ctx.signal)
    el.click()
  } finally {
    el.classList.remove(ring)
  }
}
