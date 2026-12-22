# 01 — Architecture and core systems

Cyber Quest: a browser 3D educational game for kids 7–10 about passwords and account safety (6 stages, 19 missions, Bulgarian UI).
This file describes the **shared foundation** that every stage and mission sits on: tech stack, project layout, bootstrap, rendering pipeline, state stores, movement and camera, interaction, material and geometry toolkits, performance techniques, dev shortcuts and showcase mode, tests, persistence.
It describes what the code does today. Where `REFINE_SPEC.md` and the code disagree, a "⚠ Spec drift:" note says so (all of them are also collected in section 21).

Conventions used below: world units are metres; +Y is up; the player starts facing −Z; "heading" is a yaw angle in radians (0 = facing +Z, π = facing −Z); hex colours are sRGB.

---

## 1. Tech stack (exact versions)

From `package.json` (all versions are caret ranges; the installed versions in `node_modules` are shown in the last column).

| Package | Range | Installed | Purpose |
|---|---|---|---|
| react, react-dom | ^19.3.1 | 19.3.1 | UI + R3F reconciler |
| three | ^0.187.0 | 0.187.0 | 3D engine |
| @react-three/fiber | ^9.8.2 | 9.8.2 | React renderer for three (`Canvas`, `useFrame`, `useThree`) |
| @react-three/drei | ^10.7.9 | 10.7.9 | `Environment`, `useTexture`, `useGLTF`, `Text` (troika), `Html`, `Billboard`, `RoundedBox` |
| @react-three/postprocessing | ^3.2.2 | 3.2.2 | `EffectComposer`, `N8AO`, `Bloom`, `SMAA`, `ToneMapping` |
| postprocessing | ^6.39.6 | 6.39.6 | `ToneMappingMode` enum |
| zustand | ^5.1.0 | 5.1.0 | all global state |
| @fontsource/nunito | ^5.3.1 | 5.3.1 | Cyrillic + Latin font (bundled, no CDN) |
| tailwindcss + @tailwindcss/vite | ^4.3.5 | 4.3.5 | utility CSS (Tailwind v4: `@import "tailwindcss"` in `src/index.css`, no config file) |
| vite | ^8.4.2 | 8.4.2 | bundler / dev server |
| @vitejs/plugin-react | ^6.3.1 | — | React transform |
| typescript | ^5.9.3 | 5.9.3 | strict type checking (no emit) |
| @types/react, @types/react-dom | ^19 | — | types |
| @types/three | ^0.187.0 | — | types |
| @gltf-transform/cli | ^4.5.1 | — | model pipeline (dev) |
| sharp | ^0.35.6 | — | texture recompression in the model pipeline |
| playwright | ^1.66.0 | — | headless screenshots (`tools/shot.mjs`) and the showcase end-to-end check (`tools/showcase-check.mjs`) |
| vitest | ^5.1.2 | — | unit tests (`npm test`; added 2026-12-13 with showcase mode) |
| **zzfx** | ^1.4.0 (in package.json) | 1.4.0 | sound effects (see note below) |
| meshoptimizer | not in package.json (transitive of gltf-transform) | 1.1.1 | model pipeline |

`zzfx` (^1.4.0) is declared as a runtime dependency in `package.json` / `package-lock.json` (used by `src/audio/sfx.ts`, `src/audio/ctx.ts`). `scripts/build-models.mjs` imports `meshoptimizer` directly; add it as a devDependency (^1.1.1).

`tsconfig.json`: target ES2022, lib ES2022 + DOM + DOM.Iterable, module ESNext, moduleResolution bundler, jsx react-jsx, `strict`, `noUnusedLocals`, `noUnusedParameters`, `noEmit`, `isolatedModules`, `skipLibCheck`, `resolveJsonModule`, types `["vite/client"]`, include `["src","vite.config.ts"]`. `src/vite-env.d.ts` references vite client types (also enables `import x from '...woff?url'`).

`vite.config.ts`: `plugins: [react(), tailwindcss()]` plus `build.rolldownOptions.output.codeSplitting.groups` (Vite 8 / Rolldown; `manualChunks` is deprecated there) that split `node_modules` into vendor chunks `react` (react, react-dom, scheduler, zustand), `three`, `postprocessing` (postprocessing, n8ao, @react-three/postprocessing) and `r3f` (@react-three/fiber, drei, three-stdlib, troika, ...). No aliases, no base. Scenes and mission panels are dynamic-import chunks (section 3.4).

`index.html`: `<html lang="bg">`, `<meta charset="UTF-8">`, viewport `width=device-width, initial-scale=1.0`, `<title>Cyber Quest</title>`, `<div id="root">`, `<script type="module" src="/src/main.tsx">`. No favicon.

### Scripts
| Script | Command | Notes |
|---|---|---|
| dev | `vite` | http://localhost:5173 |
| build | `tsc --noEmit && vite build` | type errors fail the build |
| preview | `vite preview` | |
| assets:fetch | `node scripts/fetch-kaykit.mjs && node scripts/fetch-polyhaven.mjs` | downloads raw sources into `assets_raw/` (gitignored) |
| assets:build | `node scripts/build-models.mjs` | writes optimized `.glb` into `public/assets/models/` |
| test | `vitest run` | runs the unit tests once (no watch) |

`.gitignore`: `node_modules`, `dist`, `assets_raw`, `dev.log`, `.DS_Store`, `tmp-previews`, `*.tsbuildinfo`. No linter, no CI.

**Tests (changed 2026-12-13).** The game was built without automated tests (owner decision: "No automated tests, no code reviews"), and the game code itself is still verified by the owner in the browser. Since 2026-12-13, when showcase mode was added (section 18.1), there are vitest unit tests for the pure logic, run with `npm test`. There is no vitest config file: vitest uses `vite.config.ts` and its default `*.test.ts` file pattern. The test files sit next to the code they test:
- `src/showcase/*.test.ts`: `params` (URL parsing), `memoryStorage` (storage isolation), `rng`, `steer`, `seed` (demo progress), `steps` (step table), `dom` (abortable waits, highlight-then-click) and `boot-order` (`main.tsx` imports `./showcase/boot` first; `boot.ts` imports only `./params`, `./memoryStorage`, `./rng`).
- `src/state/progress.test.ts`: `applyCompletion` and `completeMission` (first-completion rewards, stage completion, no double rewards).
- `src/data/stages.test.ts`: `isStageUnlocked` / `isStageCleared` with and without `open`.

---

## 2. Project folder structure

```
index.html, vite.config.ts, tsconfig.json, package.json
REFINE_SPEC.md (living product spec), spec.md (original), THIRD_PARTY_LICENSES.md, README.md,
SHOWCASE.md (showcase mode: URL parameters, step table, control API, capture recipe)
public/assets/
  hdri/      kloofendal_48d_partly_cloudy_puresky_1k.hdr (1.4 MB, lighting), ..._2k.jpg (190 KB, visible sky, LDR sRGB)
  textures/  6 Poly Haven PBR sets, each <name>/<name>_{diff,nor_gl,arm}_{1k|2k}.webp (4.2 MB in total)
  icons/     15 Fluent-emoji PNGs used by the HUD and mission UIs:
             backpack, check_mark_button, coin, envelope, gear, gem_stone, locked, robot, shield, star,
             stopwatch, trophy, warning, world_map, wrapped_gift
  models/    polyhaven/*.glb (18 props), characters/Rogue_Hooded.glb
scripts/     fetch-kaykit.mjs, fetch-polyhaven.mjs, polyhaven-list.mjs, build-models.mjs, optimize-textures.mjs
tools/shot.mjs   Playwright smoke screenshots (start / walk W / mouse orbit) at 1600x900, SwiftShader
tools/showcase-check.mjs   Playwright end-to-end check of showcase mode against a running dev server (section 18.1)
reference/   mockup PNGs (lobby.png = THE lobby target, academy.png, mission3_npc.png, hub_alt.png) (mockups removed from the repo — see THIRD_PARTY_LICENSES.md)
src/
  main.tsx, App.tsx, index.css, vite-env.d.ts
  state/     progress.ts, ui.ts, profile.ts  (zustand stores)
  data/      layout.ts (lobby + World type), stages.ts, <stage>Layout.ts (coordinates per scene),
             phDecor.ts / phStages.ts (Poly Haven decor placements), scenery.ts (grass/flower/tree scatter)
  scenes/    LobbyScene, AcademyScene, MessagesScene, PrivacyScene, ScamsScene, BrowsingScene, FinalScene  (one per SceneId)
  game/      3D building blocks: Player, Character, PlayerHead, CameraController, cameraRig, interaction, runtime, math,
             materials, geo, shapes, tint, glowTextures, onTop, models, phProps, props, structures, Portal, Station,
             Robot, NPCs (ScammerNpc, GamerNpc, MerchantNpc, GlitchNpc), Fireworks, SceneKit,
             stage-specific props (Academy, MessagesProps, PrivacyProps, ScamsProps/Stations, BrowsingProps/Stations/World, FinalWorld/Stations)
  ui/        DOM overlay: Hud, Minimap, Avatar, HeroPicker, StartScreen, Modals;
             ui/missions/ MissionHost, shared.tsx (shared mission widgets), Mission1..19, NPC-mission wrappers, Certificate, missions.css
  audio/     ctx.ts, settings.ts, sfx.ts, music.ts, missionFeedback.ts, index.ts (wiring)
  showcase/  showcase mode (promo-video autopilot, section 18.1): boot.ts, params.ts, memoryStorage.ts, rng.ts, seed.ts,
             steps.ts, steer.ts, walk.ts, dom.ts, tour.ts, autopilot.ts, showcase.css, plus *.test.ts unit tests
docs/spec/   this documentation set
```

Responsibilities in one line each:

- `state/*` — the only global mutable state. Everything else is local React state or per-frame refs.
- `data/*` — pure data and pure functions (coordinates, collision circles, stage list). Both rendering and collision read the same constants ("keep in sync" comments exist where they are duplicated, e.g. `groundHeight` vs `structures.tsx`).
- `scenes/*` — one component per `SceneId`; composes world pieces, registers interactables, runs the robot script, mounts `Player` + `CameraController`.
- `game/*` — reusable 3D pieces and engine glue.
- `ui/*` — HTML overlay (HUD, modals, mission panels). Lives outside the `<Canvas>`.
- `audio/*` — procedural audio engine (no audio files).
- `showcase/*` — showcase mode. Normal play loads only `boot.ts` and the three pure helpers it imports (`params`, `memoryStorage`, `rng`); `boot.ts` parses the URL, finds the mode off and changes nothing. The autopilot (`autopilot.ts` with `tour`, `walk`, `dom`, `steps`, `seed`, `steer`, `showcase.css`) is loaded only when the mode is on.

---

## 3. App bootstrap

### 3.1 `src/main.tsx`
Imports (in this order): `{ SHOWCASE, SHOWCASE_PARAMS }` from `./showcase/boot`, then `react`, `react-dom/client`, `@fontsource/nunito/latin-{700,800,900}.css`, `@fontsource/nunito/cyrillic-{700,800,900}.css`, `./index.css`, `App`. Then `createRoot(#root).render(<StrictMode><App/></StrictMode>)`.

- `./showcase/boot` **must stay the FIRST import.** The stores read `localStorage` when their modules are evaluated (through `./App`). In showcase mode `boot.ts` swaps `localStorage` for an in-memory storage, and that must happen before any store module loads. ESM imports are hoisted, so this cannot be a check in the module body. `boot.ts` itself imports no app module (only `./params`, `./memoryStorage`, `./rng`). A unit test (`boot-order.test.ts`) enforces both rules.
- After `render`, at module level (not in an effect, so StrictMode cannot start it twice): `if (SHOWCASE) void import('./showcase/autopilot').then((m) => m.startShowcase(SHOWCASE_PARAMS))`. The autopilot is a lazy chunk; in normal mode it is never fetched.

### 3.2 `src/App.tsx`
```
<div className="fixed inset-0">
  <Canvas shadows="percentage" dpr={[1, 1.75]}
          camera={{ fov: 52, near: 0.3, far: 600, position: [0, 2.5, 5.6] }}
          gl={{ antialias: false, toneMapping: NoToneMapping, powerPreference: 'high-performance' }}>
    <Suspense fallback={<LoadingFlag/>}>
      <MaterialsProvider>
        <Lighting/>
        <Suspense fallback={<LoadingFlag/>}><Scene key={`${scene}:${sceneNonce}`}/></Suspense>   Scene = SCENES[scene] (React.lazy)
        <PostFx/>
      </MaterialsProvider>
    </Suspense>
  </Canvas>
  <Hud/>
  <StartScreen/>
  <LoadingOverlay/>                       DOM, z 90, see 3.4 and 04-ui-hud 3.11
</div>
```
- `scene` is read from `useUI(s => s.scene)`; the matching lazy component from `SCENES` (`src/scenes/registry.ts`) is mounted: `lobby`, `academy`, `messages`, `privacy`, `scams`, `browsing`, `final`. Only one scene exists at a time; switching unmounts the old tree entirely. The scene's React key is `` `${scene}:${sceneNonce}` `` (`useUI(s => s.sceneNonce)`, section 6.2): bumping `sceneNonce` remounts the same scene, so the player respawns. Only the showcase autopilot does that; in normal play `sceneNonce` stays 0.
- `useEffect(() => initAudio(), [])` wires audio once (section 17).
- Loading is explicit (section 3.4): two `<Suspense>` boundaries inside the Canvas show a `LoadingFlag` fallback while the lazy scene chunk, the 18 textures (`MaterialsProvider`), the HDRI/sky or a scene's GLB props load; the DOM `LoadingOverlay` follows those flags.

