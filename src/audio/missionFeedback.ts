import { play } from './sfx'

const GOOD = ['mx-fb-good', 'mx-ans-correct', 'mx-dot-ok']
const BAD = ['mx-fb-bad', 'mx-fb-half', 'mx-ans-wrong', 'mx-dot-bad']
const SELECTOR = [...GOOD, ...BAD].map((c) => `.${c}`).join(',')
const MIN_GAP_MS = 350

let lastPlayed = -Infinity

function classify(el: Element, oldValue: string | null): { good: boolean; bad: boolean } {
  const before = new Set((oldValue ?? '').split(/\s+/).filter(Boolean))
  const isNew = (c: string) => el.classList.contains(c) && !before.has(c)
  return { good: GOOD.some(isNew), bad: BAD.some(isNew) }
}

/** Plays correct/wrong sounds when the mission panel's feedback markup appears. Returns the disconnect function. */
export function watchMissionFeedback(root: Element): () => void {
  const observer = new MutationObserver((mutations) => {
    let good = false
    let bad = false
    const note = (r: { good: boolean; bad: boolean }) => {
      good ||= r.good
      bad ||= r.bad
    }
    for (const m of mutations) {
      if (m.type === 'attributes') {
        note(classify(m.target as Element, m.oldValue))
      } else {
        m.addedNodes.forEach((n) => {
          if (n.nodeType !== 1) return
          const el = n as Element
          note(classify(el, null))
          el.querySelectorAll(SELECTOR).forEach((d) => note(classify(d, null)))
        })
      }
    }
    if (!good && !bad) return
    const now = performance.now()
    if (now - lastPlayed < MIN_GAP_MS) return
    lastPlayed = now
    play(bad ? 'wrong' : 'correct')
  })
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class'],
    attributeOldValue: true,
  })
  return () => observer.disconnect()
}
