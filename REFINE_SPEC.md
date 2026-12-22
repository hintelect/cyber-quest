# CYBER QUEST — Refined Spec (master)

**Purpose of this document set:** describe the game completely enough that it can be **re-written from scratch without the code**.
This file is the master: product, rules, structure and an index. The exact details (coordinates, colours, timings, every Bulgarian text) live in `docs/spec/`.
Derived from `spec.md` (original, AI-written, Bulgarian) + `reference/*.png` mockups (mockups removed from the repo — see THIRD_PARTY_LICENSES.md) + decisions made with the product owner. **Where they differ, this document set wins over `spec.md`.**

| # | Document | Content |
|---|---|---|
| — | `REFINE_SPEC.md` (this file) | product, scope, rules, progress model, style, pipeline, workflow, backlog |
| 01 | `docs/spec/01-architecture.md` | stack and versions, folders, bootstrap and rendering pipeline, state stores and contracts, movement, camera, interaction, materials, performance, dev shortcuts, showcase mode, tests |
| 02a | `docs/spec/02a-scenes-lobby-academy-messages-privacy.md` | Lobby, Stage 1 Academy, Stage 2 Town, Stage 3 Garden: layouts, builds, interactables, robot lines, minimaps |
| 02b | `docs/spec/02b-scenes-scams-browsing-final.md` | Stage 4 Fair, Stage 5 Harbour, Stage 6 Citadel, Poly Haven prop placement |
| 03 | `docs/spec/03-characters.md` | player boy/girl, customization, robot, NPCs, Глич, 2D mission avatars |
| 04 | `docs/spec/04-ui-hud.md` | HUD, minimap, modals, start screen / hero picker, mission shell, design tokens, certificate |
| 05a | `docs/spec/05a-missions-1-10.md` | missions 1–10, full content and logic |
| 05b | `docs/spec/05b-missions-11-19.md` | missions 11–19 + certificate, full content and logic |
| 90 | `docs/spec/90-history.md` | verbatim development history: step plan, original stage proposals, owner quotes, review log |
| — | `THIRD_PARTY_LICENSES.md` | every third-party asset and npm dependency with source, license and attribution |
| — | `SHOWCASE.md` | showcase mode (automated promo-video tour): URL parameters, step table, control API `window.__showcase`, capture recipe, checks |

---

## Status
**Release-ready as of 2026-12-13** (owner: "works good, I think now we are ready"). All 6 stages, 19 missions, certificate, boy/girl hero with customization, sound, touch devices (verified by the owner on a real tablet), optimized loading. Remaining open items are listed in §14 Backlog.

## 1. Product
- **What:** a web-based 3D educational game in **Bulgarian** for kids aged **7–10** about cyber safety: passwords, two-step authentication (2FA), safe messages, personal data, scams, safe browsing.
- **How it plays:** third-person 3D. A hub **lobby** has 6 stage portals. Each stage is a small, roomy 3D area with mission stations; walking up and pressing **E** opens a mission as a UI panel over the game (no separate 3D level per mission). A friendly floating **robot** guides the player in every scene.
- **Platform:** desktop browser (keyboard + mouse). On touch devices there is an on-screen E button only (no joystick yet, see backlog).
- **Safety principles of the content:** no real passwords or personal data are ever typed (no password inputs, no free-text entry anywhere). All names, numbers, sites and brands are fictional. Kid-friendly tone: never scary, mistakes are explained warmly, and the player is told "it's never your fault, always tell an adult".

## 2. Working agreement (how this game was built)
- The product owner guides step by step and verifies the running game in the browser. The game was built with no automated tests and no code reviews (owner decision). **Changed 2026-12-13:** showcase mode (§11) brought vitest unit tests for its pure logic and for the stage gates and mission rewards (`npm test`, see 01 §1). The game itself is still verified by the owner in the browser.
- The Lead (Opus) holds context and this spec and delegates implementation to Sonnet agents with tight file scopes. Parallel agents get disjoint files. Shared contracts (state types, stage→mission map) are edited by the Lead before agents start.
- The Lead verifies each step visually with Playwright (headless Chromium + SwiftShader WebGL) screenshots before handing it to the owner (see §10).
- Every owner decision is recorded (history in `docs/spec/90-history.md`, current truth here).

## 3. Scope: stages and missions
The **lobby** shows 6 portals in an arc. Stage 1 is always unlocked; stage N unlocks when stage N−1 is completed (`isStageUnlocked`). Exit portals and the victory portal open when their own stage is completed (`isStageCleared`). Only in showcase mode (§11) are all of them open from the start. Missions are shown to the kid **numbered per stage** ("Мисия 1…"), independent of their internal id.

