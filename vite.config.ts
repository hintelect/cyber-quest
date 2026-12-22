import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { serviceWorkerPlugin } from './scripts/pwa-build.mjs'
import { licenseAuditModule } from './scripts/license-audit.mjs'
import { thirdPartyLicenses } from './scripts/third-party-licenses-plugin.ts'

const nm = (names: string) => new RegExp(`node_modules[\\\\/](?:${names})[\\\\/]`)

export default defineConfig({
  plugins: [react(), tailwindcss(), licenseAuditModule(), thirdPartyLicenses(), serviceWorkerPlugin()],
  build: {
    rolldownOptions: {
      output: {
        // Scenes and mission panels are lazy (dynamic import) chunks; node_modules are grouped into long-cacheable vendor chunks.
        codeSplitting: {
          groups: [
            { name: 'react', test: nm('react|react-dom|scheduler|zustand'), priority: 40 },
            { name: 'three', test: nm('three'), priority: 30 },
            { name: 'postprocessing', test: nm('postprocessing|n8ao|@react-three[\\\\/]postprocessing'), priority: 25 },
            { name: 'r3f', test: nm('@react-three[\\\\/]fiber|@react-three[\\\\/]drei|three-stdlib|troika-[a-z-]+|react-use-measure|its-fine|meshline|maath|camera-controls|three-mesh-bvh|stats-gl|hls.js|zzfx'), priority: 20 },
          ],
        },
      },
    },
  },
})
