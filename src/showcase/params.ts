/** URL parameters of the showcase (promo-video) mode. Pure: no app imports. */
export interface ShowcaseParams {
  enabled: boolean
  /** start step: an index, a step name, or null (= first step); validated later against the step table */
  step: number | string | null
  autoplay: boolean
  seed: number
}

export const SHOWCASE_OFF: ShowcaseParams = { enabled: false, step: null, autoplay: true, seed: 1 }

export function parseShowcaseParams(search: string): ShowcaseParams {
  let q: URLSearchParams
  try {
    q = new URLSearchParams(typeof search === 'string' ? search : '')
  } catch {
    return { ...SHOWCASE_OFF }
  }
  const on = q.get('showcase')
  const rawStep = q.get('step')
  const auto = q.get('autoplay')
  const rawSeed = q.get('seed')
  return {
    enabled: on === '1' || on === 'true',
    step: !rawStep ? null : /^\d+$/.test(rawStep) ? Number(rawStep) : rawStep,
    autoplay: !(auto === '0' || auto === 'false'),
    seed: rawSeed !== null && /^-?\d+$/.test(rawSeed) ? Number(rawSeed) : 1,
  }
}
