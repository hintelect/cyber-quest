// DOM contract shared with the inline script in index.html:
// element id `cq-splash`, data-state in {boot, handed, error}, data-reason in {stalled, failed} on error, retry button id `cq-splash-retry`.
const splash = () => document.getElementById('cq-splash')

/** The React overlay now paints underneath: hide the static splash (idempotent). A real failure stays; a mere timeout hands over, since the JS did arrive. */
export function handOverSplash(): void {
  const el = splash()
  if (!el) return
  const stalled = el.dataset.state === 'error' && el.dataset.reason === 'stalled'
  if (el.dataset.state !== 'boot' && !stalled) return
  el.dataset.state = 'handed'
  el.hidden = true
}

/** Fatal error with no React UI left: show the static splash's error card. */
export function showSplashError(): void {
  const el = splash()
  if (!el) return
  el.dataset.state = 'error'
  el.dataset.reason = 'failed'
  el.hidden = false
  document.getElementById('cq-splash-retry')?.focus()
}