| Stage (id, scene) | Name / setting | Colour | Missions (internal id → shown as) | Topic |
|---|---|---|---|---|
| 1 `academy` | "Академия на паролите": castle academy courtyard | blue | 1 "Слабата парола" → 1 · 2 "Създай защита(та)" → 2 · 3 "Тайната на акаунта" → 3 · **10 "Двойна защита"** → 4 | weak vs strong passwords, building a strong password, never share your password (hooded scammer NPC, timer), 2FA |
| 2 `messages` | "Свят на съобщенията": town square + "Сигурен интернет" gate | purple | 4 "Открий измамното съобщение" (collect 4 scrolls first) · 5 "Пощенската кутия" · 6 "Непознат в чата" | realistic phishing SMS/email, inbox sorting, stranger in chat |
| 3 `privacy` | "Свят на личните данни": "Градината на тайните" garden with vault | green | 7 "Кое е лично?" · 8 "Безопасният профил" · 9 "Снимката издава" | what's private, safe profile (mandatory field → made-up city), photos that reveal location |
| 4 `scams` | "Свят на измамите": "Панаирът" fair | orange | 11 "Изскачащите прозорци" · 12 "Търговецът" · 13 "Истинският сайт" | pop-ups, in-game trade scams, identical look-alike sites/emails/chats |
| 5 `browsing` | "Свят на безопасното сърфиране": "Пристанището на компаса" harbour | silver-white / sea blue | 14 "Компасът на търсенето" · 15 "Спасителят" · 16 "Истина или измислица?" | safe search/ads/clickbait, upsetting content & cyberbullying, true vs made-up news |
| 6 `final` | "Финално предизвикателство": "Цитаделата" citadel, golden hour | gold | 17 "Портата с паролата" · 18 "Лабиринтът на измамите" · 19 "Битката с Глич" + certificate | recap quiz, realistic mixed scam maze, boss fight vs Глич |

- Each stage scene has: the robot (scene-specific lines), the stations (glowing ring + floating title sign), stage-specific NPCs, a **back-to-lobby gate** behind spawn, and an **exit portal** that is locked until the stage is completed ("Завърши трите мисии…" / then "Очаквай следващото приключение!"). In the final stage a golden **victory portal** appears after completion.
- **Game complete** (stage 6 completed): the lobby shows fireworks, the subtitle "6/6 — Ти си Кибер герой! 🏆" and a congratulating robot. The certificate "Кибер герой / Кибер героиня" can be downloaded as a PNG.
- Full scene details: 02a/02b. Full mission content: 05a/05b.

## 4. Progress, rewards and saving
- localStorage `cyberquest.progress.v1`: `{ v:1, xp, coins, gems, level, stagesUnlocked[], stagesCompleted[], missions{1..19: bool} }`. Parsing is safe: anything invalid falls back to defaults.
- Start: xp 0, coins 0, gems 0, level 1, stage 1 unlocked.
- **Rewards only on the first completion** of a mission: +100 XP, +25 coins, +1 gem if completed **perfectly** (no mistakes; each mission defines "perfect"). Replays show "само за упражнение" (practice only) and give nothing.
- Level = 1 + floor(xp / 300). The XP bar shows xp mod 300 out of 300.
- **Stage ↔ missions map is explicit** (`STAGE_MISSIONS`): 1 → [1,2,3,10], 2 → [4,5,6], 3 → [7,8,9], 4 → [11,12,13], 5 → [14,15,16], 6 → [17,18,19]. When all missions of a stage are done for the first time, the stage is added to `stagesCompleted`, stage+1 to `stagesUnlocked`, and a per-stage celebration screen is shown.
- `stagesCompleted` is never revoked. Portal and exit unlocks check `stagesCompleted.includes(stage)` (through `isStageUnlocked` / `isStageCleared`, which also open everything in showcase mode), not "all missions done", so older saves stay valid when missions are added (M10 was added later and is a bonus for old saves).
- Other storage keys: `cyberquest.profile.v1` (hero: gender + colours), `cyberquest.audio.v1` (music/sfx toggles + volumes).

