// Must stay the FIRST import: in showcase mode it swaps localStorage for an in-memory demo profile before any store
// module (imported via ./App) reads it. ESM imports are hoisted, so this cannot be a check in the module body.
import { SHOWCASE, SHOWCASE_PARAMS } from './showcase/boot'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import '@fontsource/nunito/cyrillic-700.css'
import '@fontsource/nunito/cyrillic-800.css'
import '@fontsource/nunito/cyrillic-900.css'
import './index.css'
import App from './App'
import { showSplashError } from './ui/splash'

// an error React cannot recover from leaves no UI: show the static splash's error card with a retry instead
const showFatal = (error: unknown) => {
  console.error('[cq] fatal', error)
  showSplashError()
}

createRoot(document.getElementById('root')!, { onUncaughtError: showFatal }).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.DEV) void import('./dev/shortcuts').then((m) => m.installDevShortcuts())
if (SHOWCASE) void import('./showcase/autopilot').then((m) => m.startShowcase(SHOWCASE_PARAMS))
if (import.meta.env.PROD && !SHOWCASE) void import('./pwa/registerServiceWorker').then((m) => m.registerServiceWorker())
