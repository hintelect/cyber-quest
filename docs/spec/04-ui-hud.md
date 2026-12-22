# 04 — UI & HUD (rebuild-grade spec)

Scope: everything that is DOM, not 3D: the in-game HUD, minimap, modals, start screen / hero picker, the fade overlay, the global CSS "kit", the mission-panel shell (host, shared pieces, result screen, confetti), and the certificate.
Describes what the code does today (not what REFINE_SPEC.md planned). Mission *bodies* (`Mission1..19.tsx` and their per-mission CSS) belong to the missions spec; this file covers the shell they plug into.

Source map

| Part | Files |
|---|---|
| App composition | `src/App.tsx`, `src/main.tsx`, `index.html` |
| HUD | `src/ui/Hud.tsx`, `src/ui/Avatar.tsx` |
| Minimap | `src/ui/Minimap.tsx` |
| Modals | `src/ui/Modals.tsx` |
| Start screen + hero picker | `src/ui/StartScreen.tsx`, `src/ui/HeroPicker.tsx` |
| Loading overlay | `src/ui/LoadingOverlay.tsx`, `src/ui/loading.css`, `src/state/loading.ts` |
| Global CSS kit | `src/index.css` (Tailwind v4 via `@import "tailwindcss"`) |
| Mission shell | `src/ui/missions/MissionHost.tsx`, `shared.tsx`, `realCards.tsx`, `missions.css` |
| Certificate | `src/ui/missions/Certificate.tsx` |
| State used by the UI | `src/state/ui.ts`, `src/state/progress.ts`, `src/state/profile.ts`, `src/audio/settings.ts` |

---

## 1. App composition, layering, input ownership

### 1.1 Mount tree (`src/App.tsx`, `src/main.tsx`)
```
<StrictMode>
 <App>                                   div.fixed.inset-0
   <Canvas ...>                          main R3F canvas (see scene specs); scene switch lobby|academy|messages|privacy|scams|browsing|final
   <Hud/>                                DOM overlay, fixed, z-10
   <StartScreen/>                        DOM overlay, fixed, z-60, rendered only while profile.gender === null
   <LoadingOverlay/>                     DOM overlay, fixed, z-90, visible while a scene is loading (3.11)
```
- `main.tsx` imports the fonts (see 2.2) and `./index.css`. `initAudio()` is called once in an effect.
- Canvas props: `shadows="percentage"`, `dpr=[1,1.75]`, camera `{fov:52, near:0.3, far:600, position:[0,2.5,5.6]}`, `gl={{antialias:false, toneMapping:NoToneMapping, powerPreference:'high-performance'}}`.
- `index.html`: `<html lang="bg">`, viewport `width=device-width, initial-scale=1.0`, `<title>Cyber Quest</title>`, root `#root`.
- `html, body, #root`: `height:100%; margin:0; overflow:hidden; background:#8ec9ff; font-family:'Nunito', system-ui, sans-serif`. (Page never scrolls.)

### 1.2 Z-order (back to front)
| Layer | z | Notes |
|---|---|---|
| Main WebGL canvas | auto (bottom) | |
| Robot speech bubble (drei `<Html>`, `zIndexRange=[5,0]`) | 5..0 | inside the canvas DOM; hidden (component returns null) when a mission or modal is open |
| HUD root `.hud` | `z-10`, `fixed inset-0`, `pointer-events-none`, `overflow:hidden` | creates a stacking context; everything below is inside it |
| – HUD widgets (XP, banner, minimap...) | auto | interactive widgets add `pointer-events-auto` |
| – Toasts, Interact prompt | auto | no pointer events |
| – Mission backdrop `.mx-backdrop` | `z-index:20`, `pointer-events:auto` | covers the whole HUD |
| – Modal `Backdrop` | `z-40`, `pointer-events-auto` | settings / reset / hero |
| – Fade overlay | `z-50` | white; `pointer-events:auto` only while `transitioning` |
| Start screen | `z-[60]`, fixed | above everything incl. fade |
| Loading overlay `.cq-loading` | `z-index:90`, fixed | above everything, also above the start screen |

### 1.3 Input gating
`isInputBlocked()` (`state/ui.ts`) = `modal !== null || transitioning || activeMission !== null || profile.gender === null`. Movement, E-interaction and mouse-look must respect it. The mission backdrop (z 20, pointer-events auto) swallows mouse input so the camera does not turn while a mission is open. Interact prompt hides under the same conditions (3.9).

---

## 2. Design tokens & global CSS (`src/index.css`)

### 2.1 Scaling model
Everything in the HUD, modals and start screen is sized in **`em`**; the root element of each overlay sets `font-size`:
- `.hud` and StartScreen root: `font-size: clamp(10px, min(0.95vw, 1.75vh), 17px)`.
- `.mx-root` (mission panel): `font-size: clamp(11px, min(1.1vw, 1.8vh), 18px)`.
- Gotcha used all over the HUD: when an element sets its own `font-size` *and* em-based size/padding, those em values resolve against its OWN font-size (e.g. the mission-card "!" badge `h-[2.5em]` on an element with `text-[1.5em]` is 3.75 HUD-em). Reproduce visually, not literally.

### 2.2 Fonts
Nunito via `@fontsource/nunito`: imported subsets `latin-700/800/900` and `cyrillic-700/800/900` (no 400/600, no latin-ext). Stack: `'Nunito', system-ui, sans-serif`. Weights: `.hud` base 800; headings/numbers 900. Monospace stack for passwords/URLs/mail addresses: `ui-monospace, 'SF Mono', Menlo, Consolas, 'Courier New', monospace`. The robot bubble uses `font: 800 15px/1.25 'Nunito'` (fixed px, not em).

### 2.3 Palette (hex)
| Token | Hex / value | Use |
|---|---|---|
| Sky/page bg | `#8ec9ff` | html/body |
| Panel deep navy | `rgba(26,44,86,.82)→rgba(14,26,56,.86)` | `.hud-panel` |
| Pill navy | `rgba(30,50,96,.88)→rgba(14,26,58,.9)` | `.hud-pill` |
| Panel border blue | `rgba(120,190,255,.55)` (pill `.5`) | |
| Glow blue | `rgba(70,160,255,.35)` | |
| Gold text gradient | `#fff0a8 → #ffc83d (55%) → #f0961c` | `.title-gold` |
| Gold border | `#e7b94a` | `.title-banner` |
| Gold accent text | `#ffd75a` | card titles, prompt label, mission titles |
| Cyan accent text | `#8fe6ff` | "Мисии: x/y" |
| Soft text | `#e8f1ff` / `#cfe3ff` / `#9fc4ff` | body / sub / captions |
| Keycap face | `#ffffff → #cfdcf2`, text `#1b2d57`, bottom border `#8ea5cf` | |
| XP fill | `#7fe0ff → #2d9bff (55%) → #1a6df0` | |
| Minimap ring / avatar ring | `#3ea6ff` | |
| Focus ring | `0.18em solid #8fd6ff`, offset `0.12em` | all focusable HUD controls |
| Correct green | `#3fc656` (dot), `#5fe27a` (border), `#c9ffd5` (text) | |
| Wrong red | `#e5454c` (dot), `#ff7b7b` (border), `#ffd3d3` (text) | |
| Half/amber | `#ffcf5a` border, `#ffe9b0` text | |
| Red button | `#f2615c → #c4202a` ; close X `#f0524f → #c4202a` | |
| Blue button | `#4b9bff → #1f55c9` | |
| Green button | `#4fd35f → #228a34` | |
| Gold button | `#ffd75a → #f0961c`, text `#4a2a00` | |
| Mission panel bg | `rgba(30,52,104,.97) → rgba(14,26,60,.98)` | |
| Stage colours (STAGES) | 1 `#2b8cff`, 2 `#a855f7`, 3 `#3ddc4a`, 4 `#ff8a1f`, 5 `#dfe8f5`, 6 `#ffc83d` | `src/data/stages.ts` |

### 2.4 Component classes
All `0.14em`-style borders are em.

| Class | Definition |
|---|---|
| `.hud` | font Nunito, weight 800, color `#fff`, `user-select:none`; `.hud * {box-sizing:border-box}` |
| `.hud-panel` | gradient 180° navy (above); border `0.14em solid rgba(120,190,255,.55)`; radius `1.1em`; shadow `0 0 1.1em rgba(70,160,255,.35), inset 0 0 .9em rgba(90,170,255,.12), 0 .3em .8em rgba(0,0,0,.3)`; `backdrop-filter: blur(3px)` |
| `.hud-pill` | gradient navy; border `.12em solid rgba(120,190,255,.5)`; radius 999px; shadow `0 0 .8em rgba(70,160,255,.3), 0 .2em .5em rgba(0,0,0,.3)` |
| `.hud-text` | `text-shadow: 0 .08em .15em rgba(0,10,40,.6)` |
| `.keycap` | inline-flex centered; min-width `1.75em`, height `1.75em`, padding `0 .3em`; radius `.4em`; bg gradient `#fff→#cfdcf2`; color `#1b2d57`; weight 900; font-size `.95em`; `border-bottom:.2em solid #8ea5cf`; shadow `0 .12em .3em rgba(0,0,0,.35)`; no text-shadow |
| `.hud-btn` | `cursor:pointer`; transitions `.12s`; hover `translateY(-.08em) scale(1.04) brightness(1.12)`; active `translateY(.04em) scale(.97)`; focus-visible outline (focus ring above) |
| `.xp-fill` | gradient XP fill; shadow `0 0 .7em rgba(80,190,255,.8), inset 0 .12em .2em rgba(255,255,255,.5)`; `transition: width .9s cubic-bezier(.22,1,.36,1)` |
| `.title-banner` | gradient `#2a4378 → #1a2c57 (55%) → #14224a`; border `.16em solid #e7b94a`; radius `.9em`; shadow `0 0 1.2em rgba(255,200,80,.35), 0 .4em .9em rgba(0,0,0,.4), inset 0 0 .8em rgba(120,180,255,.2)` |
| `.title-gold` | weight 900; gold gradient clipped to text (`background-clip:text`, `color:transparent`); `-webkit-text-stroke:.03em rgba(90,45,0,.55)`; `filter: drop-shadow(0 .08em .1em rgba(60,30,0,.7))` |
| `.ribbon` | gradient `#32508c→#20376b`; top border `.12em rgba(150,205,255,.5)`; bottom `.12em rgba(8,18,50,.7)`; `clip-path: polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)` (swallow-tail ends); `filter: drop-shadow(0 .3em .4em rgba(0,0,0,.35))` |
| `.stage-btn` | gradient `rgba(38,62,118,.9)→rgba(16,30,66,.92)`; border `.14em rgba(130,200,255,.65)`; radius `1em`; shadow `0 0 1em rgba(70,160,255,.35), 0 .3em .7em rgba(0,0,0,.35)` |
| `.avatar-btn` | hover `scale(1.06) brightness(1.1) drop-shadow(0 0 .7em rgba(120,210,255,.95))`; active `scale(.97)`; focus outline radius 999px |
| `.hero-card` | radius `1.2em`; border `.2em rgba(130,190,255,.4)`; gradient `rgba(40,66,124,.85)→rgba(14,26,58,.92)`; shadow `0 .3em .8em rgba(0,0,0,.35)`; hover `translateY(-.12em) scale(1.02)`; **selected** (`aria-checked=true`): border `#ffd75a`, shadow `0 0 1.4em rgba(255,210,90,.85), inset 0 0 1em rgba(255,220,120,.22), 0 .3em .8em rgba(0,0,0,.35)` |
| `.swatch` | `1.9em` circle; border `.16em rgba(255,255,255,.55)`; shadow `0 .1em .3em rgba(0,0,0,.4)`; hover `scale(1.12)`; **selected**: border `#fff`, `scale(1.1)`, shadow `0 0 0 .16em #ffd75a, 0 0 .9em .15em rgba(255,210,90,.95)` |
| `.hero-big` | bg `radial-gradient(ellipse at 50% 35%, rgba(70,110,190,.55), rgba(14,26,58,.9))`; border `.2em rgba(130,190,255,.4)`; shadow `inset 0 0 1.2em rgba(90,170,255,.2), 0 .3em .8em rgba(0,0,0,.35)` |
| `.robot-bubble-anchor` | width `15em` (of 15px), `transform: translate(-50%, calc(-100% - .7em))`, pointer-events none |
| `.robot-bubble` | white bg, text `#14264f`, padding `.7em 1em`, radius `1.2em`, centered, shadow `0 .3em 1em rgba(0,20,60,.35)`, pop-in `.25s`; tail = 1.2em white square rotated 45° at `left: calc(50% - .6em); bottom:-.55em` |