## 5. Design rules (standing rules, apply everywhere)
1. **Answers are neutral until answered.** Answer buttons and their number/letter badges share one neutral style. Only feedback after answering is coloured (green correct, red wrong).
2. **Shuffle options.** The safe answer must not stand out by position or by being the longest.
3. **Realistic scams.** Fakes look identical to the real thing. Teach the real signals: the domain (the part right before the first "/"), subdomain tricks, look-alike letters (rn≈m), the sender address or number, "not in contacts", certificate owner, what is being asked (codes, passwords). The padlock does not mean the site is real.
4. **Who is really behind it.** In comparison exercises the kid also identifies the true owner/sender, shown as "Показва се като → Всъщност е" (shows up as → actually is).
5. **Hints:** the side-by-side comparison (M13) has a specific hint only in rounds 1–2 and generic rotating tips afterwards (no magnifier). Other missions keep their hints (e.g. M4 red flags, M9 "Подсказка").
6. **"Провери" (check) is never a mistake.** Checking is praised, then the answer is revealed.
7. **Never click links in messages, even from friends** (accounts get hacked). Check another way: call or ask in person, and tell an adult.
8. **Money is in euro** (Bulgaria uses the euro since 2026-01-01), Bulgarian format "19,99 €".
9. **No real data, no brands, no free text.** Mandatory fields are filled with made-up data ("Вълшебноград").
10. **Gendered Bulgarian text.** Everything that addresses the player uses `g(masculine, feminine)` from the hero profile (готов/готова, сигурен/сигурна, сам/сама, добре дошъл/дошла, герой/героиня, научил/научила…) and updates live when the hero is switched.
11. **Spacing:** levels feel roomy. Play area ≈ 40–44 × 34–36 m, mission stations ≥ 8–10 m apart, the nearest station ≥ 8 m from spawn, and signs don't overlap from the spawn camera.
12. **Mission signs render on top** of world geometry (depthTest off, high renderOrder) so props never hide them.
13. **Speech bubbles** sit centred above the speaker's head with the tail pointing down, and hide while a mission panel or modal is open.
14. **Timers:** if the timer expires without an answer, the mission fails (fail screen „⏰ Времето изтече!“, „Опитай пак“ / „Затвори“, no rewards, not completed). Wrong answers are explained and the mission continues.

## 6. Visual direction
- **Look:** bright, warm, kid-friendly **stylized-textured** 3D (not flat low-poly). CC0 PBR textures (Poly Haven) tinted warm and bright; HDRI sky and environment lighting; soft shadows; ambient occlusion (N8AO); bloom on glowing elements; bevelled/rounded procedural geometry; instanced swaying grass; procedural trees and houses. Realistic **Poly Haven props** (lamps, benches, barrels, crates, planters, lanterns, rocks, fire pits) are mixed in. The owner rejected flat KayKit scenery as a step back.
- **Reference mockups** (`reference/`): `lobby.png` (lobby target), `academy.png` (stage 1), `mission3_npc.png` (M3 UI), `hub_alt.png` (stage 2 town style). (mockups removed from the repo — see THIRD_PARTY_LICENSES.md)
- **Unique procedural pieces** (built in code, not from packs): portals, mission stations (pedestal + glowing ring + hologram symbol + sign), academy facade and shield emblem, castle backdrops, vault, Ferris wheel and wheel of fortune, lighthouse, piers and boats, the robot, Глич, and both player characters.
- Details: 01 (materials, lighting), 02a/02b (each scene), 03 (characters).

## 7. Characters
- **Player:** a procedural cartoon kid with big expressive eyes (with blink), eyebrows, blush, an open smile, and a glowing shield backpack. **Boy**: curly fluffy brown hair, blue hoodie. **Girl**: smooth hair, side fringe, big pigtails with purple bows, purple hoodie and skirt. The design came from the owner's daughter's feedback ("give him a mouth and beautiful hair").
- **Hero picker:** first launch shows "Cyber Quest — Избери своя герой!" with Момче/Момиче cards, a large drag-to-rotate 3D preview, colour swatches (Суитшърт 8, Коса 7, Кожа 5 inclusive tones, Обувки 7), "🎲 Изненадай ме" and "Започни!". Clicking the HUD avatar reopens it as "Смени героя".
- **Robot:** white floating helper with a dark visor, cyan happy eyes, antennae and a chest shield. Speaks scene-specific lines; E cycles lines.
- **NPCs:** hooded scammer (KayKit Rogue_Hooded, purple cloak, stage 1), "Геймър" stranger (stage 2), "Търговеца" merchant (stage 4), "Спасителя" lifeguard (stage 5), **Глич** (stage 6: cute purple pixel-cube glitch creature; bursts into harmless pixel sparks when defeated).
- Details: 03.