### 3.4 Code-splitting, loading screen and preload (2026-12-12)
**Chunks** (production build; raw sizes): entry `index` 145 kB, vendor `react` 221 kB, `r3f` 251 kB, `postprocessing` 554 kB, `three` 750 kB (the five are loaded on start, 1.93 MB raw / about 630 kB gzip, before 2.36 MB / 748 kB gzip in a single file); then lazy chunks: one per scene (5-45 kB; shared helpers `structures`, `phStages`, `PrivacyProps`, `ScamsProps` split out automatically), one per mission panel `Mission1..19` (3-18 kB), `Certificate`, `realCards`, and the showcase autopilot (fetched only in showcase mode, section 18.1). A first visit loads the lobby scene only.
- `src/scenes/registry.ts`: `SCENE_DEFS[sceneId] = { load: () => import('./XScene'), models: ModelKey[], stage? }`, `SCENES[sceneId] = React.lazy(load)`, `STAGE_SCENES` (stage N → scene id). `App` calls `SCENE_DEFS[initial scene].load()` at module level so the lobby chunk downloads in parallel with the vendor chunks and textures.
- `src/ui/missions/registry.ts`: `missionLoaders` (dynamic imports 1..19), `MissionBodies` (lazy components), `LazyCertificate`. `MissionHost` wraps the panel body / certificate in `<Suspense fallback="Зареждане…">` (plain text, `role="status"`); `ResultScreen` and the shared kit stay in the entry chunk. Dev shortcuts (Shift+digit, Alt+digit) work unchanged.
- `src/state/loading.ts` (zustand): `pending` = number of mounted `LoadingFlag` Suspense fallbacks, `started` = a fallback has appeared at least once. `LoadingOverlay` is visible while `!started || pending > 0` (so it covers the page from the first React render until the first scene is ready; a 10 s safety timeout sets `started`). On later scene switches it appears after a 140 ms delay (no flash for cached scenes) and fades out in 300 ms. The white 450 ms fade of `transitionTo` still runs first.
- Progress: drei `useProgress` accumulates over the page lifetime, so the overlay snapshots `loaded/total` when a loading session begins and shows `(loaded − base) / (total − base)`, monotonic, capped at 99 % until the Suspense boundaries resolve. Chunk downloads are not counted by drei (the bar then waits at 0 %).
- **Idle preload** (`src/scenes/preload.ts`, called from an `App` effect once `started && pending === 0`): `requestIdleCallback` (timeout 4 s; `setTimeout 800` fallback) → prefetch this stage's mission-panel chunks, the next likely scene's chunk (`import()`), then its props (`preloadModels(SCENE_DEFS[next].models)`). Next likely scene: from the lobby the first unlocked, not completed stage (else the academy); from any stage the lobby. Each target is warmed once per session; a failed prefetch is ignored and retried by the real navigation.

### 3.3 Canvas settings (exact)
| Setting | Value | Why |
|---|---|---|
| `shadows` | `"percentage"` (PCF shadow map) | soft-ish shadows, cheap |
| `dpr` | `[1, 1.75]` | cap pixel ratio at 1.75 |
| camera | perspective, `fov 52`, `near 0.3`, `far 600`, initial position `[0, 2.5, 5.6]` | position is overridden by `CameraController` on the first frame |
| `gl.antialias` | `false` | AA comes from SMAA in post |
| `gl.toneMapping` | `NoToneMapping` | tone mapping happens in the postprocessing chain (ACES) |
| `gl.powerPreference` | `'high-performance'` | |
| frameloop | default (`always`) | |
| `flat`/colour management | R3F defaults (sRGB output, linear workflow) | |

### 3.4 Layering (z-order of the DOM over the canvas)
All values are CSS z-index; Hud and everything below share the stacking context of `.hud` (`fixed inset-0 z-10`, `pointer-events-none`; only interactive children set `pointer-events-auto`, so canvas pointer-drag works through it).

| Layer | z | Where |
|---|---|---|
| Canvas | auto (below) | `fixed inset-0` wrapper div |
| HUD root | 10 | `Hud.tsx` |
| Toasts, HUD widgets | auto, inside HUD | toasts are rendered before `MissionHost`, so mission panels cover them |
| Robot speech bubble (drei `Html`) | `zIndexRange={[5, 0]}` | hidden while a mission or modal is open |
| Mission backdrop `.mx-backdrop` | 20 | `missions.css` |
| Modal backdrop (`Backdrop` in Modals.tsx) | 40 | settings / reset-confirm / hero |
| Fade overlay (white) | 50 | `FadeOverlay` |
| Start screen | 60 (`z-[60]`) | `fixed`, outside the HUD |

HUD base font size: `style={{ fontSize: 'clamp(10px, min(0.95vw, 1.75vh), 17px)' }}` on `.hud` and on the start screen; all HUD sizes are in `em`. Mission panels: `.mx-root { font-size: clamp(11px, min(1.1vw, 1.8vh), 18px); width: min(900px, 94vw); max-height: 94vh }`. Robot bubble: `font 800 15px/1.25 Nunito`, width `15em`.

Global CSS (`src/index.css`) defines the shared HUD kit: `.hud` (Nunito 800, white, no select), `.hud-panel`, `.hud-pill`, `.hud-text`, `.keycap`, `.hud-btn` (hover lift + brightness), `.xp-fill` (0.9 s width transition), `.title-banner` (gold border `#e7b94a`), `.title-gold` (gold gradient text `#fff0a8 → #ffc83d → #f0961c`), `.ribbon`, `.stage-btn`, keyframes `pop-in` (0.22 s), `toast-in` (2.5 s: fade in by 12 %, hold to 88 %, fade out), `prompt-bob`; `.robot-bubble*`; `.avatar-btn`, `.hero-card`, `.swatch`, `.hero-big`. Panel colours: gradient `rgba(26,44,86,.82) → rgba(14,26,56,.86)`, border `rgba(120,190,255,.55)` (blue glassy sci-fi look).

---

## 4. SceneKit — lighting, sky, post-processing (`src/game/SceneKit.tsx`)

Mounted once in `App` (outside the scene component), so scene switches do not reload sky/lights. `Lighting` reads `golden = useUI(s => s.scene === 'final')`.

### 4.1 Lighting
| Item | Normal scenes | Stage 6 `final` (golden hour) |
|---|---|---|
| Fog (`THREE.Fog`) | colour `#c4def2`, near 120, far 400 | colour `#f2d3a6`, near 120, far 400 |
| IBL (drei `<Environment files=HDRI_1K>`) | `environmentIntensity 0.85` | `0.7` |
| Visible sky (`SkyBackground`: `scene.background` = 2k LDR JPG, `colorSpace` sRGB, equirect) | `backgroundIntensity 4` (`SKY_SCALE`, the JPG stores radiance / 4) | same |
| Sky/IBL rotation | `Euler(0, 2.2, 0)` for both `environmentRotation` and `backgroundRotation` | same |
| Sun (`directionalLight`) position | `[22, 32, 14]` | `[26, 22, 12]` (lower sun) |
| Sun intensity / colour | `2.6` / `#fff0d2` | `3.0` / `#ffb25e` |
| Hemisphere light | none | `hemisphereLight` sky `#ffd9a8`, ground `#b9803f`, intensity `0.55` |
| Ambient light | none (image-based lighting only) | none |

HDRI files: `/assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr` (1.4 MB, lighting) and `..._2k.jpg` (190 KB, visible sky only: 8-bit sRGB equirect of the 2k HDRI, made by `scripts/optimize-textures.mjs`: linear radiance / 4 → sRGB, dithered, mozjpeg q95; only 0.2 % of values exceed 4 and clip, the sun disc stays white; drei `Environment` cannot load an LDR JPG correctly (treats it as linear / gain-map), so `SkyBackground` loads it with `useTexture`). Note: drei `Environment` writes its default `backgroundIntensity 1` / `backgroundRotation 0` to the scene on every render, so the lighting `<Environment>` is also given `backgroundIntensity={SKY_SCALE} backgroundRotation={SKY_ROT}`. Poly Haven CC0, "Kloofendal 48d Partly Cloudy (Pure Sky)".

