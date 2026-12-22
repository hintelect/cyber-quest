# Cyber Quest

A 3D browser adventure that teaches children aged 7–10 how to stay safe online. The interface is in Bulgarian. The player starts in a lobby, travels through 6 stages, completes 19 missions and earns a certificate.

## Requirements and run

Requires Node 20+.

```
npm install
npm run dev       # http://localhost:5173
npm run build     # strict tsc --noEmit && vite build
npm run preview
```

## Controls

- Move: WASD or arrow keys
- Look/orbit: drag (no pointer lock, by design)
- Interact: `E`
- Close a mission: `Esc` or `X`
- Touch devices: on-screen joystick and action button
- Settings (sound, music, volume): via the HUD

## Progress

Progress is saved in the browser's `localStorage`:

| Key | Content |
|---|---|
| `cyberquest.progress.v1` | missions, XP, coins, level |
| `cyberquest.profile.v1` | hero choice |
| `cyberquest.input.v1` | input settings |
| `cyberquest.audio.v1` | sound, music, volume |
| `cyberquest.nickname` | certificate nickname |
| `cyberquest.demo.v1` | demo switch (all levels open) |

"Нулирай прогреса" clears only the progress.

Demo switch: the toggle in the bottom-right HUD toolbar opens all 6 levels without changing saved progress; turn it off to go back. It is hidden in showcase mode.

## Dev shortcuts (dev server only)

- Shift+1..9 jump to missions 1–9, Shift+0 to mission 10
- Alt+1..9 jump to missions 11–19
- Console handle: `window.__cq`

## Showcase mode

Showcase mode is a scripted, deterministic autopilot that plays a 19-step tour of the real game, made for automated promo-video capture. Without `showcase` in the URL the game is unchanged.

| Parameter | Values | Default | Meaning |
|---|---|---|---|
| `showcase` | `1` or `true` | off | Turns showcase mode on |
| `step` | index (`0`–`18`) or step name | `0` | Start the tour at that step |
| `autoplay` | `0` / `false` | on | Park on the start step without playing |
| `seed` | integer | `1` | Seed for the game's random shuffles |

Examples:

- Full tour: `http://localhost:5173/?showcase=1`
- Park on the scams mission: `http://localhost:5173/?showcase=1&step=mission-scams&autoplay=0`

`window.__showcase` (showcase mode only):

- `steps`: the step names, in order
- `goto(n | name)`: lands on a step's start state
- `play()`: runs from the current step to the end, or resumes
- `pause()`: halts at the next await point
- `next()`: `goto(index + 1)`
- `state()`: a copy of `{ index, name, status, playing, warnings, error }`
- `debug.player()`: the hero's `{ x, z }`

Audio: browsers unlock audio only after a trusted input, and the autopilot's clicks are not trusted. Send one real key press first, for example `Shift`. Never press `Esc` or `X`: they close missions.

Save data is never touched: `localStorage` is replaced by an in-memory storage, so the demo profile is fresh on every load.

See [SHOWCASE.md](SHOWCASE.md) for the step table and the capture recipe. Its "Checks" section (`npm test`, `tools/showcase-check.mjs`) describes the prototype and does not apply here: this project has no automated tests, by design.

## Project layout

- `src/state`: stores (progress, profile, input, UI)
- `src/data`: stage, station and scene layout data
- `src/game`: 3D world pieces, characters, NPCs, camera and interaction
- `src/scenes`: the lobby and stage scenes, and scene preloading
- `src/ui`: HUD, modals and screens
- `src/ui/missions`: the 19 mission panels
- `src/audio`: sound effects, music and audio settings
- `src/showcase`: showcase mode (boot, in-memory storage, seeded random, autopilot)
- `src/dev`: dev-only shortcuts

## Assets

- `npm run assets:fetch` downloads raw sources into `assets_raw/` (gitignored)
- `npm run assets:build` writes optimized `.glb` models into `public/assets/models/`
- `npm run assets:optimize` optimizes textures

Optimized assets are committed, so these scripts are only needed to regenerate them.

## Performance

- Code is split per scene and per mission, and loaded on demand
- Scenes are preloaded when the browser is idle
- Device pixel ratio is capped (`dpr` 1–1.75)
- Render quality adapts to the device

## Install as an app (PWA)

The game ships a web app manifest, icons and a service worker, so it can be added to a phone's home screen and started offline after one online visit. The app shell (code, styles, fonts) is precached; models, textures and icons under `/assets/` are cached as they are used, so a scene not yet opened needs a connection the first time.

- **HTTPS:** a service worker needs a secure context. Serve the deployed game over HTTPS (`localhost` counts as secure).
- **Hosting:** serve `sw.js` with `Cache-Control: no-cache` (or a short max-age) so updates are detected. `start_url` and `scope` are relative, but the game's own `/assets/` URLs currently assume the site root, so subpath hosting is not supported yet.
- **Local test:** `npm run build && npm run preview`, open `http://localhost:4173`. In DevTools, Application shows the Manifest and Service Workers; use Network → Offline and reload.
- **Updates:** after a deploy, the new version is used the next time the app is fully closed and reopened. A running session is never switched mid-play.
- **Icons:** `npm run icons:build` regenerates them. They are original artwork with no third-party license.
- **Tests:** `npm test`.

Manual checklist:

- Android Chrome:
  1. Open the HTTPS URL.
  2. Choose ⋮ → "Install app" / "Add to Home screen".
  3. The icon is the shield and Q, and is not cropped.
  4. It launches without a URL bar, and the splash is navy.
  5. Airplane mode, then relaunch: the start screen appears.
- iOS Safari:
  1. Open the HTTPS URL.
  2. Choose Share → "Add to Home Screen". The title reads "Cyber Quest" and the icon has no black corners.
  3. It launches full-screen, and the HUD is not under the notch or status bar.
  4. Airplane mode, then relaunch: the start screen appears.
  5. Progress persists between launches.
  6. iOS keeps a separate storage for the home-screen app, so progress from Safari does not carry over.

## Promo

- [docs/promo/](docs/promo/) — the promo video, subtitles and presentation were removed until their provenance and licenses are confirmed (see the README there)

## Docs

- [docs/spec/](docs/spec/)
- [REFINE_SPEC.md](REFINE_SPEC.md)
- [SHOWCASE.md](SHOWCASE.md)
- [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) — licenses and credits for all third-party components (`ASSET_CREDITS.md` points here)

## License

The project license has not been chosen yet. Third-party components: see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). `npm run licenses:check` verifies that every asset is credited and that the build ships the notices.

There are no automated tests, by design.