## 8. HUD and UI (summary)
Top-left: avatar (clickable) + "Ниво N" + XP bar; mission card in stages. Top-centre: title banner + subtitle (+ "Етапи: N/6 отключени" in the lobby). Top-right: coins, gems, settings ⚙, round minimap. Bottom-left: controls panel (WASD Движение / mouse Гледай / E Взаимодействай). Bottom-right: decorative Инвентар / Постижения / Карта buttons ("Скоро!"). Centre-bottom: interact prompt "Натисни E, за да взаимодействаш". Toasts, fade transitions, settings modal (Музика/Звуци toggles + volume, "Нулирай прогреса" with confirm). Style: dark-navy translucent rounded panels, light-blue glow borders, Nunito (Cyrillic), gold titles. Details: 04.

## 9. Audio
Procedural only (asset sites were blocked): **ZzFX** sound effects (soft, kid-friendly; wrong answer = gentle "boop") for steps, interact, portal, locked, correct/wrong, coins, level-up, fanfare, Глич hit/heal, pop-up poof, keypad, collect, toasts. **Web Audio music**: a 16-bar loop per scene with its own key, tempo and timbre, crossfading between scenes and ducked ~50% under mission panels. Starts only after the first user gesture. The owner judged it "decent". Details: `src/audio/` and 01.

## 10. Asset pipeline: how to download and rebuild
Everything the game needs at runtime is **committed** in `public/assets/` (textures, HDRI, icons, optimized .glb models). A fresh clone runs with `npm install && npm run dev`. The steps below are only needed to change or rebuild models.

| What | Where it comes from | Raw download (gitignored) | Runtime copy (committed) |
|---|---|---|---|
| PBR textures (patterned_paving_02 2k; rectangular_paving, castle_wall_varriation, leafy_grass, brown_planks_05, roof_slates_02 1k; diff/nor_gl/arm) + HDRI kloofendal_48d_partly_cloudy_puresky (1k .hdr lighting, 2k background) | Poly Haven API (`https://api.polyhaven.com/files/<name>`); `node scripts/optimize-textures.mjs` (`npm run assets:optimize`) downloads the originals if missing and writes the runtime copies | `assets_raw/polyhaven-src/` (JPG textures, 2k .hdr) | textures as `.webp` in `public/assets/textures/` (4.3 MB), `public/assets/hdri/` = 1k `.hdr` + 2k LDR sky `.jpg` (190 KB) |
| HUD icons (coin, gem_stone, gear, backpack, trophy, world_map, wrapped_gift, stopwatch, locked, shield, star, envelope, warning, check_mark_button, robot) | github.com/microsoft/fluentui-emoji, `assets/<Name>/3D/<name>_3d.png` | — | `public/assets/icons/` |
| Realistic props (18) | Poly Haven API, list in `scripts/polyhaven-list.mjs` | `assets_raw/polyhaven/<name>/` | `public/assets/models/polyhaven/*.glb` |
| Hooded NPC (Rogue_Hooded) | github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | `assets_raw/KayKit-Character-Pack-Adventures-1.0/` | `public/assets/models/characters/Rogue_Hooded.glb` |
| Font | npm `@fontsource/nunito` | node_modules | bundled |
| Sound | npm `zzfx` + procedural music in `src/audio/` | node_modules | bundled |