### 2.5 Animations
| Name | Keyframes | Used |
|---|---|---|
| `pop-in` | from `opacity0, translateY(.6em) scale(.92)` → none | `.anim-pop` `.22s cubic-bezier(.2,1.3,.4,1)` (modals, start screen); `.anim-prompt` `.18s ease` |
| `toast-in` | 0% op0 `translateY(-.8em) scale(.92)`; 12% visible; 88% visible; 100% op0 `translateY(-.5em)` | `.anim-toast` `2.5s ease both` |
| `prompt-bob` | translateY 0 → -.25em → 0 | defined but unused |
| mission set | `mx-fade`, `mx-pop`, `mx-slide`, `mx-shake`(±.35em), `mx-pulse`(scale 1.06), `mx-bob`(-.25em), `mx-spin-in`, `mx-fall` | see 9 |

`prefers-reduced-motion: reduce` → mission panel animations shortened to `.01s` and confetti hidden (HUD itself has no reduced-motion handling).

---

## 3. HUD (`src/ui/Hud.tsx`)

`<Hud/>` = fixed overlay (`.hud pointer-events-none fixed inset-0 z-10 overflow-hidden`, inline font-size per 2.1). Children and absolute anchors (all in HUD-em):

| Widget | Anchor | Shown when |
|---|---|---|
| `XpPanel` | `left 1.6, top 1.2` | always |
| `MissionCard` | `left 1.6, top 8` | scene is one of the 6 stage scenes (not lobby) |
| `TitleBanner` | `left 50%, top .9`, `-translate-x-1/2` | always |
| `TopRight` (pills + settings + minimap) | `right 1.6, top 1.2` | always |
| `Controls` | `left 1.4, bottom 1.4` | always (keyboard hints, or touch hints when `touchActive`, see 3.10) |
| `TouchControls` | joystick zone bottom-left, `E` button bottom-right | `touchActive` and no modal / mission / start screen (3.10) |
| `RotateHint` | z-55 | `touchActive` and portrait (3.10) |
| `BottomButtons` | `right 1.4, bottom 1.4` | always |
| `Toasts` | `left 50%, top 24%` | toasts exist |
| `MissionHost` | backdrop z 20 | `activeMission !== null` |
| `InteractPrompt` | `bottom 17%`, centered | see 3.9 |
| `SettingsModal` / `ConfirmResetModal` / `HeroModal` | z-40 | `modal === 'settings' / 'confirmReset' / 'hero'` |
| `FadeOverlay` | z-50 | always mounted |

Hud also owns a window `keydown` listener: **Esc closes any open modal** (`closeModal()`, `preventDefault`).
Touch detection: `useInput(s => s.touchActive)` (`src/state/input.ts`, see 01 §9.1 "Input system"): `(any-pointer: coarse)` at start, then the last used device (touch pointerdown → on; mouse pointerdown / movement key → off), overridable in Settings. Anchors add the safe-area insets (`--sa-t/r/b/l` = `env(safe-area-inset-*)`, defined on `.hud`). Compact layout (`useCompact()`: `(max-width: 900px), (max-height: 500px)`) shrinks the banner (shield 2em, title 1.6em, ribbon 0.95em, stage counter hidden), makes the mission card a collapsible chip (`Мисии: n/m`, tap to expand/collapse, card at `top 7.6em`), the minimap 6em instead of 8.4em, and the bottom buttons icon-only 4.8em squares. Narrow screens (`useNarrow()`: `max-width: 480px`, phone portrait): XP bar `10em`, smaller coin/gem pills, no fullscreen button, the title banner moves below the top row (`top 7.4em`, `max-width: 100% − 16em`, title `1.05em`, ribbon `0.8em`) and the mission card to `top 12.5em`, so nothing overlaps at 360–390 px.

### 3.1 XP panel (avatar + level + XP bar)
Layout: flex row. `<button aria-label="Смени героя" class="avatar-btn pointer-events-auto shrink-0 rounded-full">` containing `<Avatar/>` (section 8) → `openModal('hero')`.
Right column (`-ml-[0.9em]` so it tucks under the avatar ring, `gap .35em`, `pt .2em`):
1. Level pill: `.hud-pill .hud-text`, `self-start`, `ml .1em`, padding `py .15em, pl 1.9em, pr 1.3em`, `font-size 1.35em`, weight 900, line-height 1.3. Text: `Ниво {stage}`, where `stage` is the world stage of the current scene (`SCENE_DEFS[scene].stage`) or, in the lobby (no stage), `max(stagesUnlocked)`. The level pill tooltip/aria-label is `Ниво = светът, в който си`.
2. XP bar: `.hud-pill`, `h 1.9em, w 14.5em, pl 1.9em`, overflow hidden. Track = absolute `inset-y .25em, left 1.7em, right .3em`, radius full, bg `rgba(5,12,34,.6)`. Fill `.xp-fill` width `(xp % 300)/300*100%`. Label centered over the whole pill (`pl 1.2em`), 1em weight 900: `Ранг {level} · {xp % 300} / 300 XP`.
Data: `level` = the XP rank (= `1 + floor(xp/300)`; it is the rank, no longer the pill number), `xp`; `XP_PER_LEVEL = 300` (`state/progress.ts`).

### 3.2 Title banner (per scene) — exact strings
Structure (column, centered):
1. `.title-banner` (flex, gap `.6em`, padding `.35em 1.8em`): shield icon `/assets/icons/shield.png` `2.9em×2.9em` with `drop-shadow(0 0 .5em rgba(80,180,255,.9))`, then `<span class="title-gold">` at `2.5em`, line-height 1.1, `tracking-wide`.
2. `.ribbon .hud-text` (margin-top `-.35em`, padding `.55em 3.2em`, `1.25em`, weight 800) = subtitle.
3. Lobby only: `.hud-pill .hud-text` (`mt .55em`, padding `.15em 1.1em`, `.95em`) = stage counter.

| `scene` | Title (gold) | Subtitle (ribbon) |
|---|---|---|
| lobby | `Cyber Quest` | `Избери етап, за да започнеш!`; once `stagesCompleted` includes 6: `g('6/6 — Ти си Кибер герой! 🏆', '6/6 — Ти си Кибер героиня! 🏆')` |
| academy | `Академия на паролите` | `Етап 1: Сигурни пароли` |
| messages | `Свят на съобщенията` | `Етап 2: Безопасни съобщения` |
| privacy | `Свят на личните данни` | `Етап 3: Пази личните си данни` |
| scams | `Свят на измамите` | `Етап 4: Не се хващай на измами` |
| browsing | `Свят на безопасното сърфиране` | `Етап 5: Сърфирай безопасно` |
| final | `Финално предизвикателство` | `Етап 6: Победи Глич` |

Stage counter (lobby only): `Етапи: {unlocked}/{STAGES.length} отключени` where `unlocked` = number of stages with `isStageUnlocked(id, stagesCompleted)` (stage 1 always; stage N when N-1 completed; all 6 in showcase mode); total = 6.

### 3.3 Mission card (top-left, stage scenes only; `MissionCard({stage})`)
`.hud-panel`, `w 24em`, flex `items-start gap .8em`, padding `.7em 1em`. Left: gold "!" badge — circle, `border .14em #fff2b0`, `radial-gradient(circle at 35% 30%, #ffe680, #f5a623)`, glow `0 0 .7em rgba(255,200,60,.6)`, text color `#5a3a00`, font `1.5em`/900, `mt .15em`. Right column:
- title: `1.2em` 900, color `#ffd75a`;
- text: `.95em` 700-ish (`font-bold`), `#e8f1ff`, `mt .2em`;
- `Мисии: {done}/{total}` — `1em` 900 `#8fe6ff`, `mt .4em`. `done` = count of `missionsOfStage(stage)` with `missions[id]` true; total = 4 for stage 1, else 3.
- Stage 2 only, while mission 4 not done: `Съобщения: {found}/4` (`found = scrollsFound.length`, `SCROLL_COUNT = 4`), `1em` 900 `#ffd75a`.

| Stage | Title | Text |
|---|---|---|
| 1 | `Етап 1: Сигурни пароли` | `Научи как да създаваш силни пароли и да ги пазиш!` |
| 2 | `Етап 2: Безопасни съобщения` | `Разпознай измамните съобщения и пази се от непознати!` |
| 3 | `Етап 3: Пази личните си данни` | `Научи кои данни са лични и как да ги пазиш!` |
| 4 | `Етап 4: Не се хващай на измами` | `Разпознай измамите в игрите и в интернет!` |
| 5 | `Етап 5: Сърфирай безопасно` | `Научи как да търсиш, да проверяваш и кога да повикаш помощ!` |
| 6 | `Етап 6: Победи Глич` | `Покажи всичко, което научи, и победи Глич!` |

Stage→missions (`STAGE_MISSIONS`): 1=[1,2,3,10], 2=[4,5,6], 3=[7,8,9], 4=[11,12,13], 5=[14,15,16], 6=[17,18,19].

### 3.4 Top-right cluster
Column `items-end gap .8em`:
- Row `gap .9em`: coin pill, gem pill, settings button.
- Below: `<Minimap/>` (section 4).

`Pill({src,value})`: `.hud-pill`, `relative flex h 2.3em min-w 6.3em items-center justify-end pr 1.1em pl 2em`. Icon absolute `-left .25em`, vertically centered, `2.9em×2.9em`, `drop-shadow(0 .1em .2em rgba(0,0,0,.5))`. Value `1.4em` 900. Icons: `coin.png` (value = `coins`), `gem_stone.png` (value = `gems`). Both under `/assets/icons/`.
Settings button: `aria-label="Настройки"`, `hud-btn pointer-events-auto`, `3.2em` circle, border `.14em rgba(130,200,255,.6)`, bg `linear-gradient(180deg, rgba(40,64,120,.92), rgba(16,30,66,.94))`, shadow `0 0 .9em rgba(70,160,255,.4)`, icon `gear.png` `2.1em`; click → `openModal('settings')`.

