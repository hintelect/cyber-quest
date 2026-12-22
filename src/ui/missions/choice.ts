import { useEffect, type RefObject } from 'react'
import type { AnsState } from './shared'

export const LETTERS = ['A', 'B', 'C'] as const

/** Neutral badge colour (05a §5, §12; 04 lists red/blue/green badges, 05a wins). */
export const BADGE_NEUTRAL = '#2d6fe0'

/** idle before a pick; the correct one `correct`; the picked wrong one `wrong`; others `dim`. */
export function choiceState(displayIdx: number, picked: number | null, correctDisplayIdx: number): AnsState {
  if (picked === null) return 'idle'
  if (displayIdx === correctDisplayIdx) return 'correct'
  if (displayIdx === picked) return 'wrong'
  return 'dim'
}

export function choiceColor(state: AnsState): 'blue' | 'green' | 'red' {
  if (state === 'correct') return 'green'
  if (state === 'wrong') return 'red'
  return 'blue'
}

/** True for Enter on an enabled button: leave it to the browser's native click. */
export function enterOnButton(e: KeyboardEvent): boolean {
  return (
    (e.code === 'Enter' || e.code === 'NumpadEnter') &&
    e.target instanceof HTMLButtonElement &&
    !e.target.disabled
  )
}

/** Focus `ref.current` (without scrolling) whenever `key` changes. */
export function useFocusOnChange(ref: RefObject<HTMLElement | null>, key: unknown): void {
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [ref, key])
}

/** Ref callback: focus an element as it mounts, without scrolling (unlike `autoFocus`). */
export function focusNoScroll(el: HTMLElement | null): void {
  el?.focus({ preventScroll: true })
}
