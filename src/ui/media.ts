import { useEffect, useState } from 'react'

/** Live `matchMedia` match; re-subscribes when the query changes. */
export function useMedia(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

/** Phones in landscape and small windows. */
export const useCompact = () => useMedia('(max-width: 900px), (max-height: 500px)')
/** Phone portrait. */
export const useNarrow = () => useMedia('(max-width: 480px)')