### 3.5 Controls panel (bottom-left)
`.hud-panel`, grid `grid-cols-[7.8em_auto]`, `gap-x .7em, gap-y .5em`, padding `.9em 1.2em`, font `1.05em`; left cell centered, right cell `.hud-text`:
| Left | Right |
|---|---|
| four keycaps `W` `A` `S` `D` (gap `.2em`) | `Движение` |
| mouse icon (SVG below) | `Гледай` |
| keycap `E` | `Взаимодействай` |
Mouse SVG: `viewBox 0 0 24 32`, size `1.5em × 2em`: `rect x2 y2 w20 h28 rx10 fill #f2f7ff stroke #8ea5cf sw2`; `path M12 2 V14 M2 14 H22 stroke #8ea5cf sw1.8`; left-button `path M12 2 A10 12 0 0 0 2 14 H12 Z fill #7fb6ff`.
(The hint shows WASD only; `src/game/Player.tsx` also binds the arrow keys — see the movement spec.)

### 3.6 Bottom buttons (bottom-right)
Flex `gap .8em`; three `button.stage-btn.hud-btn.pointer-events-auto`, `w 6.2em h 6em`, column centered, `gap .1em`; icon `3.4em` with `drop-shadow(0 .15em .2em rgba(0,0,0,.45))`; label `.hud-text .9em` weight 800. Items: `backpack.png` → `Инвентар`; `trophy.png` → `Постижения`; `world_map.png` → `Карта`. All three only call `showToast('Скоро!')` (decorative; no inventory/achievements/map system exists).

### 3.7 Toasts
Store: `toasts: {id, text}[]`; `showToast(text, ms = 2500)` appends `{id: ++counter, text}` after keeping only the last 2 existing (max 3 visible) and removes it after `ms` via `setTimeout`. Render (`Toasts`): absolute `left 50% top 24%`, `-translate-x-1/2`, column, `gap .5em`; each item `.anim-toast .hud-panel .hud-text`, `nowrap`, padding `.7em 1.6em`, `1.3em` 900. CSS animation lasts 2.5 s regardless of `ms` (longer toasts, e.g. 3200 ms, vanish visually at 2.5 s). Toasts have no z-index of their own, so an open mission (z 20) or modal (z 40) covers them.

Every toast string in the game:
| Text | Source |
|---|---|
| `Скоро!` | `Hud.tsx` bottom buttons |
| `Прогресът е нулиран` | `Modals.tsx` after reset |
| `Този етап е заключен 🔒` | `scenes/LobbyScene.tsx` locked portal |
| `Очаквай следващото приключение!` | lobby (unlocked-but-unbuilt portal) and every stage exit portal when the stage is complete (Academy/Messages/Privacy/Scams/Browsing scenes) |
| `Порталът е отворен!` | `AcademyScene.tsx` when the last stage-1 mission completes |
| `Завърши мисиите в Академията, за да отключиш портала!` | `AcademyScene.tsx` exit portal while locked |
| `Завърши трите мисии, за да отключиш портала!` | Messages/Privacy/Scams/Browsing scenes exit portal while locked |
| `Намери още {SCROLL_COUNT - n} съобщения в града!` | `MessagesScene.tsx` station M4 before all 4 scrolls found (never in showcase mode) |
| `Намери съобщение! ({n}/4)` | `MessagesScene.tsx` per scroll collected |
| `Всички са намерени! Отиди до дъската за обяви.` (ms 3200) | `MessagesScene.tsx` after 4th scroll |
Audio hook (`audio/index.ts`): a new toast plays SFX `locked` if text matches `/заключен|Завърши/`, none if it starts with `Намери съобщение`, otherwise `toast`.

### 3.8 Fade overlay
`div.absolute.inset-0.z-50.bg-white`, `opacity: fade`, `transition: opacity 450ms ease`, `pointer-events: transitioning ? 'auto' : 'none'`.
`transitionTo(cb, ms=450)` (`state/ui.ts`): ignored if already transitioning; sets `{transitioning:true, fade:1}`; after `ms+60` (510 ms) runs `cb()` (e.g. `goToScene` sets `scene` and clears `nearby`); 200 ms later `fade:0`; at `200+ms` (650 ms after cb) `transitioning:false`. Total ≈ 1.16 s; input blocked throughout. `goToScene(scene)` = `transitionTo(() => setState({scene, nearby:null}))`. Audio: SFX `portal` when transitioning turns true.

### 3.11 Loading overlay (`src/ui/LoadingOverlay.tsx`, `loading.css`; mounted in `App`, outside `.hud`)
Branded full-screen screen shown while the first scene and any later scene are loading (logic in 01 section 3.4).
- Layout: `.cq-loading` fixed, `z-index 90`, centred column, font-size `clamp(10px, min(0.95vw, 1.75vh), 17px)`, sky-blue gradient (`#5db4ff → #8ec9ff → #c4def2`, radial white glow), `cursor: progress`.
- Content, top to bottom: banner `.cq-banner` (dark-blue gradient, gold 0.16em border, same look as the start-screen title) with the gold text `Cyber Quest` (3em, weight 900); robot icon `/assets/icons/robot.png` 5.2em with a bobbing animation (`cq-bob` 1.1 s, translateY −0.45em, rotate ±2deg); progress bar `.cq-bar` (width `min(24em, 72vw)`, dark pill with blue border, fill = the `.xp-fill` blue gradient, `transition: width 260ms`); text `Зареждане… NN%` (1.35em).
- Behaviour: first load shows immediately; scene switches show it after a 140 ms delay and fade it in/out (opacity 280-300 ms); `role="status"` `aria-live="polite"`; with `prefers-reduced-motion` the bobbing stops and transitions are instant. Mission panels use their own tiny fallback text `Зареждане…` (centred, `role="status"`) while their chunk loads.

### 3.9 Interact prompt + mobile E button (`InteractPrompt({touch})`)
Rendered only when `ui.nearby != null` AND NOT (`modal !== null || transitioning || activeMission !== null`).
- Pill: wrapper `absolute bottom-[17%] left-1/2 -translate-x-1/2`; inner `.anim-prompt .hud-panel`, column centered, padding `.55em 1.6em`.
  - Row 1 (`1.15em`, gap `.6em`): `<span hud-text>Натисни</span> [E keycap] <span hud-text>, за да взаимодействаш</span>`.
  - Row 2: `nearby.label` — `1.05em` 900 `#ffd75a` (labels come from interactables, e.g. `Робот помощник`, portal/stage names).
- On touch (`touchActive`) the keyboard prompt is not rendered; the label moves to the E button (3.10).
### 3.10 Touch UI (`src/ui/TouchControls.tsx`)
- **Joystick**: an invisible `touch-none` zone (left 46 %, bottom 62 % of the screen, `pointer-events-auto`). `pointerdown` places the base (120 px, translucent blue ring) under the thumb (kept inside the zone) with a 56 px knob; the knob follows within 48 px; vector = offset/48, dead zone 0.12 re-mapped so speed starts at 0; written to `useInput.joy` (no re-render). `pointerId` is tracked (multi-touch safe: the right thumb drags the camera on the canvas at the same time); release/cancel/lost capture zeroes the vector, and unmounting (modal, mission) resets it. When idle a faint fixed base is drawn to the right of the Controls panel (`left = 1.4em + 19em + 14px`).
- **E button**: bottom-right above the bottom buttons (`bottom = 1.4em + 6.2em/4.8em compact + 12px`), 84 px (68 px compact) round, dimmed when nothing is near, pulsing (`.e-pulse`, bright blue) when `nearby` exists, label pill (`nearby.label`) above it; `onPointerDown` → `triggerInteract()`.
- **Fullscreen button**: circle next to the settings gear (only when `touchActive` and `requestFullscreen`/`webkitRequestFullscreen` exists, so hidden on iPhone); toggles `document.documentElement.requestFullscreen()`.
- **Controls panel on touch** (`w 19em`, rows): `🕹️ Движение`, `👆 Гледай (плъзни вдясно)`, `[E] Взаимодействай`.
- **RotateHint**: portrait + touch → full-screen overlay (z-55) `Завърти устройството хоризонтално 🔄` with the button `Играй така` (dismiss for the session).
- **Finger-sized targets (≥ 44 px)**: `html.touch-ui` (set by `input.ts`) enforces `min-height:44px` on `.hud-btn`, and `min 44 px` on mission buttons/answers/chips/keys/close in `missions.css`; hero swatches become 44×44 px hit areas with a smaller visual circle (`::before`, colour via `--c`), 8 px gaps, swatch column fixed at 252 px (5 per row); mission key hints (`.mx-keyhint`) are hidden. `Btn` and the settings rows have `min-h-[44px]`; HUD gear/avatar/fullscreen have `min 44 px`.

`nearby` is set each frame by `InteractionSystem` (nearest registered interactable within its `radius`); E key = `KeyE` non-repeat → `triggerInteract()`: if not input-blocked and `nearby`, plays SFX `interact` and runs its `onInteract`.

---

## 4. Minimap (`src/ui/Minimap.tsx`)

### 4.1 Container
`div.relative.rounded-full`, `width/height 8.4em`, `border .22em solid #3ea6ff`, `box-shadow 0 0 1em rgba(62,166,255,.7), 0 .3em .7em rgba(0,0,0,.35)`, bg `#10203f`. Child `<canvas>` 100%×100%, `border-radius:50%`, `display:block`. North badge: `span` absolute `left 50% top 0`, `-translate-x-1/2 -translate-y-[35%]`, `rounded-full`, padding-x `.5em`, `.8em` 900, line-height 1.3, bg `#16305f`, border `.12em solid #7cc4ff`, text `N`. The map is **north-up and fixed** (does not rotate; the arrow rotates). North = −Z = up.

### 4.2 Rendering algorithm
- Canvas logical size `SIZE = 120` css px; backing store `120*dpr` where `dpr = min(devicePixelRatio||1, 2)`. Each draw: `setTransform(dpr,0,0,dpr,0,0)`, `clearRect`, `save`, clip to circle centred `(60,60)` radius `59`.
- World→canvas: `mx(x) = 60 + (x - vx)*k`, `my(z) = 60 + (z - vz)*k` (+z is down). `k = (60 - 3)/r` px per metre, where `(vx, vz, r)` = scene view; lobby view = centre `(0,0)` (player-independent), `r = WORLD_R = 21`.
- The camera does NOT follow the player; the whole scene is always visible. Only the player arrow moves.
- Redraw: `setInterval(draw, 80)` ≈ 12.5 Hz, first draw immediate, cleared on unmount. Reads zustand `getState()` (progress, ui) and `runtime.player = {x,z,heading}` directly — no React re-render. Effect runs once (`[]`).
- Base fill each frame: radial gradient `#5fae48` (centre) → `#3e8a3a` (edge) over the whole square; then the scene-specific drawer; then the arrow.
- Marker sizes are in **canvas px** (not metres); areas (rects/circles with `*k`) are in metres.
- Player arrow: translate to `(mx(p.x), my(p.z))`, rotate by `atan2(sin h, -cos h)` (forward vector = `(sin h, cos h)` in x/z, map-up = −z), polygon `(0,-7) (5,5) (0,2) (-5,5)`, fill `#3db4ff`, stroke `#ffffff`, lineWidth `1.6`.
- Common station dot: circle radius `4.2`px, stroke `#10203f` lineWidth `1.5`; **filled gold `#ffc83d` when the mission is done**, otherwise the stage colour. (Exception: final scene inverts: gold when open, green `#3ddc4a` when done.) Locked exit portals are drawn at `globalAlpha 0.5` until their stage is complete. Every per-scene "until stage N completed" check below is `isStageCleared(N, stagesCompleted)` (01 §6.1), and lobby portal marks use `isStageUnlocked`, so in showcase mode (01 §18.1) every portal mark is drawn open and the victory portal is drawn. Lobby gate is always teal `#35d0c0`.