**Rebuild models:**
1. `npm install` (dev deps: @gltf-transform/*, meshoptimizer, sharp).
2. `npm run assets:fetch` clones the KayKit character pack and downloads the Poly Haven props (1k glTF) into `assets_raw/`. It skips anything already there. Needs network access to github.com and api.polyhaven.com / dl.polyhaven.org.
3. `npm run assets:build` runs `scripts/build-models.mjs`: weld, simplify (≤15k triangles, plants ≤20k), 512 px WebP textures, meshopt compression, 1 .glb per model. It keeps 5 animations on the NPC (Idle, Unarmed_Idle, Interact, Walking_A, Cheer) and drops its weapons.
4. Commit the changed files in `public/assets/models/` and update `THIRD_PARTY_LICENSES.md` for any added or removed model.

**Adding a Poly Haven prop:** check the exact name in `https://api.polyhaven.com/assets?t=models`, add it to `scripts/polyhaven-list.mjs`, run steps 2–3, then use it via `src/game/models.tsx`. Never use Poly Haven trees (60–200 MB each).
**Network note:** kenney.nl, quaternius.com, itch.io, opengameart.org are blocked by the corporate proxy where this was built. Poly Haven, GitHub, npm and jsDelivr work.

## 11. Development workflow
- `npm run dev` (port 5173), `npm run build` (tsc + vite), `npm test` (vitest unit tests, since 2026-12-13). Dev-only shortcuts: Shift+1…9 / Shift+0 open missions 1–10, Alt+1…9 open missions 11–19.
- **Showcase mode** (added 2026-12-13, user guide `SHOWCASE.md`, architecture 01 §18.1): a scripted autopilot tour through the real game for an automated promo video. It is **off by default** and turns on only with `?showcase=1` (optional `step`, `autoplay`, `seed`). In that mode every portal is open, the save data lives only in memory (the player's real `localStorage` is never read or written), random shuffles are seeded, and the tour plays M5, M7, M12 and M19 plus two wrong-answer beats (`phishing-mistake`, `scams-mistake`) that are never scored. Without the parameter, normal play is unchanged. End-to-end check: `node tools/showcase-check.mjs` against `npm run dev`.
- **Visual verification** (Lead): Playwright with headless Chromium, flags `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, viewport 1600×900, `waitUntil: 'load'` (Vite HMR keeps the network busy), wait ~10–16 s for textures. Scenes and missions are switched from the test by importing the exact Vite module URL of `src/state/ui.ts` (taken from `performance.getEntriesByType('resource')`) and calling `goToScene()` / `openMission()`. SwiftShader runs at ~1–2 fps, so walking and E-interaction are verified by the owner on a real GPU. Starter script: `tools/shot.mjs`.
- **Repository:** github.com/stlevkov/cyberquest (private), branch `main`. Commit after every step.

## 12. Known issues (found while writing the rebuild spec, 2026-12-12)
The detailed docs describe the code as it is and mark each deviation "⚠ Spec drift". The important ones:
1. ~~**`zzfx` is not declared in package.json** (it's only present in node_modules), so a fresh clone fails to build. → add the dependency.~~ fixed 2026-12-12
2. ~~**Mission numbering:** stages 2–3 showed global numbers ("Мисия 4…9")~~ fixed 2026-12-12 (panels, 3D signs, labels, robot hints).
3. ~~**Exit portals of stages 2 and 3** check "all missions done" instead of `stagesCompleted` (rule in §4).~~ fixed 2026-12-12
4. ~~**Exit portals never teleport:** they only show "Очаквай следващото приключение!", although stages 2–6 now exist. They should take the player to the next stage.~~ fixed 2026-12-12
5. ~~**Option shuffling missing** in M12, M14, M16~~ fixed 2026-12-12 (M12, M14 shuffled; M16 keeps the fixed Вярно/Измислица/Провери verdict buttons on purpose).
6. ~~**Stage 4 МАГАЗИН booth screens** still show the old red-flag M13 design (−90% badge, warning), not the side-by-side design.~~ fixed 2026-12-12
7. Minor: ~~the academy exit sign colour~~ fixed 2026-12-12; some dead code (listed in 01).

## 13. Touch devices and loading speed (owner approved 2026-12-12)
- **Touch detection (not by screen size):** (1) `matchMedia('(any-pointer: coarse)')` at start → touch controls on; (2) behaviour: the first `pointerdown` with `pointerType === 'touch'` turns them on, keyboard/mouse input turns them off (touchscreen laptops, tablets with keyboards); (3) Settings → "Управление: Автоматично / Клавиатура и мишка / Докосване", persisted. Screen size is only used for layout (compact HUD on small screens; "Завърти устройството" hint in portrait).
- **Touch controls:** left virtual joystick (move, analog speed), drag on the right half rotates the camera, big E button, optional fullscreen button, `touch-action: none` and no page zoom/scroll while playing. Controls panel bottom-left shows touch hints instead of WASD. Mission panels must have finger-sized targets (≥ 44 px).
- ~~**Loading speed:** per-scene code-splitting (lazy scenes + lazy mission panels), a smaller download for textures and the HDRI, and a loading screen with progress.~~ done 2026-12-12

## 14. Backlog
- ~~Touch controls for phones and tablets (on-screen joystick; only an E button exists).~~ done 2026-12-12
- ~~Initial load size: 2k HDRI and 2k paving textures, ~1.4 MB JS chunk (code-split per scene, compress textures).~~ done 2026-12-12
- Inventory / Achievements / Map buttons are decorative ("Скоро!").
- Not verified headlessly: certificate PNG download, Глич's defeat sequence, victory portal (the owner reported "it works so far").