Sun shadow settings (identical for both): `castShadow`, `shadow-mapSize [2048, 2048]`, orthographic frustum `left −26, right 26, top 26, bottom −26, near 1, far 90`, `shadow-bias −0.0004`, `shadow-normalBias 0.05`, `shadow-radius 4`. The light target stays at the origin, so the shadow frustum is a fixed 52 m × 52 m box around the world origin (it does not follow the player; every play area is within ±26 m except the lobby's far scenery, which simply has no shadows).

### 4.2 Post-processing chain (`PostFx`)
```
<EffectComposer multisampling={0}>
  <N8AO aoRadius={1.6} distanceFalloff={1} intensity={1.6} quality="medium" halfRes />
  <Bloom intensity={0.9} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur radius={0.7} />
  <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
  <SMAA />
</EffectComposer>
```
Order matters: AO → bloom → tone map → anti-alias. Because `luminanceThreshold` is 1 and tone mapping happens **after** bloom (renderer is `NoToneMapping`), only HDR-bright surfaces glow: emissive materials with `emissiveIntensity > 1` and `toneMapped={false}` (portal rims, station rings, robot visor/eyes, lamps, stage glows) and colours multiplied above 1 (fireworks, rings). Make anything that should bloom emit above 1.0.

---

## 5. Scene switching and the scene template

### 5.1 `SceneId` and navigation (`src/state/ui.ts`)
```ts
type SceneId = 'lobby'|'academy'|'messages'|'privacy'|'scams'|'browsing'|'final'
```
Mapping stage → scene: 1 academy, 2 messages, 3 privacy, 4 scams, 5 browsing, 6 final (`LobbyScene` PortalInteractable has a nested ternary doing this). Stage → portal in the lobby: portal index = stage id − 1.

`goToScene(scene)` = `transitionTo(() => useUI.setState({ scene, nearby: null }))`.

`transitionTo(cb, ms = 450)` (reusable fade):
1. If already `transitioning`, return (ignored).
2. t = 0: `transitioning = true`, `fade = 1` → the white `FadeOverlay` (`opacity` CSS transition 450 ms ease; overlay catches pointer events while transitioning).
3. t = ms + 60 = **510 ms**: run `cb()` (scene swap happens while the screen is white).
4. t = 510 + 200 = **710 ms**: `fade = 0` (fades back over 450 ms).
5. t = 510 + 200 + ms = **1160 ms**: `transitioning = false` (input unblocked).
Audio: the `portal` SFX plays when `transitioning` flips to true.

`isInputBlocked()` = `modal !== null || transitioning || activeMission !== null || profile.gender === null` (gender null = start screen still showing). Used by movement keys, `E`, and the unlock burst.

### 5.2 What every scene component does (template)
Every `*Scene.tsx` composes, in this order:
1. `usePhPreload(<scene model keys>)` (kicks off GLB preloads, cached by drei `useGLTF`).
2. A `useMemo` camera rig: `createCameraRig()` (`{yaw:0, pitch:0.12}`) and a `useRef<THREE.Group>` for the player.
3. World pieces: `Ground`, `GrassField`, stage-specific structures, trees/bushes/flowers, Poly Haven decor (`PhDecor`, `PhPlanters`, `PhLamp`, `PhBench`).
4. Mission stations (`MissionStation` for the academy; `GroundStation` for stage 2; `PrivacyStation` for stages 3–6) — each registers an interactable and opens its mission.
5. `Robot` + an interactable `'robot'` that cycles the robot's lines; a `useEffect` resets `robotLine 0` / `robotSpeech` when lines change (e.g. missions completed or gender switched).
6. Exit portal (interactable `'exit-portal'`) and "back to lobby" gate (interactable `'lobby-gate'`, `goToScene('lobby')`).
7. `<InteractionSystem/>` (once).
8. `<Player ref rig world/>` and `<CameraController target rig world/>`.

The `World` object (section 9.4) per scene is the contract between data and movement. Per-scene coordinates are documented in the stage specs, but the walk boundaries/spawns are summarised in 9.5 because movement depends on them.

### 5.3 Lobby portal rules (`LobbyScene.tsx`)
- `liveStage(stage, completed)`: `locked = !isStageUnlocked(id, completed)`; symbol: stage 6 → `'star'` if unlocked else `'padlock'`; other stages → `'shield'` if unlocked and the static symbol was `'padlock'`, else the static symbol.
- Portal interactable per stage: id `portal-<stageId>`, position `arcPoint(angle, PORTAL_RADIUS − 0.8)`, radius **3**, label = stage name. On interact: locked → `runtime.shake[stageId] = performance.now()` + toast `Този етап е заключен 🔒`; unlocked but `!built` → toast `Очаквай следващото приключение!` (never happens now: all 6 are built); else `goToScene(...)`.
- Robot interactable: id `robot`, at `ROBOT_POS = (-3.6, −1.0)`, radius **3.2**, label `Робот помощник`; each press advances to the next line (wraps) and writes `robotLine` / `robotSpeech`.
- Robot lines (lobby, `ROBOT_LINES` in `ui.ts`): 
  1. `Избери етап, за да започнеш приключението си!`
  2. `Започни с Академията на паролите. Силните пароли пазят всичко твое!`
  3. `Движи се с W, A, S, D и гледай с мишката. Натисни E до портал или до мен!`
- When `stagesCompleted` includes 6 (game complete) the lobby uses these lines instead: `g('Браво! Завърши всички светове! Ти си Кибер герой!', 'Браво! Завърши всички светове! Ти си Кибер героиня!')` (готов/готова-style pair: герой/героиня), `Можеш да посетиш всеки свят отново, когато поискаш!`, then `ROBOT_LINES[2]`; and `<Fireworks/>` is mounted.
- Lobby portal lamp positions: 5 lamps midway between neighbouring portals + one beyond each end: angles `−40 + step·(i+0.5)` with `step = 80/5 = 16°` for i = 0..4, plus `−40 − 8 = −48°` and `+48°`, placed at `arcPoint(a, PORTAL_RADIUS + 0.2)` on `TERRACE_Y` (0.28); front flank street lamps (`PhLamp`) at `(−13.2, 0, 4)` and `(13.2, 0, 4)`; benches from `BENCHES`.

---

## 6. State stores

All three stores are `zustand` v5 `create<...>()(...)` hooks; non-React code reads with `useX.getState()` and writes with `useX.setState` / exported action functions.

### 6.1 Progress (`src/state/progress.ts`)

Constants: `PROGRESS_KEY = 'cyberquest.progress.v1'`, `XP_PER_LEVEL = 300`, `MISSION_XP = 100`, `MISSION_COINS = 25`, `STAGE_COUNT = 6`, `MISSION_COUNT = 19`.

```ts
interface Progress {
  v: 1
  xp: number; coins: number; gems: number; level: number
  stagesUnlocked: number[]      // informational; gating uses stagesCompleted
  stagesCompleted: number[]
  missions: Record<number, boolean>   // keys 1..19
}
```
`defaultProgress()`: xp 0, coins 0, gems 0, level 1, `stagesUnlocked [1]`, `stagesCompleted []`, `missions {1..19: false}`.

`STAGE_MISSIONS` (explicit, ids are not contiguous):
| Stage | Mission ids |
|---|---|
| 1 | 1, 2, 3, 10 |
| 2 | 4, 5, 6 |
| 3 | 7, 8, 9 |
| 4 | 11, 12, 13 |
| 5 | 14, 15, 16 |
| 6 | 17, 18, 19 |

Helpers: `stageOfMission(id)` (0 if unknown), `missionsOfStage(stage)` (`[]` if unknown), `levelForXP(xp) = 1 + floor(xp / 300)`.

Actions:
- `addXP(n)`: `xp += n`, `level = levelForXP(xp)` (unused by missions; exists for completeness).
- `completeMission(id, perfect): boolean` = `next = applyCompletion(get(), id, perfect)`; if `next` is `null` return `false`, else `set(next)` and return `true`.
- `applyCompletion(s: Progress, id, perfect): Partial<Progress> | null` (exported pure function, also used by the showcase demo seed and the unit tests):
  1. If `id` not in `s.missions` or `s.missions[id]` already true → return `null` (no rewards, no state change). **Rewards are first-completion only.**
  2. Else the patch sets `missions[id] = true`, `xp += 100`, `level = levelForXP(xp)`, `coins += 25`, `gems += perfect ? 1 : 0`.
  3. Let `stage = stageOfMission(id)`. If every mission of that stage is now true, the patch also sets `stagesCompleted = sorted unique(stagesCompleted ∪ {stage})` and `stagesUnlocked = sorted unique(stagesUnlocked ∪ {stage + 1})`.
  4. Return the patch.
- `resetProgress()`: `set(defaultProgress())` (does not touch profile, audio settings, nickname).

Budget facts: 19 missions × 100 = 1900 XP (→ level 7), 475 coins, max 19 gems. HUD shows `xp % 300 / 300` as the bar and the text `{xp%300} / 300 XP`.

⚠ Quirk: completing stage 6 adds `7` to the in-memory `stagesUnlocked`; it is filtered out on the next load by `stageList` (accepts 1..6). Harmless because gating never reads `stagesUnlocked`.

**Unlocking rule used everywhere** (both functions in `data/stages.ts`, section 7):
- Lobby portals: `isStageUnlocked(id, stagesCompleted, open = SHOWCASE) = open || id === 1 || stagesCompleted.includes(id − 1)`.
- Stage exit portals, the final victory portal and the exit-portal mark on each stage minimap: `isStageCleared(stage, stagesCompleted, open = SHOWCASE) = open || stagesCompleted.includes(stage)`.

`SHOWCASE` (from `src/showcase/boot.ts`) is `false` in normal play, so both reduce to the plain progress checks; with `?showcase=1` every portal is open. Callers never pass `open`; the unit tests do.

Completed stages are never revoked, so players who finished stage 1 before mission 10 existed keep it completed and mission 10 is a bonus (`MissionHost` computes `stageWasDone` to suppress a second celebration).

Parse / migration (`parseProgress(raw: string | null)`): any failure returns defaults. Accepts only `o.v === 1`. `num(x, fb)` = finite number ≥ 0 floored, else fallback. `level` is **recomputed** from `xp`. `stagesUnlocked`/`stagesCompleted` are filtered to unique integers in 1..6, sorted; stage 1 is forced into `stagesUnlocked`. `missions` is rebuilt for ids 1..`MISSION_COUNT` with `m[id] === true` (so adding mission ids later is backwards compatible; unknown keys dropped). `load()` wraps `localStorage.getItem` in try/catch → defaults.

Persistence: `useProgress.subscribe(...)` writes the data-only fields as JSON to `PROGRESS_KEY` on **every** state change; storage errors are swallowed (game continues in memory).

### 6.2 UI store (`src/state/ui.ts`)
```ts
type MissionId = 1|2|…|19
type ModalId = 'settings' | 'confirmReset' | 'hero' | null
interface Toast { id: number; text: string }
interface UIState {
  scene: SceneId                       // 'lobby'
  modal: ModalId                       // null
  soundOn: boolean                     // true — UNUSED (audio uses audio/settings.ts)
  toasts: Toast[]                      // []
  nearby: { id: string; label: string } | null   // interactable in range
  robotSpeech: string                  // ROBOT_LINES[0]
  robotLine: number                    // 0
  fade: number                         // 0..1 white overlay target
  transitioning: boolean               // false
  activeMission: MissionId | null      // null
  scrollsFound: number[]               // stage 2 / M4: indices (0..3) collected this session
  sceneNonce: number                   // 0 — part of the scene's React key (section 3.2); bumping it remounts the scene
                                       //     (the player respawns). Only the showcase autopilot bumps it; never changes in normal play
}
```
Actions/helpers (module-level functions):
| Function | Behaviour |
|---|---|
| `openModal(m)` / `closeModal()` | set / clear `modal` |
| `isInputBlocked()` | see 5.1 |
| `openMission(id)` / `closeMission()` | set / clear `activeMission` |
| `SCROLL_COUNT = 4`, `collectScroll(i)` | append `i` to `scrollsFound` if absent |
| `resetScrolls()` | clear (defined but **never called**; `scrollsFound` lives for the page session, survives scene changes and progress reset) |
| `goToScene(scene)` | fade transition + `nearby = null` |
| `transitionTo(cb, ms = 450)` | section 5.1 |
| `showToast(text, ms = 2500)` | id = ++counter; `toasts = [...toasts.slice(-2), {id,text}]` (max 3 visible, newest last); `setTimeout(ms)` removes it by id. |
| `nextRobotLine()` | cycles `ROBOT_LINES`; defined but unused (scenes implement their own cycling) |
| `ROBOT_LINES` | the 3 lobby lines (section 5.3) |

Toast rendering (`Hud.tsx`): container `absolute left-1/2 top-[24%] -translate-x-1/2`, column, `gap 0.5em`; each toast `.anim-toast .hud-panel`, `white-space: nowrap`, `padding 0.7em 1.6em`, font `1.3em` weight 900. The CSS animation always lasts 2.5 s (a longer `ms` such as 3200 only delays DOM removal; the element is already invisible).

All global toasts and their triggers (Bulgarian, verbatim):
| Text | Trigger |
|---|---|
| `Този етап е заключен 🔒` | lobby portal locked |
| `Очаквай следващото приключение!` | lobby portal for an unbuilt stage (dead path, all stages are built today) |
| `Порталът е отворен!` | `UnlockBurst` (academy exit portal) when stage 1 becomes completed, shown once input is unblocked |
| `Завърши мисиите в Академията, за да отключиш портала!` | academy exit portal while stage 1 not complete |
| `Завърши трите мисии, за да отключиш портала!` | exit portals of stages 2–5 while incomplete |
| `Намери още {N} съобщения в града!` | stage 2 notice board with fewer than 4 scrolls and M4 not done (N = 4 − found); never in showcase mode, where the board always opens M4 |
| `Намери съобщение! ({n}/4)` | each scroll collected |
| `Всички са намерени! Отиди до дъската за обяви.` (3200 ms) | the 4th scroll |
| `Прогресът е нулиран` | after confirming reset |
| `Скоро!` | HUD bottom-right placeholder buttons (Инвентар / Постижения / Карта) |

Exit portals of stages 1–5 all use `isStageCleared(stage, stagesCompleted)` (section 6.1; in normal play `stagesCompleted.includes(stage)`, never revoked) for the visuals, the toast and the minimap, and when the stage is completed they **teleport** to the next stage with `goToScene(next)` (academy→messages, messages→privacy, privacy→scams, scams→browsing, browsing→final). The locked toast is unchanged. Each exit portal's sign names the next stage (`Към: <stage name>`, e.g. `Към: Свят на съобщенията`) and uses the next stage's colour.

### 6.3 Profile store (`src/state/profile.ts`)
- `PROFILE_KEY = 'cyberquest.profile.v1'`, stored JSON `{ gender: 'boy'|'girl'|null, colors: HeroColors }`.
- `type Gender = 'boy' | 'girl'`; `HeroColors { hoodie, hair, skin, shoes }` (hex strings).
- `DEFAULT_COLORS`: boy `{ hoodie '#2f6bff', hair '#6b3b1c', skin '#f2b98f', shoes '#1f4fe0' }`; girl `{ hoodie '#7c4dff', hair '#94622f', skin '#f2b98f', shoes '#7c4dff' }`.
- `SWATCHES` (picker choices):
  - hoodie (8): `#2f6bff #7c4dff #ff5fa2 #ef4444 #ff8a1f #ffc83d #22c55e #14b8a6`
  - hair (7): `#4a2a14 #6b3b1c #94622f #e0b552 #1d1a1f #c2501c #8b5cf6`
  - skin (5): `#fbd9bd #f2b98f #d99a6c #a86b43 #6e4228`
  - shoes (7): `#1f4fe0 #7c4dff #ef4444 #ff8a1f #22c55e #2d3138 #ff5fa2`
- Load: parse JSON; `gender` valid only if `'boy'|'girl'` else `null`; each colour must match `/^#[0-9a-f]{6}$/i` else falls back to the default of that gender (boy defaults if gender null). No saved value → `{gender: null, colors: DEFAULT_COLORS.boy}`.
- `gender === null` means the entry screen is shown and all game input is blocked.
- Actions: `setGender(g)` (colours via `colorsForSwitch`, then save), `setColor(k, v)`, `setColors(c)`; each saves the full `{gender, colors}`.
- `colorsForSwitch(colors, from, to)`: if the current colours equal the untouched defaults of `from` (`from ?? 'boy'`), switch to `DEFAULT_COLORS[to]`; customised colours are kept.
- **Gendered text:** `g(m, f)` (non-hook; reads `useProfile.getState()`) returns `f` only when `gender === 'girl'`, otherwise `m` (also for "no choice yet"). `useG()` is the hook version (`useProfile(s => s.gender === 'girl')`) so components re-render on a switch. Scenes that precompute robot lines `useMemo` them with `gender` in the dependency list so lines refresh live. All strings below that exist in two forms are written as `masculine / feminine`.

Examples of pairs used in architecture-level UI: `Сигурен ли си?` / `Сигурна ли си?` (reset modal title); `Вече си я завършил — само за упражнение!` / `Вече си я завършила — само за упражнение!`; `Ти си истински Кибер герой!` / `Ти си истинска Кибер героиня!`; `6/6 — Ти си Кибер герой! 🏆` / `6/6 — Ти си Кибер героиня! 🏆`; academy greeting `Здравей! Готов ли си …` / `Готова ли си …`.

### 6.4 Audio settings store (`src/audio/settings.ts`)
`AUDIO_KEY = 'cyberquest.audio.v1'`; `{ musicOn: true, musicVolume: 0.7, sfxOn: true, sfxVolume: 0.7 }` defaults; volumes clamped 0..1; saved on every change; `setAudio(patch)`.

### 6.5 Runtime (non-React) state (`src/game/runtime.ts`)
```ts
runtime = { player: { x:0, z:0, heading: Math.PI }, cameraYaw: 0, shake: {} as Record<number, number> }
```
Mutable per-frame data shared between 3D and DOM without re-renders: `Player` writes `runtime.player` every frame (and once in `useLayoutEffect` when the world changes: set to the spawn); `Minimap`, `Robot`, NPCs, `InteractionSystem` read it. `runtime.cameraYaw` = the current camera-rig yaw, written by `CameraController` every frame (section 9.3); only the showcase autopilot reads it, to steer the virtual joystick relative to the camera. `runtime.shake[stageId]` = `performance.now()` timestamp of the last rejected locked-portal interaction; `Portal` shakes the padlock for 0.6 s (sin(age·55)·0.09 x-offset, sin(age·45)·0.12 z-rotation, red flash).

---

## 7. Stages data (`src/data/stages.ts`)
```ts
type StageSymbol = 'shield' | 'padlock' | 'star' | 'arrow'
interface Stage { id; name; color; symbol; locked; built }
function isStageUnlocked(id: number, stagesCompleted: number[], open: boolean = SHOWCASE)    // open || id === 1 || stagesCompleted.includes(id - 1)
function isStageCleared(stage: number, stagesCompleted: number[], open: boolean = SHOWCASE)  // open || stagesCompleted.includes(stage)
```
`stages.ts` imports `SHOWCASE` from `../showcase/boot`. The rule and its callers are in section 6.1.

| id | name (Bulgarian, verbatim) | colour | static symbol | locked (default) | built |
|---|---|---|---|---|---|
| 1 | Академия на паролите | `#2b8cff` | shield | false | true |
| 2 | Свят на съобщенията | `#a855f7` | padlock | true | true |
| 3 | Свят на личните данни | `#3ddc4a` | padlock | true | true |
| 4 | Свят на измамите | `#ff8a1f` | padlock | true | true |
| 5 | Свят на безопасното сърфиране | `#dfe8f5` | padlock | true | true |
| 6 | Финално предизвикателство | `#ffc83d` | star | true | true |

`locked` is only the default; the live state is derived (`isStageUnlocked`, section 6.1). The lobby uses the stage `name` as the portal sign text, and `colour` for glow/doorway tint; `symbol` is the emblem in the doorway (padlock when locked, shield for stage 1, star for 6 when unlocked, arrow for the "back to lobby" gates).

Auxiliary `Stage` objects built locally: academy `LOBBY_STAGE = {id:0, name:'Обратно към лобито', color:'#35d0c0', symbol:'arrow', locked:false, built:true}`; `NEXT_STAGE = {id:2, name:'Към: Свят на съобщенията', color:'#a855f7', symbol:'padlock', locked:true, built:false}` (exit portal, `badge="2"`; unlocked → `'star'`; E → `goToScene('messages')`); final scene `VICTORY_STAGE = {id:6, name:'Победа! Към лобито', color:'#ffc83d', symbol:'star', locked:false, built:true}`.

HUD title banner / ribbon per scene (`Hud.tsx`, verbatim):
| Scene | Title | Ribbon |
|---|---|---|
| lobby | `Cyber Quest` | `Избери етап, за да започнеш!` (or, when stage 6 completed: `6/6 — Ти си Кибер герой! 🏆` / `…героиня! 🏆`) |
| academy | `Академия на паролите` | `Етап 1: Сигурни пароли` |
| messages | `Свят на съобщенията` | `Етап 2: Безопасни съобщения` |
| privacy | `Свят на личните данни` | `Етап 3: Пази личните си данни` |
| scams | `Свят на измамите` | `Етап 4: Не се хващай на измами` |
| browsing | `Свят на безопасното сърфиране` | `Етап 5: Сърфирай безопасно` |
| final | `Финално предизвикателство` | `Етап 6: Победи Глич` |
Lobby only: a pill under the ribbon `Етапи: {unlockedCount}/6 отключени` (count = stages for which `isStageUnlocked` is true).

Mission card (top-left, stage scenes only; `MissionCard`): title/text per stage —
1 `Етап 1: Сигурни пароли` / `Научи как да създаваш силни пароли и да ги пазиш!`;
2 `Етап 2: Безопасни съобщения` / `Разпознай измамните съобщения и пази се от непознати!`;
3 `Етап 3: Пази личните си данни` / `Научи кои данни са лични и как да ги пазиш!`;
4 `Етап 4: Не се хващай на измами` / `Разпознай измамите в игрите и в интернет!`;
5 `Етап 5: Сърфирай безопасно` / `Научи как да търсиш, да проверяваш и кога да повикаш помощ!`;
6 `Етап 6: Победи Глич` / `Покажи всичко, което научи, и победи Глич!`.
Then `Мисии: {done}/{count}` (`#8fe6ff`); in stage 2 while M4 is not done an extra line `Съобщения: {found}/4` (`#ffd75a`). Card width `24em`, a gold circular "!" badge.

---

## 8. HUD shell (`src/ui/Hud.tsx` and siblings)

Layout (all `absolute` inside `.hud`, em-based):
| Element | Position |
|---|---|
| XP panel (avatar button + `Ниво {level}` pill + XP bar `14.5em` wide, text `{n} / 300 XP`) | left 1.6em, top 1.2em |
| Mission card | left 1.6em, top 8em (stage scenes only) |
| Title banner + ribbon | top 0.9em, horizontally centred |
| Coins pill + gems pill + settings gear button (3.2em round, `aria-label="Настройки"`) + Minimap (120 css px circle, shows 21 m from centre to edge, redraws ~12 Hz from `runtime`) | right 1.6em, top 1.2em |
| Controls panel (keycaps `W A S D` → `Движение`, mouse icon → `Гледай`, keycap `E` → `Взаимодействай`) | left 1.4em, bottom 1.4em |
| Three decorative buttons `Инвентар` (backpack icon) / `Постижения` (trophy) / `Карта` (world_map), each 6.2em × 6em; click → toast `Скоро!` | right 1.4em, bottom 1.4em |
| Interact prompt | bottom 17 %, centred |
| Toasts | top 24 %, centred |
| `MissionHost` | full overlay |
| Modals | full overlay |
| Fade overlay | full overlay |

Icons are PNGs at `/assets/icons/<name>.png`; the avatar is an SVG portrait (`Avatar.tsx`, boy and girl versions with live colours).

Interact prompt (`InteractPrompt`): shown only when `nearby` is set and no modal/transition/mission is active. Text: `Натисни` `[E]` `, за да взаимодействаш`, and below it the interactable's `label` in `#ffd75a`. On touch devices (`matchMedia('(pointer: coarse)').matches`, evaluated once) an extra round `E` button (5em, `aria-label="Взаимодействай"`, at `bottom 8.6em; right 1.2em`) calls `triggerInteract()`. There is **no** touch joystick or look control (open backlog item); touch dragging does orbit the camera because the camera uses pointer events.

Escape closes any open modal (Hud keydown listener).

### 8.1 Modals (`Modals.tsx`)
- `Backdrop({title, wide})`: full-screen `z-40` dim (`rgba(4,10,30,.55)`), clicking the dim area (pointerdown on the backdrop itself) calls `closeModal()`; dialog width `26em` (or `52em` wide), `max-width 92vw`, title in `.title-gold` 1.9em.
- `Btn({tone: 'blue'|'red'|'ghost', autoFocus})`: full-width pill buttons; blue `#5cc4ff→#2a7df0`, red `#ff8a7a→#e0443a`, ghost translucent navy.
- **Settings** (`Настройки`): two rows `Музика` and `Звуци` (toggle switch + volume slider 0–100 step 5, disabled when off, slider aria-label `{label}: сила на звука`, a `tap` sound on slider release), red button `Нулирай прогреса`, blue autofocus button `Затвори`.
- **Confirm reset** (title `Сигурен ли си?` / `Сигурна ли си?`): text `Целият ти прогрес (точки, монети и мисии) ще бъде изтрит.`; buttons `Да, нулирай` (red: `resetProgress()`, close, toast `Прогресът е нулиран`) and `Отказ` (ghost, autofocus, returns to the settings modal).
- **Hero modal** (title `Смени героя`, wide): `HeroCustomizer` (two cards Момче / Момиче, large rotatable 3D preview, swatch rows `Суитшърт` (8) / `Коса` (7) / `Кожа` (5) / `Обувки` (7), button `🎲 Изненадай ме`) + button `Готово`. Picking a card switches the hero immediately; ArrowLeft = boy, ArrowRight = girl, Enter/NumpadEnter = confirm (`useHeroKeys`). (Details of the customizer belong to the character spec.)

### 8.2 Start screen (`StartScreen.tsx`)
Rendered while `profile.gender === null`. Full-screen `z-[60]`, `rgba(4,10,30,.6)` + `backdrop-blur-md`, blurring the live lobby behind. Content: gold title banner `Cyber Quest` (3em) with the shield icon, ribbon `Избери своя герой!`, `HeroCustomizer` (default selection boy), button `Започни!` (autofocus; calls `setGender(sel)`), hint `← → избери · Enter започни`. Double-clicking the preview also starts. Switching card applies `colorsForSwitch` to the current colours immediately. Sounds: `tap` on card change, `interact` on start.

### 8.3 Mission host (`src/ui/missions/MissionHost.tsx`)
- Renders nothing when `activeMission === null`. Otherwise `<div className="mx-backdrop"><Panel key={id} id={id}/></div>` (z 20; panel `role="dialog" aria-modal`).
- `BODIES: Record<MissionId, (p: MissionProps) => ReactNode>` maps ids 1..19 to `Mission1..Mission19`. `MissionProps = { onFinish: (perfect: boolean) => void }`. Missions are self-contained components with local state; the host only knows "finished, perfect or not".
- `Panel` state: `result: MissionResult | null`, `cert: boolean`. On `onFinish(perfect)`: `stageWasDone = stagesCompleted.includes(stage)` (read **before** completing); `first = completeMission(id, perfect)`; `allDone = first && !stageWasDone && every mission of the stage is done`; `setResult({perfect, first, allDone, stage})`. Then render: certificate screen (`CertificateScreen onClose=closeMission`) if `cert`, else `ResultScreen` if `result`, else the mission `Body`.
- Closing: `Escape` or `KeyX` while a mission is open → `closeMission()` (progress is not saved for an unfinished mission; closing the result screen via `Продължи` also closes).
- A `MutationObserver` (`watchMissionFeedback`, section 17.3) is attached to `.mx-root` while a mission is open so every mission gets correct/wrong sounds from shared CSS classes.

### 8.4 Shared mission widgets (`shared.tsx`) — interface contract
`icon(n) = /assets/icons/<n>.png`; `useKeys(handler)` (window keydown, ignores `repeat` and any Shift/Ctrl/Meta/Alt); `MissionHeader({img, title, sub?, extra?})` (close button `✕`, aria-label `Затвори`, calls `closeMission`); `Dots({total, current, results})` (aria-label `Въпрос {n} от {total}`; classes `mx-dot-ok/-bad/-now`); `RobotTip` (robot icon + bubble); `AnswerButton({color:'red'|'blue'|'green', badge?, badgeColor?, big?, state:'idle'|'correct'|'wrong'|'dim', disabled?, onClick, hint?, showcasePick?, showcaseWrong?})` (correct shows ✔; the two `showcase*` props are described below); `Confetti({big?})` (46 pieces, or 130 when `big`; colours `#ff5a5a #ffd75a #4fd35f #4b9bff #b777ff #ff9a3c`); `MissionResult { perfect, first, allDone, stage }`.

**Showcase markers** (for the autopilot, section 18.1). `AnswerButton` renders `data-showcase-pick=""` on its `<button>` when `SHOWCASE && showcasePick`, and `data-showcase-wrong=""` when `SHOWCASE && showcaseWrong`. In normal play neither attribute is rendered, whatever the props say. The autopilot clicks the enabled `.mx-root [data-showcase-pick]` button (correct answer) and, in the two mistake beats, the enabled `.mx-root [data-showcase-wrong]` button. The four featured missions set the props:
| Mission | `showcasePick` (the answer the autopilot picks) | `showcaseWrong` |
|---|---|---|
| M5 `Mission5.tsx` | the correct decision for the open mail: `(c === 'trash') === mail.fake` | the other decision: `(c === 'trash') !== mail.fake` |
| M7 `Mission7.tsx` | the button matching the card: `Мога да споделя 😊` when `card.secret === false`, `🧰 Пази в тайна 🔒` when `card.secret === true` | — |
| M12 `Mission12.tsx` | `Отказвам` (choice 1) for a scam offer, `Приемам` (choice 0) for the fair offer: `c === (o.scam ? 1 : 0)` | every choice that is not good: `!isGood(o, c)` (`Приемам` for a scam, `Отказвам` for the fair offer) |
| M19 `Mission19.tsx` | the safe shield (data option 0): `o === 0` | — |

M5 also marks inbox rows: each mail row button (`.mx-mail`) gets `data-showcase-fake=""` when `SHOWCASE && m.fake`, so the phishing mistake beat can open a fake mail. No other mission markup changed.

**ResultScreen** (verbatim):
- Title `Браво!`; three stars (`star` icon; 3 lit if `perfect`, else 2, dim ones class `mx-star-off`); confetti if perfect.
- If `first`: reward chips `+100 XP`, coin icon `+25`, and if perfect gem icon `+1`; if `first && !perfect`: note `Без грешки ще получиш и скъпоценен камък!`.
- If not first: note `Вече си я завършил — само за упражнение!` / `Вече си я завършила — само за упражнение!`.
- Buttons: `Продължи` (also Enter) and, on mission 19 once stage 6 is complete, `🏆 Сертификат`.
- Coin jingle (`coin` SFX) 250 ms after the screen appears when `first`.
- Pressing `Продължи` when `allDone` first shows the **stage celebration** (trophy icon, confetti, `fanfare` SFX) and the next press closes. Celebration texts (title / subtitle): 
  1 `Завърши Академията на паролите!` / `Етап 2 е отключен!`;
  2 `Завърши Света на съобщенията!` / `Етап 3 е отключен!`;
  3 `Завърши Света на личните данни!` / `Етап 4 е отключен!`;
  4 `Завърши Света на измамите!` / `Етап 5 е отключен!`;
  5 `Завърши Света на безопасното сърфиране!` / `Етап 6 е отключен!`;
  6 `Победи Глич! Завърши всички светове! 🏆` / `Ти си истински Кибер герой!` / `Ти си истинска Кибер героиня!`.
  Stage 6 celebration with an `onCertificate` handler shows buttons `Към сертификата` (gold) and `Продължи`.

---

## 9. Player, camera and collision

### 9.1 Player (`src/game/Player.tsx`)
Props: `rig: CameraRig`, `world: World`, forwarded `ref` to the root `THREE.Group`. The root is placed at `[spawn.x, 0.1, spawn.z]`; heading starts at `world.spawn.heading` (π = facing −Z). The kid (≈1.4 m tall, local +Z forward) is the `Character` component driven by a `CharacterRig` (refs for body, legs, arms and two animation scalars `walkT`, `walkAmt`).

Constants: `SPEED = 4.6` m/s, `PLAYER_RADIUS = 0.35` m.

Keys (by `KeyboardEvent.code`): `KeyW`/`ArrowUp` forward; `KeyS`/`ArrowDown` back; `KeyA`/`ArrowLeft` left; `KeyD`/`ArrowRight` right. keydown is ignored if `isInputBlocked()` (the key is not registered) and calls `preventDefault()` on handled keys; keyup always clears; `window blur` clears all four flags.

**Input system (touch + keyboard), `src/state/input.ts` (zustand `useInput`).** `mode: 'auto' | 'keyboard' | 'touch'` (persisted in `localStorage['cyberquest.input.v1']`, default `auto`), `autoTouch` and the derived `touchActive`. `touchActive = mode==='touch' ? true : mode==='keyboard' ? false : autoTouch`. `autoTouch` starts as `matchMedia('(any-pointer: coarse)').matches`; capture-phase window listeners then update it: `pointerdown` with `pointerType 'touch'` → true, `'mouse'` → false, `keydown` of a movement key (WASD, arrows, E) → false (touchscreen laptops, tablets with keyboards). Screen size is never used for detection. `useInput.getState().joy = {x, y}` (−1..1, `y > 0` = forward) is mutated in place by the joystick (no store `set`, no re-render) and read by `Player` each frame. The module also toggles the class `touch-ui` on `<html>` (used by CSS for finger-sized targets) and calls `preventDefault` on `gesturestart/gesturechange/contextmenu` while touch is active.

Per frame (`useFrame(_, rawDt)`):
1. `dt = min(rawDt, 0.05)` (clamp so a slow frame never teleports the player).
2. `k = isInputBlocked() ? all false : keys`. `fwd = f − b`, `side = r − l`; unless input is blocked, the joystick is added: `fwd += joy.y`, `side += joy.x`; `mag = min(1, hypot(fwd, side))` (1 for keys, analog for the stick).
3. Camera-relative direction with `sy = sin(rig.yaw)`, `cy = cos(rig.yaw)`: `dx = −sy·fwd + cy·side`, `dz = −cy·fwd − sy·side`; `len = hypot(dx,dz)`; moving if `len > 0.001`; normalised (diagonals are not faster).
4. If moving: `position += dir · SPEED · mag · dt` (speed scales with the stick magnitude), then collision: `world.clamp(p, PLAYER_RADIUS·0.5)` (margin 0.175), then for every obstacle circle `o`: if `dist(p, o) < o.r + PLAYER_RADIUS` (and dist > 1e-4) push the player out radially to exactly `o.r + 0.35`. (Circles are processed in list order, single pass; no sliding logic beyond the radial push, which naturally slides.)
5. Heading smoothing when moving: `target = atan2(dx, dz)`; `heading += shortestAngle(heading, target) · (1 − exp(−12·dt))`. `root.rotation.y = heading` every frame (also when idle).
6. Ground follow: `root.y += (world.groundHeight(x,z) − root.y) · (1 − exp(−16·dt))` (steps up onto terraces smoothly).
7. Writes `runtime.player.{x,z,heading}`.
8. Walk animation: `walkAmt += ((moving?1:0) − walkAmt)·(1 − exp(−10 dt))`; if moving `walkT += dt·11`; `swing = sin(walkT)·0.7·walkAmt`; legL.rotX = swing, legR = −swing, armL = −swing·0.9, armR = swing·0.9; body bob `y = |sin(walkT)|·0.06·walkAmt`; body roll `z = sin(walkT)·0.05·walkAmt`.
9. Footsteps: while moving, `stepClock += dt`; when ≥ 0.4 s play SFX `step` and reset; when not moving set `stepClock = 0.25` so the first step sounds ~0.15 s after starting to walk.

`shortestAngle(from, to)` (`math.ts`): `d = (to − from) % 2π`; wrap into (−π, π].

### 9.2 Camera rig (`cameraRig.ts`)
`CameraRig { yaw: number; pitch: number }`; `createCameraRig() = { yaw: 0, pitch: 0.12 }`. Created per scene mount (`useMemo`), so the view resets to behind the player on each scene entry. Written by `CameraController` (mouse), read by `Player` (movement direction).

### 9.3 CameraController (`CameraController.tsx`)
Third-person follow camera.
- Constants: `DISTANCE = 5.6`, `CAM_BASE_HEIGHT = 1.8` (height above the player's feet at pitch 0), `LOOK_HEIGHT = 2.5` (look-at point above the feet — above the head so the kid sits low in the frame), `MIN_PITCH = 0.02`, `MAX_PITCH = 0.9`.
- Touch: one finger on the canvas orbits like the mouse but uses `clientX/Y` deltas with `yaw −= dx · 0.0075`, `pitch += dy · 0.0055` (same clamp). The drag tracks a single `pointerId`, so a second finger (the joystick lives in its own DOM zone) never interferes; the canvas has `touch-action: none`.
- Orbit input on `gl.domElement`: pointer events, **left button only** (`button === 0`); `pointerdown` sets dragging, `setPointerCapture`, cursor `grabbing`; `pointerup`/`pointercancel` release, cursor `grab` (the default cursor over the canvas is `grab`). While dragging, `pointermove`: `yaw −= movementX · 0.0055`; `pitch = clamp(pitch + movementY · 0.004, 0.02, 0.9)` (dragging down raises the camera / looks down more). The mouse is **not** pointer-locked; look only happens while the button is held. (REFINE_SPEC says "mouse rotates the camera"; implemented as drag-to-orbit.)
- Per frame (`dt` clamped to 0.05): first `runtime.cameraYaw = rig.yaw` (section 6.5; read only by the showcase autopilot); then `cp = cos(pitch)`; `desired = (p.x + sin(yaw)·cp·5.6, p.y + 1.8 + sin(pitch)·5.6, p.z + cos(yaw)·cp·5.6)` where `p` = player position; then `world.clampCamera(desired)` (x/z only). `lookTarget = (p.x, p.y + 2.5, p.z)`.
- First frame after mount: snap `camera.position = desired`, `look = lookTarget`. Afterwards: `camera.position.lerp(desired, 1 − exp(−9·dt))`; `look.lerp(lookTarget, 1 − exp(−14·dt))`; `camera.lookAt(look)`.
- At yaw 0 the camera sits behind the player at +Z (player faces −Z toward the content). Initial default view: camera ≈ 5.6 m behind and ≈ 2.5 m above the feet looking slightly down (pitch 0.12 rad).

### 9.4 `World` contract (`src/data/layout.ts`)
```ts
interface Circle { x: number; z: number; r: number }
interface World {
  spawn: { x: number; z: number; heading: number }
  obstacles: Circle[]                       // static circular colliders (trees, props, building footprints approximated by rows of circles)
  clamp(p: {x,z}, margin: number): {x,z}    // keep a position walkable (mutates and returns p)
  groundHeight(x: number, z: number): number
  clampCamera(v: {x,z}): void               // keep the camera inside the scene (mutates)
}
```
Each scene exports one `World` (`lobbyWorld`, `academyWorld`, `messagesWorld`, `privacyWorld`, `scamsWorld`, `browsingWorld`, `finalWorld`). Obstacle lists are built from the same constants used to place the visuals (trees, lamps, benches, banners, bushes, decor with per-model radii: barrel 0.5, crateA/B 0.6, chest 0.75, pottedPlant 0.55, clayPot 0.4, lantern 0.3, firePit 0.85, planter 0.9, scaled by item scale; typical radii: lamp/post 0.3–0.35, tree 0.45, bush 0.7–0.9·scale, bench 1.0–1.2).

### 9.5 Per-scene walking rules
All stage scenes except the lobby and the browsing harbour use a plain axis-aligned rectangle: `x ∈ [−WALK.x + margin, WALK.x − margin]`, `z ∈ [WALK.zMin + margin, WALK.zMax − margin]`, ground height constant.

| Scene | spawn (x, z) | heading | WALK half-width x | zMin … zMax | groundHeight | camera clamp x ∈ | camera clamp z ∈ |
|---|---|---|---|---|---|---|---|
| lobby | (0, 0) | π | circular, radius 15.6 (see below) | | plaza 0.1 / steps (below) | disc radius `WALL_RADIUS − 1.2 = 17.2` | |
| academy | (0, 5.5) | π | 13.0 | −11.4 … 10.2 | `COURT_Y = 0.1` | ±13.2 | −11.8 … 10.4 |
| messages | (0, 10.2) | π | 19.4 | −16.9 … 14.4 | 0 | ±20.6 | −17.6 … 14.9 |
| privacy | (0, 12.5) | π | 19.9 | −17.0 … 17.2 | 0 | ±21.0 | −18.0 … 17.3 |
| scams | (0, 12.5) | π | 21.2 | −17.0 … 17.0 | 0 | ±22.4 | −18.4 … 18.3 |
| browsing | (0, 12.5) | π | 21.2 | −14.4 … 17.0 (+ pier, below) | 0 | ±24 | −27 … 19 |
| final | (0, 12.5) (`SPAWN_F`) | π | 20.9 | −16.6 … 17.0 | 0 | ±21.4 | −17.4 … 17.8 |

**Lobby** (`layout.ts`): constants `PLAZA_RADIUS 12`, `TERRACE_RADIUS 17.9`, `PORTAL_RADIUS 17`, `WALL_RADIUS 18.4`, `PORTAL_SPAN_DEG 40`, `WALK_RADIUS 15.6`, `PORTAL_POCKET_MIN_Z 1.2`, `PORTAL_POCKET_HALF_W 1.0`. Portal angles (6): `−40 + i·16` → −40, −24, −8, 8, 24, 40 degrees (0 = straight ahead −Z). `arcPoint(deg, r) = { x: sin(a)·r, z: −cos(a)·r, rotY: −a }` (rotY makes local +Z face the plaza centre). `clampWalkable(p, margin)`: `maxR = 15.6 − margin`; if `hypot(p) ≤ maxR` return; else for each portal compute local coords (`lz` toward the plaza centre = `(−c.x·dx − c.z·dz)/17`, `lx` across the doorway = `(c.z·dx − c.x·dz)/17`); if `|lx| ≤ 1.0 && 0 < lz < 4`, the player is in that doorway's "pocket": `lz = max(lz, 1.2)` by moving along the inward direction, and return (so you can step up to 1.2 m from the portal centre, but arches/wall stay blocked); otherwise scale `p` radially to `maxR`. `groundHeight(x,z)`: `r = hypot`; `r < 15.6 → 0.1`; else `ang = |atan2(x, −z)|` in degrees; if `ang ≤ 86`: `r < 16.15 → 0.19` else `0.28` (portal terrace = `TERRACE_Y 0.28`); else `0.1`. Lobby obstacles: decor obstacles (`LOBBY_DECOR_OBSTACLES`), benches `(−9.2, 2.5, r1.2)`, `(9.2, 2.5, r1.2)`, two lamp posts at `(±13.2, 4, r 0.35)`, and bushes (`BUSHES` list, `r = 0.9·scale`, only those within `WALK_RADIUS + 2` of the origin).

**Browsing harbour** (`browsingWorld.clamp`): x clamped to ±(21.2 − margin); `z = min(z, zMax − margin)`; if `z < zMin + margin` (the sea edge): when `|x| ≤ PIER.walkHalf (1.45)` the player may continue onto the pier up to `z ≥ PIER.z1 + 0.4 + margin` where `PIER = { x:0, halfW:1.7, walkHalf:1.45, z0:−13.0, z1:−25.6 }`; if beyond the edge by more than 0.5 m outside the pier lane, x is squeezed into the lane; otherwise z is clamped to the edge.

---

## 10. Interaction system (`src/game/interaction.ts`)

```ts
interface Interactable { id: string; x: number; z: number; radius: number; label: string; onInteract(): void }
```
- Module-level `Map<string, Interactable>` registry. `registerInteractable(i)` returns an unregister function (removes only if the stored object is the same).
- `hasInteractable(id)` = `registry.has(id)` (used only by the showcase autopilot, which waits until a target is registered before it interacts).
- `useInteractable(i)` registers for the component's lifetime; re-registers when `id, x, z, radius, label` change; the `onInteract` callback is kept in a ref so the latest closure is always called (no re-register on callback change).
- `<InteractionSystem/>` (mount once per scene, inside the Canvas): every frame loops over the registry and picks the interactable with the **smallest distance** `d = hypot(i.x − player.x, i.z − player.z)` among those with `d ≤ i.radius`. If the winner's id differs from `useUI.nearby.id`, it sets `nearby = {id, label}` (or `null`). (The label of an unchanged id is not refreshed.)
- Key `KeyE` (not `repeat`) → `triggerInteract()`. The touch `E` button calls the same function.
- `triggerInteract()`: return if `isInputBlocked()`; if `nearby` exists: play SFX `interact`, call `registry.get(nearby.id).onInteract()`.
- Interaction is 2D (x/z only) and works from any direction; there is no facing requirement.

Standard ids / radii / labels:
| id | radius | label |
|---|---|---|
| `portal-<stageId>` (lobby) | 3 | stage name |
| `robot` | 3.2 | `Робот помощник` |
| `station-<missionId>` | 3.1 | `Мисия {num}: {name}` (academy stations) or the def's `label` (stages 2–6) |
| `scammer` (academy NPC) | 2.6 | `Непознат в качулка` |
| `exit-portal` | 3.2 | `Портал към следващия етап` |
| `lobby-gate` | 3.0 | `Обратно към лобито` |
| `scroll-<x>-<z>` (stage 2) | 2.3 | `Съобщение` |
| `castle-gate` (final, M17) | 3.0 | `Мисия 1: Портата с паролата` |
| `victory-portal` (final) | 3.2 | `Златният портал към лобито` |
Mission station numbering shown to kids is per stage (`Мисия 1–3`; academy 1–4) even though internal ids go to 19 (REFINE_SPEC §11/§12 rule).

---

## 11. Materials library (`src/game/materials.tsx`)

`MaterialsProvider` (mounted in `App`, wraps every scene) calls drei `useTexture(URLS)` (suspends until all 18 WebP images load), configures them, builds all materials once in a `useMemo`, and exposes them via React context; `useMats()` returns the `Mats` object (throws outside the provider).

Texture configuration (`configure`): `wrapS = wrapT = RepeatWrapping`, `anisotropy = 8`; `colorSpace = SRGBColorSpace` for diffuse maps (every 3rd texture), `NoColorSpace` for normal and ARM maps.

### 11.1 Texture sets (Poly Haven CC0), files under `/assets/textures/<name>/<name>_<kind>_<res>.webp` (converted from the Poly Haven JPGs by `scripts/optimize-textures.mjs`: WebP effort 6, quality 82 for diff/arm, 90 for nor_gl; same resolution as the source, so no visible loss; 17.7 MB of JPG → 4.3 MB; originals are kept out of `public/` in `assets_raw/polyhaven-src/`, the script re-downloads them from Poly Haven if missing)
`kind` ∈ `diff` (albedo), `nor_gl` (OpenGL normal), `arm` (R = AO, G = roughness, B = metalness).
| name | res |
|---|---|
| `patterned_paving_02` | 2k |
| `rectangular_paving` | 1k |
| `castle_wall_varriation` (sic) | 1k |
| `leafy_grass` | 1k |
| `brown_planks_05` | 1k |
| `roof_slates_02` | 1k |

### 11.2 UV scale constants (`UVS`, metres covered by one texture tile)
`paving 6` (≈9 stones per tile → stones ≈0.65 m), `slab 3.4`, `wall 3.4` (course ≈0.35 m), `grass 3.2`, `wood 1.5`, `roof 2.0`, `bark 0.9`. All textures use repeat 1; **geometries are UV-mapped in world metres** (`boxUV(g, scale)`), so the texture density is independent of mesh size.

### 11.3 PBR material factory `pbr(set, {color, gain, normal, vertexColors, side, envMapIntensity})`
`MeshStandardMaterial` with `map = diff`, `normalMap = nor` (`normalScale (n,n)`, default 0.8), `aoMap = roughnessMap = metalnessMap = arm` (the single ARM texture), `roughness 1`, `metalness 0` (map multipliers), `color = new Color(color).multiplyScalar(gain)` (gain > 1 brightens the albedo past the texture; textures are tinted warm and bright for the kid-friendly stylized look), `vertexColors` optional, `side` default Front, `envMapIntensity` default 1.

### 11.4 World-space colour variation `addVariation(material, cacheKey, {scale, amount, tint?})`
Patches the material via `onBeforeCompile` (and `customProgramCacheKey = () => key`) to break up tiling: a vertex varying `vWp` carries the world position; in the fragment, after `color_fragment`:
```
q = vWp.xz * scale + vWp.y * 0.37
n = vn(q) * 0.6 + vn(q * 2.7 + 11.0) * 0.4        // value noise, hash fract(sin(dot(p,(127.1,311.7)))*43758.5453), smoothstep-interpolated
diffuseColor.rgb *= mix(vec3(1.0), tint, n) * (1.0 + amount * (n - 0.5))
```
(`tint` default `[1,1,1]`.)

### 11.5 The material list (`useMats()` keys)
| key | definition |
|---|---|
| `paving` | `patterned_paving_02`, colour `#ebd2c0`, gain 2.75, normal 0.9; variation `{scale 0.09, amount 0.22, tint [1.08, 0.95, 0.9]}` (key `'paving'`) — plaza paving, warm pink-beige |
| `slate` | `rectangular_paving`, `#8ea0d0`, gain 3.4, normal 0.8 (blue-grey slabs) |
| `slateLight` | `rectangular_paving`, `#f2e6d6`, gain 3.8, normal 0.8 |
| `slateDark` | `rectangular_paving`, `#566090`, gain 3.0, normal 0.8 |
| `stone` | `castle_wall_varriation`, `#e4dfd8`, gain 4.8, normal 0.9, `vertexColors: true`; variation `{scale 0.18, amount 0.12}` (key `'stone'`) — walls, arches, pillars, castle |
| `grass` | `leafy_grass`, `#5dd22a`, gain 2.6, normal 0.7; variation `{scale 0.055, amount 0.35, tint [1.3, 1.15, 0.55]}` (key `'grass'`) — ground |
| `wood` | `brown_planks_05`, `#e08a3c`, gain 3.2, normal 0.8, vertexColors |
| `woodDark` | `brown_planks_05`, `#8f5a2c`, gain 2.6, normal 0.8, vertexColors |
| `bark` | `brown_planks_05`, `#8a5a34`, gain 2.2, normal 1.0, vertexColors |
| `roofBlue` | `roof_slates_02`, `#3f78ee`, gain 3.4, normal 0.9, vertexColors |
| `roofClay` | `roof_slates_02`, `#e2663a`, gain 3.4, normal 0.9, vertexColors |
| `plaster` | `MeshStandardMaterial` colour `#ffffff`, roughness 0.92, metalness 0, vertexColors; variation `{scale 0.35, amount 0.1}` (key `'plaster'`) |
| `iron` | colour `#2e3445`, roughness 0.42, metalness 0.55 |
| `brass` | colour `#e0a83e`, roughness 0.35, metalness 0.7 |
| `glow` | colour `#ffd58a`, emissive `#ffb347`, emissiveIntensity 3, roughness 0.4, `toneMapped: false` |
| `emblem` | colour `#e3efff`, emissive `#7fb4ff`, emissiveIntensity 0.45, roughness 0.5, metalness 0.1 |
| `windowDark` | colour `#27324f`, roughness 0.25, metalness 0.2 |
| `windowLit` | colour `#ffe2a0`, emissive `#ffb347`, emissiveIntensity 1.4, roughness 0.4 |
| `cloth` | colour `#2b6bff`, roughness 0.75, `DoubleSide`, vertexColors |
| `foliage` | colour `#ffffff`, roughness 0.82, metalness 0, vertexColors |
| `painted` | colour `#ffffff`, roughness 0.7, metalness 0, vertexColors |

Vertex-coloured materials (`stone`, `wood*`, `bark`, `roof*`, `plaster`, `cloth`, `foliage`, `painted`) multiply the material colour by per-vertex colours written by `paint()` (section 12), which is how one material serves many colours and merged meshes.

Other shared rules:
- Ad-hoc `MeshStandardMaterial`/`MeshBasicMaterial` are created inline for stage specifics (station rings, glass, signs). Glows use `emissiveIntensity > 1` + `toneMapped={false}` to feed bloom; light-spill discs use `MeshBasicMaterial` + `AdditiveBlending` + `depthWrite false` + `toneMapped false` with the radial glow texture.
- Text uses drei `<Text>` (troika) with explicit font files: `@fontsource/nunito/files/nunito-cyrillic-800-normal.woff?url` for Bulgarian text and `nunito-latin-800-normal.woff?url` for digits/Latin; outline `0.012` colour `#10182b`, white fill. Troika needs `.woff` (not woff2).

---

## 12. Geometry helpers

### 12.1 `src/game/geo.ts` (procedural toolkit)
| Function | Behaviour |
|---|---|
| `rng(seed)` | deterministic LCG: `s = (s·1664525 + 1013904223) >>> 0`, returns `s / 4294967296`; `seed>>>0 \|\| 1`. Used so "random" decoration is identical every run (house/tree variation, jitter). |
| `rbox(w,h,d,r=0.04,seg=2)` | bevelled `RoundedBoxGeometry` (radius clamped to half the smallest dimension − 0.001, min 0.002) |
| `xf(g, pos, rot(euler XYZ), scale)` | apply transform to the geometry in place, return it |
| `boxUV(g, scale, ox=0, oy=0)` | box-projected UV from position + normal: dominant axis Y → (x, z); dominant X → (z, y); else (x, y); `uv = coord / scale + offset`. Gives world-metre texturing. |
| `scaleUV(g, su, sv)` | scale existing UVs (cylinders/cones) |
| `paint(g, colour, jitter=0, rand?)` | sets a flat `color` vertex attribute; optional brightness jitter `1 ± jitter` from `rand()` |
| `paintFn(g, fn)` | per-vertex colour from `(x,y,z,nx,ny,nz,out)` |
| `merge(list)` | converts indexed → non-indexed, deletes every attribute except position/normal/uv/color, fills missing `uv` with zeros and missing `color` with 1s, `mergeGeometries(prepared, false)`, computes bounding sphere + box. Result is one draw call. |
| `polar(a, r)` | `[sin a · r, cos a · r]` (a = compass angle, 0 = −Z toward +X) |
| `sectorShape(r0, r1, a0, a1, steps=48)` | annular sector `THREE.Shape` |
| `extrudeUp(shape, height, bevel=0.04, uvScale=3, uvOff)` | extrude a flat shape upward (`bevelSegments 2`, `curveSegments 24`, depth `height − 2·bevel`), rotate so shape y → world −z, base at y=0, `computeVertexNormals`, then `boxUV` |
| `extrudeXY(shape, depth, bevel=0.03, uvScale=3, uvOff, curveSegments=16)` | extrusion in local XY centred on z=0 (translate `−depth/2`), `boxUV` |
| `type V3 = [number, number, number]` | |

Typical recipe for a built prop: build parts → `boxUV` with `UVS.*` and a random offset → `paint` with per-part colour (+jitter) → `xf` to position → `merge([...])` → one `Mesh` with `geometry` + a library material; cache the merged geometry with `cached(key, build)`.

### 12.2 `src/game/shapes.ts` (2D outlines, all centred near origin)
- `archShape(w, h, inset=0)`: rectangle from `y=inset` to `y=h`, width `w`, topped by a semicircle of radius `w/2` centred at `(0,h)`.
- `shieldShape()`: ~1 wide, ~1.3 tall: `moveTo(−0.5,0.55) → (0.5,0.55) → (0.5,0.05)`, bezier to `(0,−0.75)` with controls `(0.5,−0.35)`,`(0.2,−0.6)`, bezier back to `(−0.5,0.05)` with controls `(−0.2,−0.6)`,`(−0.5,−0.35)`, close.
- `starShape(outer=0.5, inner=0.22)`: 10 points alternating outer/inner radius, starting at angle `π/2`, step `π/5` (five-pointed star pointing up).
- `arrowShape()`: left-pointing arrow ~1.1 wide: points `(−0.55,0) (−0.02,0.5) (−0.02,0.2) (0.55,0.2) (0.55,−0.2) (−0.02,−0.2) (−0.02,−0.5)`.

### 12.3 `src/game/tint.ts`
`tone(hex, k)`: multiply an sRGB hex colour's channels by `k`, clamp each to ≤ 1, return `#rrggbb`. (k<1 darker; used for hoodie hem/collar/skirt shades: hem ×0.75, collar ×0.85, skirt ×0.75.)

### 12.4 `src/game/glowTextures.ts` (cached canvas textures via `cached()`, sRGB)
- `radialGlow()`: 128×128 canvas, radial gradient centre→edge: `rgba(255,255,255,1)` at 0, `rgba(255,255,255,0.45)` at 0.45, `rgba(255,255,255,0)` at 1. Used on additive floor-spill planes (station spill plane 6.4 × 6.4 m).
- `holoGradient()`: 4×128 canvas, vertical linear gradient: `rgba(255,255,255,0.05)` at the top (0), `0.3` at 0.6, `0.95` at the bottom (1). Used on the open-ended hologram cylinders above stations (strong at the base, fades upward).

### 12.5 `src/game/onTop.ts` — "sign on top" technique
`useOnTop(ref)` makes everything under `ref` (floating mission-station signs) render over world geometry like a HUD label. Each frame it traverses the group; for every `Mesh` it sets `renderOrder = 1000 + round(mesh.position.z · 100)` (so local z still orders panel behind text) and, for each material with `depthTest || depthWrite` still on, sets `depthTest = false`, `depthWrite = false`, `needsUpdate = true`. It runs every frame because troika `Text` materials are created lazily; flagged materials are skipped cheaply. Used by: `Station.tsx` (academy), `MessagesProps.tsx` (stage 2 `GroundStation` sign), `PrivacyProps.tsx` (`PrivacyStation`, reused by stages 3, 4, 5 and 6). The signs are drei `Billboard` with `follow lockX lockZ` (rotate around Y only) at the station's `SIGN_Y` (academy 3.8 m; others per `def.signY`). Standing rule: every mission sign in every stage uses this so props never hide it (REFINE_SPEC rule 3).

### 12.6 `src/game/props.tsx` utilities
`cached(key, build)` — global `Map` memo for geometries/textures built once per page session. `Placement { x, y?, z, rotY?, s? }`. `Instanced({geometry, material, items, castShadow=true, receiveShadow=true, colors?})`: one `InstancedMesh`; matrices built in `useLayoutEffect` from placements; `colors` (cycled `THREE.Color[]`) → `setColorAt`; `frustumCulled={false}`; remounts via `key={items.length}`.

---

## 13. Models (`src/game/models.tsx`, `phProps.tsx`)

`MODELS` registry: key → `{pack, file, scale, pivot?}`; URL `/assets/models/<pack>/<file>.glb`; loaded with `useGLTF(url, /*draco*/ false, /*meshopt*/ true)` (files are meshopt-compressed, no Draco). Poly Haven models are in metres; `scale` is the default game scale.
| key | file | default scale | pivot |
|---|---|---|---|
| streetLamp | street_lamp_01 | 1.05 | |
| bench | painted_wooden_bench | 1.45 | |
| barrel | wine_barrel_01 | 1.2 | |
| crateA | wooden_crate_01 | 1.4 | |
| crateB | wooden_crate_02 | 1.4 | |
| chest | treasure_chest | 1.5 | |
| lantern | wooden_lantern_01 | 1.6 | |
| planterBox | planter_box_01 | 1.6 | |
| clayPot | planter_pot_clay | 2.4 | |
| pottedPlant | potted_plant_02 | 1.5 | |
| fern | fern_02 | 0.5 | center |
| gazania | flower_gazania | 0.6 | center |
| ursinia | flower_ursinia | 0.6 | center |
| empodium | flower_empodium | 0.8 | center |
| firePit | stone_fire_pit | 1.3 | center |
| pebbles | sand_rocks_small_01 | 0.6 | center |
| rocksA | rock_moss_set_01 | 0.4 | center |
| rocksB | rock_moss_set_02 | 0.4 | center |
| rogueHooded (pack `characters`) | Rogue_Hooded | 0.85 | |
`pivot: 'center'` re-centres the model on the bbox x/z centre.

- `useModel(name)`: loads and, for Poly Haven models, runs `brighten` once per material (flag `userData.bright`): `color ×= 1.4`, `envMapIntensity = 1.5` (photoreal textures look dark next to the stylized scene).
- `<Model name position rotation scale castShadow receiveShadow/>`: clones the scene (`SkeletonUtils.clone` if skinned), applies `setShadows`, wraps in a group scaled `def.scale · scale`.
- `<InstancedModel name items colors/>`: one `InstancedMesh` per mesh in the model (all copies share the model's atlas material), base matrix = pivot offset × the mesh's world matrix; instance matrix = placement(x, y, z, rotY, `defScale · s`) × base.
- `preloadModels(keys)` / `usePhPreload(keys)`: `useGLTF.preload(url, false, true)` for each key; each scene calls it with its own model list (`LOBBY_MODELS`, `ACADEMY_MODELS`, `MESSAGES.models`, `PATH_FLOWER_MODELS`, `SCAMS.models`, `BROWSING.models`, `FINAL.models`) so only that scene's props are fetched. The cache persists, so revisiting a scene does not refetch.
- `phProps.tsx`: `PhLamp` (street lamp 4 m tall; its "glass" material becomes emissive `#ffb454`×1.6 (colour `#ffe2a8`, `toneMapped false`) and its "bulb" `#fff3d0`×3 so the bloom lights it), `PhBench({x,z,rotY?})` (y 0.1, default rotation faces the plaza centre: `atan2(−x, −z)`), `PhDecor({items})` (instances grouped per model; lanterns get a glow), `PhPlanters` (planter box + a flower/fern on top). Placement data lives in `data/phDecor.ts` (lobby + academy) and `data/phStages.ts` (`MESSAGES`, `SCAMS`, `BROWSING`, `FINAL` — each `{decor, planters, obstacles, models}` built by `build()`), plus `PATH_FLOWER_MODELS` for privacy.
- `tintTexture(src, fn)`: recolours a texture via canvas HSL (used to turn the KayKit hooded NPC's green cloak purple).
- Rules for new props: only CC0, small (≤ ~1 MB each, total ≤ 12 MB), never Poly Haven trees (60–200 MB); trees/houses/castle are procedural (`props.tsx`, `structures.tsx`).

Model build pipeline (`scripts/`): `polyhaven-list.mjs` lists names and max texture size (all 512 px except `large_iron_gate` 1024): street_lamp_01, painted_wooden_bench, wine_barrel_01, wooden_crate_01, wooden_crate_02, treasure_chest, wooden_lantern_01, planter_box_01, planter_pot_clay, potted_plant_02, fern_02, rock_moss_set_01, rock_moss_set_02, flower_gazania, flower_ursinia, flower_empodium, coast_rocks_01, coast_rocks_02, sand_rocks_small_01, stone_fire_pit, large_iron_gate (`coast_rocks_01`, `coast_rocks_02` and `large_iron_gate` are listed but not shipped; 18 GLBs are in `public/assets/models/polyhaven`). `fetch-polyhaven.mjs` downloads the 1k glTF via `api.polyhaven.com/files/<name>`. `build-models.mjs`: weld → simplify if over 15 000 triangles (20 000 for plants matching `shrub|fern|flower|periwinkle|potted_plant`; `ratio target/before`, `error 0.02`) → dedup → prune → `textureCompress` to WebP (`quality 82`, resized to the list size) → meshopt (`level 'medium'`). For `Rogue_Hooded`: keep only animations `Idle, Unarmed_Idle, Interact, Walking_A, Cheer`, remove nodes matching `/Knife|Crossbow|Throwable/`, resample, textures to 1024. Source: KayKit Character Pack Adventures 1.0 (CC0, cloned from `github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0`).

---

## 14. Procedural world building blocks (`src/game/props.tsx`, `structures.tsx`)

Shared pieces used by several scenes (their exact dimensions are in the stage specs):
- `Ground`: one `CircleGeometry(radius 420, 72 segments)` rotated flat, `boxUV(UVS.grass)`, `m.grass`, receives shadows. Every scene sits on this endless meadow; the horizon is hidden by fog (120 → 400) and the HDRI sky.
- `GrassField({tufts})`: one `InstancedMesh` of a small blade-cluster geometry (`cached('tuft')`), material `MeshStandardMaterial {vertexColors, DoubleSide, roughness 0.9}` patched with a vertex wind shader: `transformed.x += sin(uTime·1.9 + ip.x·0.55 + ip.z·0.35)·0.06·k`, `transformed.z += cos(uTime·1.5 + ip.x·0.3 + ip.z·0.6)·0.045·k` where `k = y²·3` (tips sway more), `uTime = clock.elapsedTime`, `ip = instanceMatrix[3].xyz`. 64 instance colours: HSL `(0.24..0.29, 0.55..0.75, 0.5..0.75)` ×1.5, from `rng(9)`; no shadow casting. Tuft positions come from `data/scenery.ts` (`GRASS_TUFTS`, per-stage `GRASS_*`).
- Trees (`Trees`/`TreeSet` with `kind 'round' | 'pine'`, scale, shadow flag), `Bushes`, `Flowers`, `Houses({specs})`, `Castle({position, scale})` (non-enterable backdrop; academy uses `[0, 0, −62]`, scale 0.95), `BannerPole`, `Lamp`, plus stage-specific builders. These are merged-geometry meshes using the `Mats` library; trees/houses are `InstancedMesh`es (see section 15).

---

## 15. Performance techniques (all in use; keep them)

1. **Instancing** for repeated objects: grass tufts, trees, bushes, flowers, house parts, decor models (`Instanced`, `InstancedModel`). One draw call per unique mesh regardless of count. `frustumCulled={false}` on instanced meshes (bounding sphere recomputed once).
2. **Geometry merging** (`merge`) for compound props (portal stone, station base, lamp, fences, buildings): dozens of bevelled boxes → one mesh + one material.
3. **Material sharing**: a single library (`MaterialsProvider`), vertex colours instead of per-part materials; `customProgramCacheKey` on patched materials so shader variants are reused.
4. **`cached()`** for geometry/texture builders (built once per session, not per mount/scene visit).
5. **Per-scene model preloading** (`usePhPreload`) and meshopt-compressed GLBs; the 1k HDRI lights the scene, the visible sky is a 190 KB LDR JPG; WebP textures; per-scene and per-mission code-splitting; idle preload of the next scene (3.4).
6. **Fixed-size shadow frustum** (52 m ortho, 2048² map), PCF; grass does not cast shadows; far trees `shadow={false}`.
7. **Post chain tuned for cost**: AO at half resolution, medium quality; no MSAA (`multisampling 0`) + SMAA; renderer `antialias:false`; `dpr` capped 1.75.
8. **Per-frame state outside React**: player position, shake timestamps, minimap input in `runtime`; Minimap draws to a `<canvas>` at ~12 Hz; HUD re-renders only via narrow zustand selectors.
9. **dt clamping** (`min(dt, 0.05)`) in Player, CameraController, Robot, stations so tab-throttling never produces jumps.
10. Interactable search is a linear scan of a small Map each frame (tens of entries).
11. No `useFrame` work when nothing is needed: animated details (portal pulses, station rings) only write `emissiveIntensity`/`opacity` on refs.
12. Budget guidance (from REFINE_SPEC): lobby ~100 draw calls; lobby first visit now loads ~11 MB (was ~30 MB: 17.7 MB JPG textures + 6.7 MB HDRIs; now 4.3 MB WebP + 1.6 MB HDRI/sky, models 2.7 MB, JS 1.9 MB) and the JS is split (3.4). Playwright measurement, `vite preview`, uncompressed, headless Chromium.

---

## 16. Robot guide speech bubble (core UI piece, `src/game/Robot.tsx`)
- `Robot({pos = ROBOT_POS(-3.6,-1.0), idleLook = {x:0,z:4}})`: procedural hovering helper robot (white body, glowing blue shield on the chest, dark visor with cyan "^ ^" eyes and smile, blue ear discs, antennae with pulsing tips, thruster cone). Hover height `0.95` over `y = 0.1`, bob `sin(2t)·0.055`, roll `sin(1.3t)·0.05`, pitch `sin(1.7t+1)·0.025`; arm wave faster/larger when the player is within **7 m** (`NEAR_DIST`); faces the player when near else looks at `idleLook`; heading smoothing `1 − exp(−4dt)`; antenna tip glow `3 + sin(3t)`.
- Speech bubble = drei `<Html position=[0, 1.27, 0] zIndexRange={[5,0]} pointerEvents="none">` showing `useUI.robotSpeech`; white rounded bubble (`#14264f` text, tail pointing down, `pop-in` re-triggered by `key={text}`); hidden while `activeMission !== null` or `modal !== null`.
- Per-scene robot scripts are set by writing `robotLine` + `robotSpeech` (each scene's lines are in the stage specs). Lobby/academy lines of record are above and in `AcademyScene.tsx`.

---

## 17. Audio architecture (`src/audio/*`)

No audio files. SFX via ZzFX, music via Web Audio, both on one shared `AudioContext` (`ctx.ts`: `ctx = ZZFX.audioContext`, `ZZFX.volume = 1`).

### 17.1 Wiring (`audio/index.ts`, `initAudio()` once)
- Unlock on the first `pointerdown` or `keydown` (capture phase) → `unlockAudio()` (resume context, start music), listeners removed afterwards. Browsers' autoplay policy.
- `document.visibilitychange` → `onVisibility(hidden)`: `ctx.suspend()` / `resume()`.
- `useAudioSettings.subscribe(applyMusicSettings)`.
- `useUI.subscribe`: scene change → `setMusicScene`; mission open/close → duck music to 50 % and play `open`/`close`; modal open/close → `open`/`close`; `transitioning` rising → `portal`; `robotLine` change → `tap`; `scrollsFound` grows → `collect`; new toast → `locked` if text matches `/заключен|Завърши/`, none if it matches `/^Намери съобщение/`, else `toast`.
- `useProgress.subscribe`: when `level` increases → `levelUp` after 900 ms.
- `glitchPop` is played by `GlitchNpc` (src/game/GlitchNpc.tsx) when the defeat burst starts; the sequence is coordinated with the ending through `state/finale.ts` (`useFinale.defeatPlaying`, in-memory only).
- Other callers: `Player` (`step`), `triggerInteract` (`interact`), `ResultScreen` (`coin`, `fanfare`), mission UIs (`glitchHit`, `glitchHeal`, `poof`, keypad `tap`), start screen.

### 17.2 SFX (`sfx.ts`)
Names: `step, interact, portal, locked, correct, wrong, coin, levelUp, fanfare, glitchHit, glitchHeal, poof, tap, toast, open, close, collect`. Each is a list of timed ZzFX voices (`at` ms) with a gain and optional minimum gap (`step` 120 ms; default 60 ms). `play(name)` is silent when `sfxOn` is false, volume 0, or `ctx.state !== 'running'`; final gain = `def.gain · sfxVolume · 0.55`. Design rule: soft bell-like notes (C5 523, E5 659, G5 784, A5 880, B5 988, C6 1047, E6 1319, G6 1568 Hz); `wrong` is a gentle low "boop" (300 Hz → 240 Hz, low-passed), never harsh; `correct` = C5-E5-G5 arpeggio at 0/90/180 ms; `levelUp` = C5 E5 G5 C6 E6 G6 at 100 ms steps; `fanfare` 1.2 s+ with a final C6/E6/G5 chord. (Exact ZzFX parameter lists are in `sfx.ts`; only the note design is normative.)

### 17.3 Mission feedback sounds (`missionFeedback.ts`)
`watchMissionFeedback(rootEl)`: a `MutationObserver` (subtree, class attribute changes with old values + added nodes) over `.mx-root`; if an element newly gains a class in `GOOD = ['mx-fb-good','mx-ans-correct','mx-dot-ok']` plays `correct`; in `BAD = ['mx-fb-bad','mx-fb-half','mx-ans-wrong','mx-dot-bad']` plays `wrong` (bad wins if both); throttled to one sound per 350 ms. Therefore **mission UIs must use these CSS class names for feedback** to get sounds automatically.

### 17.4 Music (`music.ts`)
Generated per scene, 8 eighth-note tokens per bar, 8-bar `melA` + first 4 bars of `melA` again + 4-bar `melB` = 16-bar loop; scheduler `setInterval(40 ms)` with `LOOKAHEAD 0.45 s`; per-scene bus (gain → low-pass `cutoff`, Q 0.4) cross-fades with `FADE 1.2 s`; master gain = `0.2 · musicVolume` (default 0.7 → ≈0.14); duck gain 0.5 while a mission is open (time constant 0.25 s). Voices: melody + per-bar triad pad + bass pattern (`root`, `oompah`, `walk`, `sway`) + optional arp; oscillators sine/triangle/sawtooth with ADSR envelopes.
| Scene | root MIDI | scale | bpm | melody offset | low-pass cutoff |
|---|---|---|---|---|---|
| lobby | 60 | major | 92 | +7 | 2400 |
| academy | 57 | minor | 84 | +7 | 2000 |
| messages | 53 | major | 108 | +7 | 2600 |
| privacy | 51 | lydian | 72 | +7 | 1900 |
| scams | 55 | major | 124 | +7 | 2800 |
| browsing | 57 | major | 100 | +7 | 2500 |
| final | 50 | major | 88 | +7 | 2000 |
Token strings, chord progressions and voice parameters per scene are in `music.ts` (melody tuning is "decent", accepted by the owner; a rewrite may compose its own tunes under the same bpm/scale/mood: lobby calm bells, academy curious flute, messages bouncy marimba oom-pah, privacy dreamy, scams quick carnival, browsing relaxed sway, final heroic).

---

## 18. Dev shortcuts and showcase mode
Keyboard shortcuts (only when `import.meta.env.DEV`, i.e. `vite` dev server; handled in `MissionHost`):
| Keys | Action |
|---|---|
| `Shift` + `Digit1`…`Digit9` | `openMission(1…9)` |
| `Shift` + `Digit0` | `openMission(10)` |
| `Alt` + `Digit1`…`Digit9` | `openMission(11…19)` |
Modifier rules: Alt shortcuts require Alt without Shift/Ctrl/Meta; Shift shortcuts require Shift without Alt/Ctrl/Meta. They work in any scene, even over the start screen (they do not check `isInputBlocked`), and call `preventDefault` for Alt. They are stripped from production builds by Vite (`import.meta.env.DEV` false). Production close keys: `Escape` or `X` closes a mission; `Escape` closes a modal.

### 18.1 Showcase mode (URL parameters; added 2026-12-13)
A scripted, deterministic autopilot tour through the real game, made for automated promo-video capture. It is **off by default**: without the URL parameter the game behaves exactly as described in the rest of this spec. Unlike the key shortcuts above it also works in production builds. `SHOWCASE.md` (repo root) is the user guide and holds the full step table (19 steps, `start` … `certificate`), the timings and the capture recipe; it is not duplicated here.

| Parameter | Values | Default | Meaning (`src/showcase/params.ts`, `parseShowcaseParams`) |
|---|---|---|---|
| `showcase` | `1` or `true` | off | turns the mode on; anything else is normal play |
| `step` | a step index (digits only) or a step name | first step | where the tour starts; an unknown step records the warning `unknown-step:<value>` and starts at step 0 |
| `autoplay` | `0` or `false` turn it off | on | with autoplay off the tour parks on the start step without playing |
| `seed` | an integer (`/^-?\d+$/`) | `1` | seed for `Math.random` |

Boot (`src/showcase/boot.ts`, the first import of `main.tsx`, section 3.1): when `showcase` is on, `isolateStorage(window)` replaces `localStorage` with a fresh in-memory `Storage` (`memoryStorage.ts`: it first shadows the `window.localStorage` property; if that fails it patches `Storage.prototype` so calls on the real storage go to memory, and keeps the patch only if a probe write proves the real storage is untouched). If the swap cannot be proven, a console warning is logged, `SHOWCASE` stays `false` and the game runs normally. On success `Math.random = mulberry32(seed)` (`rng.ts`, so every take shuffles the same way), `<html data-showcase-status="booting">` is set and `SHOWCASE = true`. The player's real save data is never read or written in showcase mode, and the demo state disappears when the page closes.

What `SHOWCASE = true` changes in the game code:
- Every lobby portal, stage exit portal, the final victory portal and the minimap portal marks are open (`isStageUnlocked` / `isStageCleared`, section 6.1).
- The stage-2 notice board opens M4 without the four scrolls (no `Намери още …` toast).
- `AnswerButton` and the M5 inbox rows render the `data-showcase-*` markers (section 8.4).
Each mission's own flow, scoring and texts are unchanged.

The autopilot (`autopilot.ts`, lazy chunk, started by `main.tsx`) loads `showcase.css` (the highlight rings `.sc-pick`, gold, and `.sc-pick-wrong`, red), waits for the first scene, lands on the start step and, unless `autoplay` is off, plays to the end. It drives only the real game: it walks the hero by writing the virtual joystick `useInput.getState().joy` (the same path as the touch joystick, steered relative to `runtime.cameraYaw` by `steer.ts` `worldToStick`; `walk.ts` never writes the player position), interacts through `hasInteractable` + `triggerInteract()`, respawns with a `sceneNonce` bump (section 3.2), sets the demo progress from `seed.ts` (every mission done except the featured M5, M7, M12 and M19; xp 1100 = level 4, coins 300, gems 4, stages 1 and 5 completed) and clicks answers with "highlight, pause, click" (`dom.ts` `pickClick`). All delays are in the `PACE` object in `src/showcase/dom.ts`. Two mistake beats, `phishing-mistake` (M5: a fake mail opened with `Отвори 📖`) and `scams-mistake` (M12: the first offer answered wrong), show the game's red ✖ feedback, then close and reopen the mission, so the mistake is never scored.

Control API `window.__showcase` (present only in showcase mode): `steps`, `goto(n | name)`, `play()`, `pause()`, `next()`, `state()` (`{ index, name, status, playing, warnings, error }`), `debug.player()`. Status values: `booting`, `preparing`, `ready`, `running`, `paused`, `done`, `error`. `<html>` carries `data-showcase-step`, `data-showcase-status` and `data-showcase-index`. Exact semantics: `SHOWCASE.md` "Control API".

Checks: `npm test` (unit tests, section 1) and `node tools/showcase-check.mjs [baseUrl] [outDir] [--full]` against `npm run dev` (normal mode unchanged, every step reachable by name and index, real save data byte-identical, and with `--full` the whole tour runs to `done` without warnings; same SwiftShader flags as `tools/shot.mjs`).

Verification tooling: `tools/shot.mjs <outdir>` (Playwright Chromium with SwiftShader WebGL flags `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, viewport 1600×900, `waitUntil: 'load'` because Vite HMR keeps the network busy) saves start / walk (hold W 1.5 s) / mouse-orbit screenshots and prints the console log. Headless rendering is ~1.3 fps so movement cannot be judged there (dt is clamped to 0.05).

---

## 19. localStorage keys (the complete list)
| Key | Content | Written by |
|---|---|---|
| `cyberquest.progress.v1` | `Progress` JSON (section 6.1) | `useProgress.subscribe` on every change |
| `cyberquest.profile.v1` | `{ gender, colors:{hoodie,hair,skin,shoes} }` | `profile.ts` on every setter |
| `cyberquest.input.v1` | `'auto' \| 'keyboard' \| 'touch'` (control mode, Settings → Управление) | `input.ts` `setInputMode` |
| `cyberquest.audio.v1` | `{ musicOn, musicVolume, sfxOn, sfxVolume }` | `useAudioSettings.subscribe` |
| `cyberquest.nickname` | certificate nickname (chosen from a made-up list, never a real name) | `Certificate.tsx` |
All reads/writes are wrapped in try/catch; the game works fully in memory if storage is unavailable (private mode). In showcase mode (section 18.1) the same keys are used, but `localStorage` is an in-memory replacement, so nothing reaches the browser's real storage. "Reset progress" clears **only** `progress` (profile, audio and nickname are kept). No sessionStorage, no cookies, no network calls, no analytics, no backend.

---

## 20. Browser support and runtime assumptions
- Evergreen desktop browsers (Chrome, Edge, Firefox, Safari) with **WebGL2** (N8AO/postprocessing, float framebuffers), Web Audio API, Canvas 2D (generated textures, minimap, certificate PNG), Pointer Events, `matchMedia`, ES2022, CSS `clamp()`, `backdrop-filter` (a missing `backdrop-filter` only loses the blur).
- Primary input: keyboard + mouse (drag to look). Touch (phones/tablets, auto-detected, see 9.1 "Input system"): floating virtual joystick, one-finger camera drag, big `E` button, optional fullscreen button; `touch-action: none` on the canvas, `overscroll-behavior: none`, viewport meta `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover`, HUD edges respect `env(safe-area-inset-*)`.
- Target viewport: desktop ≥ 1366×768 (the HUD scales with `clamp(10px, min(0.95vw, 1.75vh), 17px)`).
- The page is `overflow: hidden`, full-viewport; no scrolling.
- Requires a user gesture before any sound plays.
- Bulgarian (Cyrillic) text must render everywhere: Nunito Cyrillic CSS + troika `.woff` Cyrillic file.
- Currency in all copy is the euro with Bulgarian formatting (`19,99 €`); never `лв.` (REFINE_SPEC standing rule 2).
- Privacy rule for the product: **no real personal data is ever typed or stored**; passwords in missions are examples/blocks/keypad taps; the certificate uses a nickname from a fixed list.

---

## 21. Collected "Spec drift" notes
1. `meshoptimizer` is imported by `scripts/build-models.mjs` but missing from `package.json` — add it (`zzfx` is now declared; fixed 2026-12-12).
2. (fixed 2026-12-12: all exit portals use `stagesCompleted.includes(stage)`; since 2026-12-13 through `isStageCleared`, section 6.1.)
3. `REFINE_SPEC` §4 "Mouse look: mouse rotates the camera" — implemented as left-button drag orbit, not pointer lock.
4. (fixed 2026-12-12: exit portals of stages 1–5 now teleport to the next stage.)
5. `useUI.soundOn` and `nextRobotLine()` and `resetScrolls()` are dead code (audio settings live in `audio/settings.ts`; scenes cycle robot lines themselves).
6. REFINE_SPEC §6 says "Level 1 = 0–300 XP" and the original progress model has `missions {1,2,3}`; code generalises to `level = 1 + floor(xp/300)` and 19 missions.
7. The HUD placeholder buttons (Инвентар, Постижения, Карта) only show the toast `Скоро!`; the spec allows "decorative or omitted".

---

## 22. Rebuild checklist (in order)

1. Scaffold Vite + React 19 + TypeScript (strict, `noUnusedLocals/Parameters`) + Tailwind v4 (`@tailwindcss/vite`); install the packages in section 1 **including `zzfx`**; `build = tsc --noEmit && vite build`. `index.html` with `lang="bg"` and title `Cyber Quest`.
2. Add `public/assets/` (6 Poly Haven texture sets as WebP, 1k HDRI + 2k LDR sky JPG, 15 icons, 18 Poly Haven GLBs + `Rogue_Hooded.glb`); import Nunito 700/800/900 latin + cyrillic CSS in `main.tsx`; write `index.css` HUD kit (panels, pills, keycaps, banners, animations).
3. Implement the three zustand stores exactly as in section 6 (`progress`, `ui`, `profile`) plus `audio/settings`, with the localStorage keys and the safe parse/persist behaviour; include `STAGE_MISSIONS`, `levelForXP`, first-completion-only rewards, stage completion + unlock.
4. Implement `data/stages.ts` (6 stages, colours, symbols), `isStageUnlocked` and `isStageCleared` (with the `open = SHOWCASE` parameter, section 6.1).
5. `App.tsx` (lazy scenes in two `Suspense` boundaries, `LoadingOverlay`, idle preload; section 3.4): Canvas with the exact settings (shadows percentage, dpr [1,1.75], fov 52 / near 0.3 / far 600, antialias off, NoToneMapping), `MaterialsProvider`, `Lighting`, scene switch, `PostFx` (N8AO → Bloom → ACES ToneMapping → SMAA), `Hud`, `StartScreen`, `initAudio`.
6. `SceneKit`: fog, 1k HDRI `Environment` (light) + `SkyBackground` (2k LDR JPG, intensity 4, rotation 2.2), sun with the exact shadow camera, golden-hour variant for `final`.
7. `materials.tsx`: texture loading/config, `pbr()`, `addVariation()` shader patch, the 21 materials with the listed colours/gains/normals; `UVS` constants; `geo.ts`, `shapes.ts`, `tint.ts`, `glowTextures.ts`, `onTop.ts`, `props.tsx` `cached`/`Instanced`, `models.tsx` (`Model`, `InstancedModel`, brighten, preload).
8. `runtime.ts`, `math.ts`, `cameraRig.ts`, `layout.ts` (`World`, lobby clamp, groundHeight), per-scene `World` objects with spawns/WALK/camera-clamp values from section 9.5.
9. `Player` (speed 4.6, radius 0.35, dt clamp 0.05, smoothing rates 12/16/10, bob and swing numbers, footsteps 0.4 s), `CameraController` (distance 5.6, base 1.8, look 2.5, pitch 0.02–0.9, sensitivities 0.0055/0.004, lerps 9/14, snap on first frame), `Character` rig.
10. `interaction.ts` registry + `InteractionSystem` (nearest-in-radius, E key, `isInputBlocked`), prompt UI (keyboard) / big touch E button (`TouchControls`).
11. `Portal` (lock shake via `runtime.shake`, 0.6 s), `MissionStation`/`PrivacyStation`/`GroundStation` with `useOnTop` signs, `Robot` with the speech bubble, NPC components.
12. Scene components following the template in 5.2, starting with `LobbyScene` (6 portals on a 17 m arc ±40°, robot lines, game-complete state), then Academy, then stages 2–6; wire `goToScene` + the 450 ms fade (510 / 710 / 1160 ms timeline).
13. HUD: XP panel, mission card, title banner per scene, coins/gems, settings, minimap, controls panel, placeholder buttons (`Скоро!`), toasts (max 3, 2.5 s), modals (Settings, Confirm reset, Hero), Escape handling, z-index layering from 3.4.
14. `MissionHost` + `shared.tsx` widgets + `ResultScreen` (stars, rewards, stage celebration texts, certificate hand-off), dev shortcuts (Shift/Alt digits), Escape/X to close.
15. Audio engine: shared context, ZzFX SFX set (17 names), music per scene (bpm/scale table), settings persistence, mission-feedback MutationObserver, autoplay unlock, music ducking to 50 % in missions.
16. Performance pass: instancing for scatter, merged geometry for props, cached builders, per-scene preload, check ~100 draw calls in the lobby and no frame hitches on scene switch.
17. Model pipeline scripts (`fetch-polyhaven`, `build-models`, `polyhaven-list`, `fetch-kaykit`) and `THIRD_PARTY_LICENSES.md` upkeep.
18. Verify with `tools/shot.mjs`-style Playwright screenshots, then manually on a real GPU (movement, E interaction, audio).
19. Showcase mode (section 18.1 and `SHOWCASE.md`): `src/showcase/boot.ts` as the first import of `main.tsx`, the lazy autopilot, the `data-showcase-*` markers, `sceneNonce`, `runtime.cameraYaw`, `hasInteractable`; vitest unit tests (`npm test`) and `tools/showcase-check.mjs`.