### 4.3 Per-scene drawers (layout constants come from `src/data/*Layout.ts` — see specs 02a/02b)
| Scene | View `(cx, cz, r)` | Drawn (in order) |
|---|---|---|
| lobby | (0,0,21) | terrace band: arc from `-π/2-1.5` to `-π/2+1.5`, radius `(TERRACE_RADIUS 17.9 + PLAZA_RADIUS 12)/2·k`, lineWidth `(17.9-12)·k`, `#a79a86`; plaza disc `PLAZA_RADIUS·k`, fill `#d9c3a1`, stroke `#b79c78` 1.5; emblem circles radius 4.4 m `#7f8fa8` and 2.2 m `#c8d6ea`; 6 portal dots (radius 4, stroke `#10203f` 1.5) at `arcPoint(PORTAL_ANGLES[i], PORTAL_RADIUS=17)` in `STAGES[i].color`, alpha 1 if unlocked else .55 (`PORTAL_ANGLES` = −40°…+40° in 6 steps) |
| academy | (0,−0.5,18) | courtyard rect `COURT` (fill `#d9c3a1`, stroke `#a58a66` 2, z0 extended by .7 / z1 by 1); building rect x −15.5, z −23, 31×9.4 m `#8c97b4` + door rect x −4, z −20, 8×6 `#3f7fe8`; `STATIONS` dots (`st.color`, gold when done); exit portal rect 6×12 px `#2b8cff` (alpha .5 until stage 1 completed); lobby gate rect 12×6 px `#35d0c0` |
| messages | (0,−1.4,24) | fenced grass rect `±FENCE_X` × `FENCE_Z0..Z1` fill `#7cc15f` stroke `#a58a66`; square disc `SQUARE.r` `#d9c3a1`; `PATH_STONES` 4×3 px rects; building `FOOTPRINTS` rects `#9a86c9`; `MSG_STATIONS` dots; castle gate rect 12×4 px `#2b8cff` (top), lobby gate 12×4 `#35d0c0`, exit portal 4×12 `#3ddc4a` (alpha .5 until all stage-2 missions done); unfound scrolls (only while mission 4 not done and < 4 found): gold dots radius 3 `#ffc83d` stroke `#7a4b00` 1.2 |
| privacy | (0,−0.4,22) | `PARK` rect `#6fbf5a` stroke `#2f7a3a`; `PATHS` polylines `#d9c3a1` round caps, width `max(2, w·k·.8)`; low `HEDGES` (not `tall`) lines `#2f8a3c` 2; `PADS` discs `#d9c3a1`; fountain `#58c4f0` radius `.85·r·k`; vault disc `VAULT.r` `#9aa7b4` stroke `#10203f` + green door dot radius 3 `#3ddc4a` at `(VAULT.x, VAULT.z+VAULT.r-0.6)`; `PRIV_STATIONS` (green `#3ddc4a`, gold when done); lobby gate 12×4 `#35d0c0` at `z−0.6`; exit portal 4×12 `#ff8a1f` (alpha .5 until all done) |
| scams | (0,0,25) | `FAIR` rect `#d9b27c` stroke `#8a6a4a`; `PATHS` `#efe0c4`; `PADS` `#efe0c4`; plaza wheel dot radius 2.5 `#e8344f`; `ROUND_TENTS` orange `#ff8a1f` discs radius `t.r·k·.8`; `BOOTHS` `#ffb066` radius 3.2; big tent rect `#c28bff` (`TENT.w×TENT.d`); banners 3×3 px `#ff8a1f` (skipped if `|x| > FAIR.x1`); `SCAM_STATIONS` orange; lobby gate; exit portal 4×12 `#dfe8f5` (alpha .5 until stage 4 completed) |
| browsing | (0,−1,26) | sea: radial gradient `#2fb6d6 → #1569b8` over the whole square; island `roundRect` `ISLAND` (hx,hz,r) fill `#f0d9a0` stroke `#f7fbff` 2.5; pier rect `#9a6a3c`; boardwalk `PATHS` `#b98650`; `PADS` `#b98650`; compass dot radius 3.4 `#dfe8f5` on `PADS[0]`; huts 5×5 px in `h.wall`, stroke `#10203f` 1; `BROWSE_STATIONS` `#2a8fd8`; lobby gate; exit 4×12 `#ffc83d` (alpha .5 until stage 5) |
| final | (0,0,25) | outer wall rect `#8a7556`; paved court `#e4cfa4` (`COURT_F`); 4 corner towers radius `3.3·k` `#c4553a`; `LAWNS` `#6fae52`; carpet rect `#b02a38` x −1.4..1.4, z from 2.4 to `zS-1.8`; maze rect (`MAZE` cols×rows×cell) fill `#2f8f3a` stroke `#1f6a2a`; arena disc `ARENA.r` `#9fb0d8` stroke `#ffc83d` 2 + 10-point gold star (outer 4.0 m, inner 1.8 m, start at −π/2); west gate rect `#7a5a34` 4×12 px; `FINAL_STATIONS` gold `#ffc83d`, done = green; lobby gate 12×4; victory portal 4×12 `#ffd24a` drawn only after stage 6 completed |
The scene drawer is chosen from `ui.scene` at every tick, so scene switches update the map within 80 ms.

---

## 5. Modals (`src/ui/Modals.tsx`)

State: `ui.modal: 'settings' | 'confirmReset' | 'hero' | null`; `openModal(m)`, `closeModal()`. Audio hook: SFX `open` when any modal opens, `close` when it closes.

### 5.1 `Backdrop({title, wide?, children})`
Full-HUD scrim: `absolute inset-0 z-40 grid place-items-center pointer-events-auto`, bg `rgba(4,10,30,.55)`. `onPointerDown` on the scrim itself (not the panel) → `closeModal()` (so clicking outside any modal, including the reset confirmation, closes it entirely). Dialog panel: `role="dialog" aria-modal="true" aria-label={title}`, `.anim-pop .hud-panel`, width `26em` (`52em` if `wide`), `max-width:92vw`, padding `1.5em 1.8em`. Heading `h2.title-gold` centered, `1.9em`, line-height tight, `mb .9em`. Esc closes (Hud listener).

### 5.2 `Btn({children,onClick,tone='blue'|'red'|'ghost',autoFocus})`
Full-width `.hud-btn .hud-text`, radius `.9em`, border `.14em solid rgba(255,255,255,.45)`, padding `.6em 1em`, `1.2em` 900, shadow `0 .25em 0 rgba(0,20,70,.45)`. Backgrounds: blue `linear-gradient(180deg,#5cc4ff,#2a7df0)`, red `…#ff8a7a,#e0443a`, ghost `…rgba(60,90,150,.9),rgba(30,52,100,.95)`.

### 5.3 Settings modal — title `Настройки`
Column `gap .8em` (in short landscape screens, `max-height: 500px`, the dialog is `60em` wide and a 3-column grid: sounds | Управление | reset + close; the dialog (`max-h-full`) scrolls vertically and respects safe-area padding):
1. `SoundRow label="Музика"` (bound to `musicOn/musicVolume`).
2. `SoundRow label="Звуци"` (bound to `sfxOn/sfxVolume`).
3. `Управление` group (`role=radiogroup`; three `role=radio` buttons, ≥ 44 px, selected = gold border): `Автоматично` / `Клавиатура и мишка` / `Докосване` → `setInputMode('auto'|'keyboard'|'touch')`, persisted under `cyberquest.input.v1`, default `auto`.
4. `Btn tone=red` `Нулирай прогреса` → `openModal('confirmReset')`.
5. `Btn` (autoFocus) `Затвори` → `closeModal()`.

`SoundRow`: box radius `.9em`, border `.12em solid rgba(130,200,255,.4)`, bg `rgba(10,22,54,.6)`, padding `.6em 1em`. Top: a full-width `role="switch" aria-checked` button with label (`1.2em` 900) left and a toggle right: track `3.4em×1.8em` radius full, `#4a5878` off / gradient `#58e08a→#25b858` on; knob `1.4em` white circle, `top .2em`, `left .2em` (off) / `1.8em` (on), animated. Below: `<input type=range min=0 max=100 step=5>` value `round(volume*100)`, `accent-color #58e08a`, `mt .5em`, `aria-label="{label}: сила на звука"`, disabled + `opacity .4` when the toggle is off; `onChange` → volume/100; `onPointerUp` → `play('tap')`.
Behaviour: music toggle → `setAudio({musicOn:!on})` then `play('tap')`; SFX toggle: when turning ON set `sfxOn:true` first then `play('tap')`; when turning OFF just set false (no click). Settings store (`src/audio/settings.ts`): key `cyberquest.audio.v1`, JSON `{musicOn, musicVolume, sfxOn, sfxVolume}`, defaults `true, .7, true, .7`, volumes clamped 0..1, persisted on every change; failures swallowed.

### 5.4 Confirm reset — title `g('Сигурен ли си?', 'Сигурна ли си?')`
Paragraph (centered, `1.1em`, bold, `mb 1.1em`): `Целият ти прогрес (точки, монети и мисии) ще бъде изтрит.`
Buttons (column, gap `.7em`):
- `Btn red` `Да, нулирай` → `useProgress.resetProgress()` (sets `defaultProgress()`: xp 0, coins 0, gems 0, level 1, stagesUnlocked [1], stagesCompleted [], all missions false; persisted automatically), `closeModal()`, `showToast('Прогресът е нулиран')`.
- `Btn ghost` (autoFocus) `Отказ` → `openModal('settings')`.
Reset does NOT clear the hero profile, audio settings, `scrollsFound`, or the certificate nickname.

### 5.5 Hero modal (`HeroModal`, in `HeroPicker.tsx`) — title `Смени героя`, `wide`
Column gap `1em`: `<HeroCustomizer gender={profile.gender ?? 'boy'} onPick>` and `Btn autoFocus` `Готово` → close. Picking a card calls `useProfile.setGender(gd)` immediately (colours: `colorsForSwitch`) and plays `tap` if changed. Keys via `useHeroKeys(gender, pick, closeModal)`: ←/→ pick boy/girl, Enter closes.

---

## 6. Start screen & hero picker

### 6.1 `StartScreen.tsx`
Shown iff `useProfile.gender === null` (first launch or cleared storage). The lobby is already running (and blurred) behind it.
Root: `.hud pointer-events-auto fixed inset-0 z-[60] grid place-items-center overflow-hidden`, bg `rgba(4,10,30,.6)`, `backdrop-blur-md`, font-size per 2.1. Inner `.anim-pop` column, centered, `gap 1em`:
1. Title banner (same as HUD but title `3em`): shield icon + gold `Cyber Quest`.
2. Ribbon `Избери своя герой!` (`mt -.9em`, `1.5em`, weight 800, padding `.55em 3.2em`).
3. `<HeroCustomizer gender={sel} onPick={pick} onDoubleClick={start}/>`.
4. `w 16em` `Btn` (autoFocus) `Започни!` → `start`.
5. Hint (`.95em`, `#cfe3ff`): `← → избери · Enter започни`.
State: `sel: Gender` default `'boy'`. `pick(gd)`: no-op if same; `play('tap')`; `setColors(colorsForSwitch(colors, sel, gd))` (untouched defaults follow the new type, customised colours persist); `setSel(gd)`. `start()`: `play('interact')`; `setGender(sel)` → persists `{gender, colors}` and unmounts the screen. Double-click on a hero card also starts. Keys (`useHeroKeys`): `ArrowLeft`→boy, `ArrowRight`→girl, `Enter`/`NumpadEnter`→start (all `preventDefault`).

### 6.2 `HeroCustomizer` (`HeroPicker.tsx`)
Horizontal flex, `items-stretch justify-center gap 1.2em`, fixed `height: 22.5em`: `[HeroCards] [BigPreview] [Swatches]` (~46.5em wide in total).

**HeroCards** — `div role="radiogroup" aria-label="Герой"`, column, `gap .9em`, centered. Order `['boy','girl']`, labels `Момче`, `Момиче`. Each card: `button.hero-card role="radio" aria-checked`, `w 8.6em`, column, `pb .4em`, overflow hidden; top `h 8.2em` live preview; label `1.2em` 900 centered. Click = pick; double-click = `onDoubleClick` (start screen only).
**HeroPreview** (one mini R3F `<Canvas>` per card, i.e. 2 extra WebGL contexts + the big one): `dpr [1,1.5]`, camera fov 30 at `[0,.95,3.7]` looking at `(0,.74,0)`, `antialias:true, alpha:true, NoToneMapping`, `pointer-events:none`. Renders `<Character gender animate colors>` (rotating via its own `rotate = animate` default). The selected card shows the stored colours, the other shows `DEFAULT_COLORS[gd]`.
Lights (shared by all previews): ambient `1.3`; hemisphere `['#cfe8ff','#6a5a7a', .9]`; directional `[2.5,3.5,3]` intensity `2.4`; directional `[-3,1.5,-2]` intensity `.8` colour `#9fc8ff`.

**BigPreview** — `.hero-big`, `h 100%`, `w 15em`, radius `1.2em`, `cursor-grab` (`grabbing` on active), `touch-none`. Own Canvas: `dpr [1,1.75]`, camera fov 28 at `[0,.9,4.2]` looking at `(0,.72,0)`, same gl options. Character rendered with `animate` and `rotate={false}`, wrapped in a `Turntable` group: `rotation.y = auto + dragOffset`; `auto += min(dt, .05)*0.6` rad/s (paused while dragging). Drag via pointer capture: `offset += (clientX - lastX)*0.012`.

**Swatches** — column `w 20.5em`, `justify-between gap .7em`. Four rows `{key,label}`: `hoodie / Суитшърт`, `hair / Коса`, `skin / Кожа`, `shoes / Обувки`; row label `1.05em` 900 `#cfe3ff` `mb .3em`; swatches in `role="radiogroup" aria-label={label}` wrapped flex `gap .5em`; each `button.swatch role="radio" aria-checked aria-label={hex}` bg = hex; click: `play('tap')` if not already selected, `setColor(key, hex)` (persisted instantly). Last: pill button `🎲 Изненадай ме` (`hud-btn`, self-start, radius full, border `.14em rgba(255,255,255,.4)`, bg ghost gradient, padding `.35em 1em`, `1.05em` 900) → random swatch in every row (`setColors`), `play('tap')`.

### 6.3 Profile data (`src/state/profile.ts`)
Key `cyberquest.profile.v1` = `{gender: 'boy'|'girl'|null, colors:{hoodie,hair,skin,shoes}}` (`#rrggbb` validated, invalid → defaults).
`DEFAULT_COLORS`: boy `{hoodie #2f6bff, hair #6b3b1c, skin #f2b98f, shoes #1f4fe0}`; girl `{hoodie #7c4dff, hair #94622f, skin #f2b98f, shoes #7c4dff}`.
`SWATCHES`: hoodie `#2f6bff #7c4dff #ff5fa2 #ef4444 #ff8a1f #ffc83d #22c55e #14b8a6`; hair `#4a2a14 #6b3b1c #94622f #e0b552 #1d1a1f #c2501c #8b5cf6`; skin `#fbd9bd #f2b98f #d99a6c #a86b43 #6e4228`; shoes `#1f4fe0 #7c4dff #ef4444 #ff8a1f #22c55e #2d3138 #ff5fa2`.
`colorsForSwitch(colors, from, to)`: if `colors` equal `DEFAULT_COLORS[from ?? 'boy']` return `DEFAULT_COLORS[to]`, else keep.
Gendered text: `g(m,f)` (non-hook; `girl ? f : m`; boy or unset → masculine) and `useG()` (hook, re-renders on switch). Used for every string that addresses the player; this file lists them as `готов / готова` style pairs where met.

---

## 7. Avatar (`src/ui/Avatar.tsx`) — HUD portrait

Frame: `5.6em` round, overflow hidden, `border .26em solid #3ea6ff`, bg `linear-gradient(180deg,#8fd3ff,#4fa4f2)`, shadow `0 0 1em rgba(62,166,255,.75), inset 0 0 .6em rgba(0,40,120,.4), 0 .3em .7em rgba(0,0,0,.35)`. Inside: an SVG `viewBox 0 0 100 100` (100%×100%) drawn from the live profile colours (`hoodie, hair, skin`), re-renders on change. Background rect: radial gradient (`#bfeaff` → `#4a9be8`, centre 50%/35%, r 75%).
Colour helper `tone(hex, k)` (`src/game/tint.ts`): plain sRGB brightness scale (each channel x `k`, clamped; `k=1` unchanged). Portrait colours therefore match the swatches.
Layers (back → front). Common: neck `rect x42 y68 w16 h14 rx6` fill `tone(skin,.93)`; ears `ellipse (22.5,52) rx4.6 ry6.4` and `(77.5,52)` fill `skin`; face `ellipse (50,50) rx27 ry28.5` fill `skin`; hoodie body `path M6 104 C8 84 24 78 50 78 C76 78 92 84 94 104 Z` fill `hoodie`; collar `path M32 80 C38 92 62 92 68 80 C62 76 38 76 32 80 Z` fill `tone(hoodie,.75)`; drawstrings `M44 86 l-3 16 M56 86 l3 16` stroke `#dbe8ff` (boy) / `#efe6ff` (girl) width 1.6 round.
**Boy hair** (curly circles): back layer `tone(hair,.8)`: circles `(24,44,r9) (76,44,9) (22,32,9) (78,32,9)`; main `tone(hair,1)`: `(28,22,11) (72,22,11) (40,14,12) (60,14,12) (50,11,11) (20,40,7) (80,40,7)`; highlight `tone(hair,1.08)`: `(34,26,9) (66,26,9) (46,22,9) (58,23,9) (26,36,6.5) (74,36,6.5)`; swept fringe `tone(hair,1.15)`: `(36,33,7) (47,31,7.5) (59,32,7) (69,35,6)`; sparkle spots `tone(hair,1.25)` opacity .8: `(44,27,2.6) (62,21,2.4) (31,19,2.2)`.
**Girl hair**: long hair behind the head (`tone(hair,.8)`, big rounded silhouette from y=9 to y≈86 between x≈17..83) + two pigtails (`tone(hair,1)`, left x≈6..26, right x≈74..94, down to y≈92) with lighter strands `tone(hair,1.15)` opacity .85; in front of the face: hair cap + side-swept fringe (`tone(hair,1)`, with lighter `1.15` swoosh and darker `.8` swoosh opacity .7); violet hair clip at `(66,20)` and two pigtail bows at `(14,42)` and `(86,42)` — bow = two ellipses `rx4 ry2.8` rotated ±25° fill `#8f5bff` + centre circle `#c3a6ff` (the clip is the same bow, `rx4.8 ry3.2`, ±18°).
**Face details (both)**: eyes: white ellipses `(38,53)` and `(62,53)` `rx6 ry7`; iris `#7a4a22` `(38.6,54)/(61.4,54)` `rx4.4 ry5.4`; pupil `#0a0a10` `rx2.4 ry3.2` at y54.4; highlights white circles `r1.9` at `(40.4,51.4)/(63.2,51.4)`, small `r.9` opacity .85 at `(37,57)/(59.8,57)`. Brows: `M31 41.5 Q38 37 45 40.5` and `M55 40.5 Q62 37 69 41.5`, stroke `tone(hair,.5)` width 2.4 round. Nose ellipse `(50,60) rx2.4 ry2` `tone(skin,.93)`. Cheeks `#ff6f91` opacity .42: `(29,63) rx5 ry3.2` and `(71,63)`. Mouth: `M39 66 Q50 69 61 66 C60 78 40 78 39 66 Z` fill `#6e1824` stroke `#d9737a` 1.6; tongue ellipse `(50,73.4) rx5.6 ry2.6` `#ff8fa3`; teeth `M42 67 Q50 69.6 58 67 L57 69.6 Q50 71.8 43 69.6 Z` white.
Gender is read from `profile.gender === 'girl'`.

---

## 8. Mission shell (`src/ui/missions/`)

### 8.1 `MissionHost.tsx`
- Reads `ui.activeMission: MissionId | null` (1..19). `null` → renders nothing. Otherwise `<div class="mx-backdrop"><Panel key={active} id={active}/></div>` (keyed → remount per mission).
- `Panel({id})` state: `result: MissionResult | null`, `cert: boolean`. Renders (in `div.mx-root role="dialog" aria-modal="true"`, inside `<Suspense fallback={<PanelFallback/>}>`): the lazy certificate screen if `cert`; else `ResultScreen` if `result`; else `MissionBodies[id]` with prop `onFinish(perfect)`.
- `MissionBodies` (`src/ui/missions/registry.ts`) maps 1..19 → `React.lazy(() => import('./MissionN'))`; the certificate is `LazyCertificate`. Each body receives `MissionProps = { onFinish: (perfect: boolean) => void }`.
- `onFinish(perfect)`: `stage = stageOfMission(id)`; `stageWasDone = stagesCompleted.includes(stage)`; `first = progress.completeMission(id, perfect)` (grants rewards only on the first completion — see rewards below); `allDone = first && !stageWasDone && every mission of the stage is now done`; `setResult({perfect, first, allDone, stage})`.
- Rewards (`state/progress.ts`): `MISSION_XP = 100`, `MISSION_COINS = 25`, `+1 gem` only if `perfect`; first completion only; when all missions of the stage are done: `stagesCompleted += stage`, `stagesUnlocked += stage+1`; level = `1 + floor(xp/300)`. Rank-up (the XP rank, shown as `Ранг N`) plays SFX `levelUp` 900 ms later.
- Sound feedback: while a mission is open, `watchMissionFeedback(rootEl)` (`audio/missionFeedback.ts`) observes the `.mx-root` DOM with a `MutationObserver` (childList + `class` attribute changes, subtree) and plays SFX `correct` when a node newly gets a class in `GOOD = [mx-fb-good, mx-ans-correct, mx-dot-ok]` or `wrong` when it gets one in `BAD = [mx-fb-bad, mx-fb-half, mx-ans-wrong, mx-dot-bad]` (bad wins in a batch; debounced 350 ms). Missions therefore get audio for free by using the shared class names. Opening/closing a mission also plays `open`/`close` and ducks the music.
- Keys (window `keydown`, mounted once): **`Escape` or `KeyX`** while a mission is open → `preventDefault`, `closeMission()` (works in every state incl. the result screen; rewards are already granted at finish; progress inside a half-done mission is lost). Dev-only (`import.meta.env.DEV`): `Alt+Digit1..9` → `openMission(11..19)`; `Shift+Digit1..9` → missions 1..9, `Shift+Digit0` → mission 10 (open a mission without walking to it). Do not ship these in production.
- Per-mission heading (rendered by each body through `MissionHeader`): note the display numbering restarts per stage for stages 4–6 and M10 shows "4".

| Id | Icon | Title (`.mx-title`) | Sub (`.mx-sub`) | Header extra |
|---|---|---|---|---|
| 1 | locked | `Мисия 1: Слабата парола` | `Слаба или силна е тази парола?` | – |
| 2 | shield | `Мисия 2: Създай защитата` | `Събери блокчетата в силна парола!` | – |
| 3 | envelope | `Мисия 3: Тайната на акаунта` | `Не споделяй паролата си! Избери бързо.` | timer pill |
| 4 | warning | `Мисия 4: Открий измамното съобщение` | `Истинско или измама? Виж кой праща и какво иска!` | – |
| 5 | envelope | `Мисия 5: Пощенската кутия` | `Отвори истинските, изтрий измамите!` | – |
| 6 | shield | `Мисия 6: Непознат в чата` | `Как ще отговориш на непознат?` | – |
| 7 | locked | `Мисия 7: Кое е лично?` | `Какво можеш да споделиш и какво е тайна?` | – |
| 8 | shield | `Мисия 8: Безопасният профил` | `Направи си профил за игра, който пази тайните ти.` | – |
| 9 | world_map | `Мисия 9: Снимката издава` | `Намери всичко, което издава къде живееш и учиш.` | counter |
| 10 | locked | `Мисия 4: Двойна защита` | `Паролата е първата ключалка, а кодът — втората.` | – |
| 11 | warning | `Мисия 1: Изскачащите прозорци` | `Затвори всеки прозорец с истинския малък бутон.` | counter |
| 12 | shield | `Мисия 2: Търговецът` | `Честна размяна или капан? Помисли, преди да отговориш.` | – |
| 13 | world_map | `Мисия 3: Истинският сайт` | `Сайтове, имейли и съобщения — открий разликата!` | – |
| 14 | world_map | `Мисия 1: Компасът на търсенето` | `Търси умно и избирай надеждни източници.` | – |
| 15 | shield | `Мисия 2: Спасителят` | `Ако нещо в мрежата те притесни, знаеш какво да правиш.` | – |
| 16 | check_mark_button | `Мисия 3: Истина или измислица?` | `Новина ли е, или е измислица? Провери, преди да повярваш.` | – |
| 17 | locked | `Мисия 1: Портата с паролата` | `Бързи въпроси за пароли и кодове — имаш 15 секунди за всеки.` | timer pill |
| 18 | world_map | `Мисия 2: Лабиринтът на измамите` | `Съобщения, сайтове и размени — кое е истинско?` | – |
| 19 | shield | `Мисия 3: Битката с Глич` | `Избери щит срещу всяка атака — роботът е на твоя страна!` | – |
Numbering is per stage everywhere: stage 1 shows Мисия 1–4 (M10 = 4), stages 2–6 show Мисия 1–3.

### 8.2 Panel shell CSS (`missions.css`; root font size per 2.1)
- `.mx-backdrop`: `position:absolute; inset:0; z-index:20; display:grid; place-items:center; padding:2vh 3vw; background: radial-gradient(ellipse at center, rgba(8,18,48,.55), rgba(4,10,30,.8)); backdrop-filter: blur(2px); pointer-events:auto; animation: mx-fade .2s; font-family Nunito; weight 800; color #fff`.
- `.mx-root`: `width: min(900px, 94vw); max-height: 94vh; overflow:auto; position:relative; border-radius:1.6em; padding:1.1em 1.5em 1.4em` (≤720 px viewport: `.9em 1em 1.1em`); bg `linear-gradient(180deg, rgba(30,52,104,.97), rgba(14,26,60,.98))`; border `.18em solid rgba(120,190,255,.65)`; shadow `0 0 2em rgba(70,160,255,.45), inset 0 0 1.4em rgba(90,170,255,.14), 0 .8em 2.2em rgba(0,0,0,.5)`; `animation: mx-pop .32s cubic-bezier(.2,1.25,.4,1)`; `user-select:none`.
- Header `.mx-head`: flex, `gap .8em`, `mb .7em`. `.mx-head-icon` `2.9em` with `drop-shadow(0 0 .5em rgba(80,180,255,.8))` (icon is `/assets/icons/{img}.png`). `.mx-title` `1.55em` 900 `#ffd75a` line-height 1.15. `.mx-sub` `1em` `#cfe3ff`. `extra` slot (timer/counter) sits between text and the close button. `.mx-close`: `2.6em` circle, `.14em solid rgba(255,255,255,.55)`, gradient `#f0524f→#c4202a`, content `✕`, `aria-label="Затвори"`, hover `scale(1.1)`, click → `closeMission()`.
- Progress dots `.mx-dots` (`Dots({total,current,results})`, `aria-label="Въпрос {min(current+1,total)} от {total}"`): flex centered `gap .55em`, margin `.2em 0 .9em`; `.mx-dot` `1.05em` circle, bg `rgba(150,190,255,.25)`, border `.12em rgba(150,200,255,.55)`; `now` = bg `#ffd75a`, border `#fff`, `scale(1.25)`, glow `0 0 .7em rgba(255,215,90,.9)`; `ok` = `#3fc656` / border `#c9ffd2`; `bad` = `#e5454c` / `#ffd0d2`. Each dot state is `results[i]` (`true`/`false`/`null`), `current` highlights the unanswered current one.
- Robot tip `RobotTip({children})`: `.mx-tip` flex centered `gap .7em`, pop animation; robot image `/assets/icons/robot.png` `4.2em` bobbing (`mx-bob 2.4s`); bubble white `#fff`, text `#14264f`, radius `1.1em`, padding `.65em 1em`, `1.05em` 800, line-height 1.3, shadow `0 .25em .8em rgba(0,20,60,.35)`, left-pointing 45° square tail (`.9em`) at `left:-.4em`.
- Answer button `AnswerButton({color:'red'|'blue'|'green', badge?, badgeColor?, big?, state?:'idle'|'correct'|'wrong'|'dim', disabled?, onClick, children, hint?})`: pill (`radius 999px`), `min-height 3.1em`, padding `.35em 1.3em .35em .4em`, `gap .8em`, `1.15em` 900, left aligned, text-shadow, inner bevel shadows (`inset 0 .12em .2em rgba(255,255,255,.4), inset 0 -.22em .3em rgba(0,0,0,.25), 0 .25em .6em rgba(0,0,0,.4)`); colours red `#f2615c→#c4202a`, blue `#4b9bff→#1f55c9`, green `#4fd35f→#228a34`; `big` = centred, padding `.5em 1.2em`, `min-height 3.6em`, `1.5em`; hover `translateY(-.08em) scale(1.02) brightness(1.1)` (not when disabled). `.mx-badge`: `2.3em` round, bg `rgba(0,0,0,.35)`, border `.12em rgba(255,255,255,.35)`, `1.1em` 900, optional inline background override (A/B/C badges use `#d9363e`, `#2d6fe0`, `#2fa13f`). States: `correct` → white outline `.22em`, green glow `0 0 1.4em rgba(120,255,140,.95)`, `mx-pulse .5s ×2`, and a trailing `✔`; `wrong` → `mx-shake .4s` + `.22em dashed rgba(255,255,255,.8)` outline; `dim` → `opacity .4; saturate(.6)`. `hint` (e.g. `"1"`) shows as a small right-aligned key hint (`.7em`, opacity .8) while idle. Two more optional props, `showcasePick?` and `showcaseWrong?`, render the attributes `data-showcase-pick=""` / `data-showcase-wrong=""` on the `<button>`, but only in showcase mode; they never change the look (contract in 01 §8.4).
- Feedback banner `.mx-feedback` (flex, `gap .6em`, padding `.45em 1em`, radius `.9em`, `1.2em` 900, pop animation) + `.mx-fb-good` (bg `rgba(60,200,90,.25)`, border `.14em #5fe27a`, text `#c9ffd5`), `.mx-fb-bad` (bg `rgba(240,80,80,.22)`, border `#ff7b7b`, text `#ffd3d3`), `.mx-fb-half` (bg `rgba(255,190,60,.2)`, border `#ffcf5a`, text `#ffe9b0`). Message conventions: good `✔ …`, bad `✖ …`, half `🤔 …`, timeout `⏰ …`.
- Buttons `.mx-btn` (green default) pill, padding `.55em 1.7em`, `1.25em` 900, same bevel; `:disabled` slate gradient `#5b6785→#3b4562`, text `#aeb9d6`; variants `.mx-btn-blue`, `.mx-btn-gold`, `.mx-btn-small` (`1em`, padding `.5em 1.1em`, bg `#4b6cb0→#2a417c`). `.mx-actions` = flex right-aligned row. Typical "next" button text: `Напред ➜` (last question: `Готово!`).
- Other shared building blocks (used by several missions): `.mx-card` (radius `1em`, padding `.7em .9em`, bg `rgba(8,18,46,.55)`, border `.12em rgba(120,190,255,.35)`); `.mx-pwfield` (dark inset password display, mono `2.2em`, border `.16em rgba(120,190,255,.7)`); `.mx-chip` (+ `-word` blue, `-digit` `#ffb64a→#e0780f`, `-sym` `#b777ff→#7a35d6`, `-used` white outline); `.mx-meter-*` / `.mx-rule*` (4-segment strength meter, tick rules); `.mx-timer` (pill, border `.16em #f0414f`, red `#ff3b48` digits `1.7em`, stopwatch icon `2.1em`, `mx-timer-low` pulses when ≤5 s left, `mx-timer-off` dims after answering; text `00:SS`, aria `Остават {n} секунди`); `.mx-count` (gold counter bubble `#ffd75a`/`#4a2a00`); `.mx-bump`, `.mx-shake-0/1`, `.mx-slide` (slide-in `.28s`). Everything stage-specific (`.mx-m4-…` … `.mx-m19-…`, ≈ 800 lines in total) is documented with its mission.
- Keyboard conventions (via `useKeys`, which ignores `repeat` and any Shift/Ctrl/Meta/Alt): answer keys `Digit1/2/3` or `Numpad1/2/3`, and/or letters `KeyA/B/C` map to the options in order (M1: `1`/`A` = Слаба, `2`/`B` = Силна); `Enter` advances once answered / on the result screen. `Esc`/`X` close the panel (8.1).
- Canonical answer flow used by most missions (Mission 1 as the reference): show card → kid picks (state set to correct/wrong/dim on the other button, dot turns green/red) → feedback banner + `RobotTip` with the explanation → `Напред ➜`/`Готово!`. M1 strings: banner `✔ Правилно!` / `✖ Опа! Тази парола е {силна|слаба}.`; buttons `Слаба 👎` (red) / `Силна 💪` (green); password display prefixed with `🔒`; `aria-label="Пример за парола"`. Finish → `onFinish(allAnswersCorrect)`.

### 8.3 Result screen (`ResultScreen({result, onCertificate?})`, `shared.tsx`)
`result = {perfect, first, allDone, stage}`. `Enter` = continue. If `result.first`, SFX `coin` plays 250 ms after mount.
**Normal result**: `.mx-result` centred, padding-top `.4em`. Perfect → `<Confetti/>` (small). Title `Браво!` (`2.6em` 900 `#ffd75a`). Stars: 3 star icons (`/assets/icons/star.png`, `4em`, spin-in with `.15s` stagger) — `perfect ? 3 : 2` lit, the rest `.mx-star-off` (grayscale, brightness .55, opacity .6).
- If `first`: `.mx-rewards` row (flex centred, gap `1em`): pill `[XP badge] +100 XP`, pill `[coin.png] +25`, and if perfect pill `[gem_stone.png] +1` (staggered `.12s`); each pill `1.5em` 900, radius full, navy gradient, border `.12em rgba(120,190,255,.6)`; XP badge = `1.6em` round `#7fe0ff→#2d7bf0` with white border and the literal text `XP`.
- If not first: note (`1.3em`, `#cfe3ff`) `g('Вече си я завършил — само за упражнение!', 'Вече си я завършила — само за упражнение!')`.
- If `first && !perfect`: extra note (`1.05em`, `mt -.6em`): `Без грешки ще получиш и скъпоценен камък!`
- Buttons (flex centred, gap `.8em`, wrap): `Продължи` (`.mx-btn`, autoFocus) and, only for mission 19 once stage 6 is complete, `🏆 Сертификат` (gold). Continue → if `allDone` and stage ≠ 6 and not yet celebrating → show celebration (SFX `fanfare`); otherwise `closeMission()`. Stage 6 has **no in-panel celebration**: closing the panel after M19's first win lets Glitch's 3D defeat play, then the `VictoryCelebration` overlay (section 8.6).
**Celebration** (only when `allDone` and stage ≠ 6; i.e. the finishing mission of a stage 1–5 that was not already completed): `Confetti` (46 pieces; the big 130-piece variant is used by the victory overlay), bobbing trophy icon `6em`, title `.mx-celebrate-title` (`2.2em` 900 gold), sub `.mx-celebrate-sub` (`1.7em` 900 `#b8ffc6`), then a gold `Продължи` button.

| Stage | Celebration title | Subtitle |
|---|---|---|
| 1 | `Завърши Академията на паролите!` | `Етап 2 е отключен!` |
| 2 | `Завърши Света на съобщенията!` | `Етап 3 е отключен!` |
| 3 | `Завърши Света на личните данни!` | `Етап 4 е отключен!` |
| 4 | `Завърши Света на измамите!` | `Етап 5 е отключен!` |
| 5 | `Завърши Света на безопасното сърфиране!` | `Етап 6 е отключен!` |
| 6 | (not shown in the panel; see 8.6) | |
(Celebration `Завърши …` titles also trigger the toast-sound regex.)

### 8.4 Confetti (`Confetti({big?})`)
Absolute full-panel layer (`.mx-confetti`, `inset:0`, `overflow:hidden`, `pointer-events:none`, inherits radius). `big ? 130 : 46` `<i>` pieces generated once (`useMemo` on `big`): `left = rand·100%`, `animation-delay = -rand·4 s` (so they start mid-fall), `duration = 2.6 + rand·2.4 s`, colour cycles `['#ff5a5a','#ffd75a','#4fd35f','#4b9bff','#b777ff','#ff9a3c']`, initial rotation `rand·360°`. Piece `0.7em × 1.1em`, radius `.15em`, `top:-1em`, opacity .95; keyframes `mx-fall linear infinite`: `translateY(0 → 70em)` + `rotate(0 → 720°)`. Hidden under reduced motion. Also used by M19's victory (imported there).

### 8.6 Победа (`VictoryCelebration`, `src/ui/VictoryCelebration.tsx` + `victory.css`)
Full-screen winner overlay, mounted by the HUD host and shown while `useFinale.celebrating` (`state/finale.ts`, in-memory only). `.vc-root` is `absolute inset-0 z-40 pointer-events-auto`, `role="dialog" aria-modal`, `aria-label="Победа!"`: it blocks all game input underneath. Trigger: Glitch's defeat burst ends (`GlitchNpc` sets `{defeatPlaying:false, celebrating:true}` in one update) after the stage-6 completion edge and the M19 panel closing. It plays **once**: the state is not persisted, so a reload or later visit shows the completed state (no Glitch, open portal, fireworks) without the overlay.
- Party step layers (back to front): sky gradient `.vc-sky`, rotating `.vc-rays`, `.vc-burst`, big `Confetti`, 5 CSS fireworks `.vc-firework-0..4` (delay `i*0.7 s`), then the card (`.vc-card anim-pop`) with the hero avatar + trophy and a waving happy robot (`HappyRobot` SVG). Music is ducked and SFX `victory` plays 150 ms after mount.
- Texts: title `Ти победи Глич!` (`title-gold`); sub `g('Ти си истински Кибер герой!', 'Ти си истинска Кибер героиня!')`; `Вече знаеш как да пазиш паролите си, да разпознаваш измами и да сърфираш безопасно.`; `g('Продължавай да бъдеш смел и внимателен онлайн!', 'Продължавай да бъдеш смела и внимателна онлайн!')`.
- Buttons: gold `Вземи сертификата` (autofocused without scrolling) → certificate step (the `Certificate` body inside a `.mx-root` panel; closing it, or Esc, ends the celebration); small `Към лобито` → `endCelebration()` + `goToScene('lobby')`. Enter within the first 300 ms is swallowed so the key that closed the panel does not trigger a button.
- Ending the celebration reveals the golden portal (burst + toast) and the court fireworks in the Citadel.

### 8.5 `realCards.tsx` (shared by M4 and M5)
Types: `Seg = [text: string, highlight?: boolean]`; `Segs({s, on})` renders each segment as a `<span>`, adding `.mx-m13-hl` (bg `#ffe14d`, text `#13204a`, weight 900, radius `.2em`) when `on && highlight`.
- `TruthCard({shows, actual, realLook?})` (`.mx-m13-truth .mx-slide`; border `.16em #ffd75a`, bg `rgba(255,225,77,.12)`, radius `1em`): title `Истината`; row: caption `Показва се като` + value `shows` (mono `1.3em`) → arrow `→` (`2em`, gold) → caption `Всъщност е` + value `actual` (red `#ff8a8a`); optional `.mx-ntf-reallook` line (green `#b8ffc6`, mono `.9em`).
- `InfoStrip({children})`: `.mx-m13-strip` (gold-tinted banner, border `.14em #ffd75a`) with a `🔖` icon.
- `GameMailCard({addr, link, subject, greeting, text, cta, on})` — the game's fake/real email: header row (round `🎮` avatar, name `СуперИгри`, address `<…>` in mono with segments), subject line, body: brand `🎮 СуперИгри`, greeting, text, CTA block (blue gradient), small button `🔗 Покажи къде води бутонът` (toggles the link bar; the bar `→ …link segments…` shows when toggled or when `on`), signature `Екипът на СуперИгри`. Real and fake mails are visually identical; only `addr`/`link` differ (REFINE_SPEC stage-2 realism pass). Card: white-ish `#f7f9ff` body, border `.16em #8fc3ff`, radius `.8em`.

---

## 9. Certificate (`src/ui/missions/Certificate.tsx`)

Entry: from the victory overlay's `Вземи сертификата` button after the first completion (8.6; `onClose` = `endCelebration`), and after that from the M19 replay result screen's `🏆 Сертификат` button (when stage 6 is complete; replaces the panel content via `cert` state in `Panel`, `onClose` = `closeMission`).

Data: `NICKNAMES = ['СинДракон77','ЗвезденЩит','КиберСова','ЛуненРицар','СребренаСтрела','ПикселенЛис','ГромовенВълк','ТихаЛуна42']` (made-up, never real names). `SHORT = ['Пароли','Съобщения','Лични данни','Измами','Сърфиране','Финал']` (badge captions, one per stage). Nickname persisted in `localStorage['cyberquest.nickname']` (plain string; accepted only if it is one of NICKNAMES; read/write wrapped in try/catch). Date = today as `DD.MM.YYYY` (zero-padded, local time). XP = `progress.xp`; completed = `stagesCompleted`.

### 9.1 Nickname picker (when no nickname stored)
`.mx-cert-pick` column: title `Избери име на героя` (`.mx-title`, centred, `1.9em`); grid `.mx-cert-nicks` 2 columns (1 column ≤720 px), gap `.6em`, of 8 blue `mx-ans mx-ans-blue` buttons each with a badge `1..8` (`#2d6fe0`) + the nickname; `RobotTip`: `Използвай измислено име, не истинското!`; right-aligned `Назад` (`mx-btn-small`) → `onClose`. Keys `1`–`8` (Digit or Numpad) pick directly.

### 9.2 Certificate view (`.mx-cert-wrap` column, gap `.8em`)
`.mx-cert`: centred, padding `1.2em 1.5em 1em`, radius `1em`, bg `linear-gradient(180deg,#1e3468,#0e1a3c)`, border `.35em solid #ffd75a`, shadow `inset 0 0 0 .25em rgba(255,215,90,.35), 0 0 1.5em rgba(255,215,90,.35)`. Content top→bottom:
1. trophy icon `4.2em` bobbing;
2. title `g('Сертификат — Кибер герой','Сертификат — Кибер героиня')` (`2.1em` 900 gold);
3. sub `Този сертификат се присъжда на`;
4. nickname plate `.mx-cert-nick` (inline-block, padding `.1em 1em`, `2.6em` 900, radius `.4em`, bg `rgba(255,215,90,.14)`, border `.07em #ffd75a`);
5. sub `за победата над Глич и завършването на всички 6 етапа!`;
6. 6 badges (`.mx-cert-badges`, flex centred wrap, gap `1em`): medal `3.4em` circle showing the stage number, bg stage colour + text `#14264f` if completed else `#3b4562`/`#aeb9d6`, white border `.12em`; caption `SHORT[i]` (`.9em`);
7. footer row: left `Дата: {date}`, right `⭐ {xp} XP` (`1.5em` 900 gold).
Below: `RobotTip` = `g('Браво, кибер герой!','Браво, кибер героиньо!')` + ` Изтегли сертификата и го покажи на семейството си.` Actions (`.mx-cert-actions`, centred, wrap): `Смени името` (small; clears nickname state, back to picker, does not clear storage) | `Изтегли сертификата` (`mx-btn-gold`, autoFocus, disabled while busy) | `Затвори` (small).

### 9.3 PNG export (`downloadCertificate(nick, date, xp, completed)`)
1. Wait for fonts: `document.fonts.load('900 60px Nunito')`, `load('800 30px Nunito')`, `fonts.ready` (errors ignored → system font fallback).
2. Offscreen canvas **1600 × 1130** px. Font helper `${weight} ${px}px Nunito, system-ui, sans-serif`; text centred (`textAlign center`, baseline middle) at x = 800 unless stated.
3. Background vertical gradient `#1e3468 → #0e1a3c`. Sparkles: for i in 0..69 a 5×5 square at `x=(i·241) mod 1600`, `y=(i·389) mod 1130`, fill `rgba(255,235,150, 0.15 + ((i·37) mod 10)/40)`.
4. Frames: `strokeRect(40,40,1520,1050)` width 14 `#ffd75a`; `strokeRect(68,68,1464,994)` width 4 `rgba(255,215,90,.6)`.
5. Text: `🏆` y170 `900 110px` `#ffd75a`; title (gendered, as above) y290 `900 96px` `#ffd75a`; `Този сертификат се присъжда на` y385 `800 38px` `#cfe3ff`.
6. Nickname plate: width `min(1300, measure(nick @900 120px) + 140)`, `roundRect(x=(1600-w)/2, y430, w, h160, r40)` fill `rgba(255,215,90,.14)` stroke `#ffd75a` width 5; nickname y512 `900 120px` `#ffffff`.
7. `за победата над Глич и завършването на всички 6 етапа на Cyber Quest!` y650 `800 36px` `#cfe3ff`.
8. Badges: radius 62, `gap = (1600-160)/6 = 240`, centre `cx = 80 + gap·(i+.5)`, `cy = 790`; circle fill stage colour (completed) or `#3b4562`, stroke width 8 `#ffffff`/`#6a7596`; number at `cy+3` `900 70px` (`#14264f` / `#aeb9d6`); caption `SHORT[i]` at `cy+r+44` `800 30px` `#ffffff`.
9. `⭐ {xp} XP` y975 `900 56px` `#ffd75a`. Footer `800 34px` `#cfe3ff`: `Дата: {date}` left-aligned at x130,y1040; `Cyber Quest 🤖` right-aligned at x1470,y1040.
10. `canvas.toBlob('image/png')` → object URL → hidden `<a download="sertifikat-kiber-geroy.png">` click → remove → `URL.revokeObjectURL` after 2 s.

---

## 10. Responsive behaviour & supported viewports

- Target: **landscape desktop/laptop/tablet**, `>= 1024 × 600` comfortable, `1280 × 720` and `1920 × 1080` reference. The page never scrolls (`overflow:hidden`); canvas fills the viewport (`fixed inset-0`).
- HUD scale (`min(0.95vw, 1.75vh)` clamped 10–17 px): 1920×1080 → 17 px; 1366×768 → 13.0 px; 1280×720 → 12.2 px; 1024×768 → 10 px (floor); anything smaller stays at 10 px, so HUD pieces start to collide below ~900 px width (left panel / title banner / right cluster overlap; the longest title `Свят на безопасното сърфиране` ≈ 46 em wide).
- Mission panel: 18 px max at ≥ ~1640×1000; 1366×768 → 13.8 px; 1280×720 → 13 px; floor 11 px. Width `min(900px, 94vw)`, height capped at 94vh with internal scroll. `@media (max-width:720px)`: mission grids (`.mx-m2-grid`, `.mx-m3-scene`, `.mx-m4-grid`, `.mx-m5-grid`, …) collapse to one column, scammer row, smaller password font (`1.7em`), tighter panel padding, certificate nicknames 1 column. Other per-mission breakpoints at 640/720 px live with the mission CSS.
- Hero picker/start screen has no responsive layout: it is ≈ 46.5 em wide (modal `52em`, capped at `92vw`) and clips on screens narrower than ~600 px.
- Touch: see 3.10 (joystick, camera drag, E button, fullscreen, touch hints, portrait hint, ≥ 44 px targets). Landscape phones (e.g. 844×390, 750×342 CSS px) and tablets (1024×768, 1180×820) are supported: compact HUD at ≤ 900 px wide or ≤ 500 px high; mission panels (`max-height: 94dvh`, 97dvh when `max-height: 500px`) scroll with `touch-action: pan-y; overscroll-behavior: contain`; the hero picker (`.hero-customizer`, `min-height 22.5em`) grows and scrolls inside the modal on short screens (the big preview is absolutely filled).
- Backdrop blur/`backdrop-filter` is used on `.hud-panel`, `.mx-backdrop` and the start screen (needs a modern browser).

---

## 11. Persistence & store reference (UI-relevant)

| localStorage key | Content | Owner |
|---|---|---|
| `cyberquest.progress.v1` | `{v:1, xp, coins, gems, level, stagesUnlocked[], stagesCompleted[], missions{1..19:boolean}}`; parsed defensively (bad data → defaults); written on every store change | `state/progress.ts` |
| `cyberquest.profile.v1` | `{gender, colors{hoodie,hair,skin,shoes}}` | `state/profile.ts` |
| `cyberquest.audio.v1` | `{musicOn, musicVolume, sfxOn, sfxVolume}` | `audio/settings.ts` |
| `cyberquest.nickname` | one of the 8 certificate nicknames | `Certificate.tsx` |
Every access is wrapped in try/catch (private mode etc. → in-memory only).
`useUI` (zustand, not persisted): `scene, modal, soundOn, toasts[], nearby, robotSpeech, robotLine, fade, transitioning, activeMission, scrollsFound[]`. Robot default lines (`ROBOT_LINES`): `Избери етап, за да започнеш приключението си!` / `Започни с Академията на паролите. Силните пароли пазят всичко твое!` / `Движи се с W, A, S, D и гледай с мишката. Натисни E до портал или до мен!` (cycled on interaction via `nextRobotLine`).
Icons used by the UI (`public/assets/icons/*.png`, Fluent Emoji 3D, MIT): `backpack, check_mark_button, coin, envelope, gear, gem_stone, locked, robot, shield, star, stopwatch, trophy, warning, world_map, wrapped_gift`.
UI-driven SFX hooks (`src/audio/index.ts`): modal/mission open `open`, close `close`; scene transition start `portal`; robot line change `tap`; scroll collected `collect`; toast `toast`/`locked`; level up `levelUp` (+900 ms); mission result `coin` (+250 ms); stage celebration `fanfare`; mission feedback `correct`/`wrong`; hero/swatch/audio toggles `tap`; start `interact`. Audio unlocks on the first `pointerdown`/`keydown` (browser autoplay policy).

---

## 12. Spec drift notes
- ⚠ Spec drift: REFINE_SPEC §4/HUD says inventory/achievements/map buttons are "decorative or omitted" — code keeps them as buttons that show the `Скоро!` toast.
- Mission-card text exists for stage 6 only in the `final` scene; the lobby has no card.
- The minimap never rotates or follows the player (north-up, whole scene visible); REFINE_SPEC only says "minimap (top-right)".
- Dev shortcuts (Alt/Shift + digits) are active only under `import.meta.env.DEV` and are not user features.

---

## 13. Rebuild checklist

1. Set up Vite + React 19 + TS + Tailwind v4 (`@tailwindcss/vite`, `@import "tailwindcss"`), zustand, `@fontsource/nunito` (latin + cyrillic, weights 700/800/900), `lang="bg"`, `html/body/#root {height:100%; overflow:hidden; background:#8ec9ff}`.
2. Implement `index.css` kit (2.4/2.5): `.hud`, `.hud-panel`, `.hud-pill`, `.hud-text`, `.keycap`, `.hud-btn`, `.xp-fill`, `.title-banner`, `.title-gold`, `.ribbon`, `.stage-btn`, `.avatar-btn`, `.hero-card`, `.swatch`, `.hero-big`, robot-bubble classes and keyframes (`pop-in`, `toast-in`).
3. Create the stores: `useUI` (scene, modal, toasts, nearby, robotSpeech/robotLine, fade, transitioning, activeMission, scrollsFound) with `openModal/closeModal/showToast/transitionTo/goToScene/openMission/closeMission/isInputBlocked`; `useProgress` (+ persistence, rewards 100 XP / 25 coins / +1 gem perfect, level = 1+floor(xp/300), stage completion/unlock); `useProfile` (+ `g`/`useG`, `colorsForSwitch`, swatches); `useAudioSettings`.
4. Mount order in `App`: Canvas, `<Hud/>` (fixed z-10, pointer-events none, em scale clamp(10px, min(.95vw,1.75vh), 17px)), `<StartScreen/>` (z-60).
5. Build HUD widgets at the anchors in section 3: XP panel + `Avatar` (opens hero modal), title banner with the per-scene strings, lobby stage counter, per-stage mission card (+ `Съобщения: n/4` in stage 2), coin/gem pills, settings button, minimap container, controls panel, three "Скоро!" buttons, toasts, interact prompt (+ touch E button), fade overlay; Esc closes modals.
6. Implement `Minimap` canvas drawing (120 px logical, dpr ≤ 2, 80 ms interval, north-up, per-scene view/drawers per section 4, player arrow, `N` badge).
7. Implement modals: backdrop (click-outside closes), settings (music/SFX rows with switch + slider, reset, close), confirm reset (gendered title), hero modal; wire audio settings persistence.
8. Implement start screen + `HeroCustomizer` (cards with mini R3F previews, draggable turntable big preview, swatch rows, "🎲 Изненадай ме", keyboard ←/→/Enter, double-click start) and profile persistence.
9. Implement the `Avatar` SVG (boy & girl variants, `tone()` shading).
10. Implement the mission shell: `MissionHost` (+ keyed `Panel`, lazy `MissionBodies` map, `onFinish` → `completeMission`, Esc/X close, DEV shortcuts), `.mx-*` shell CSS, `MissionHeader`, `Dots`, `RobotTip`, `AnswerButton`, `useKeys`, feedback banners, MutationObserver sound feedback, `Confetti`, `ResultScreen` (stars, reward pills, practice note, gem hint, certificate button) and per-stage celebration texts, `realCards.tsx` pieces.
11. Implement the certificate screen (nickname picker with 8 names + localStorage, DOM preview, robot tip, canvas 1600×1130 PNG export with the exact drawing recipe in 9.3).
12. Verify: all Bulgarian strings verbatim incl. `g()` pairs, z-order (HUD 10 / mission 20 / modal 40 / fade 50 / start 60), input gating while modal/mission/transition/no hero, 1280×720 and 1920×1080 scaling, persistence keys, reset keeps profile.
