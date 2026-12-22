# 05b — Missions 11–19 (Stages 4, 5, 6) + Certificate

Scope: the nine mission panels of stage 4 "Свят на измамите" (M11–M13), stage 5 "Свят на безопасното сърфиране" (M14–M16) and stage 6 "Финално предизвикателство" (M17–M19), their helper characters (Merchant, Lifeguard, Glitch) and the final Certificate. Source: `src/ui/missions/Mission11.tsx … Mission19.tsx`, `Merchant.tsx`, `Lifeguard.tsx`, `Glitch.tsx`, `Certificate.tsx`, CSS in `src/ui/missions/missions.css`, station data in `src/data/scamsLayout.ts`, `browsingLayout.ts`, `finalLayout.ts`.

Language of everything the kid sees: **Bulgarian**. Gendered strings are written `готов / готова` (code: `g(masc, fem)`). Prices in euro with Bulgarian formatting (`19,99 €`). No real passwords or personal data are ever typed — all missions are click/tap only.

Conventions used in this file
- `⟦…⟧` inside a URL / address / number = the part that is highlighted yellow (`#ffe14d` background, text `#13204a`, weight 900) after the kid has answered ("Жълтото показва разликата"). Before answering nothing is highlighted.
- "Neutral buttons" = answer buttons AND their number/letter badges all blue (`.mx-ans-blue`, badge `#2d6fe0`) before answering; only feedback colours them (REFINE_SPEC standing rule 1).
- "Perfect" = `onFinish(true)` → a gem is granted on the first completion.
- Keyboard digits: `Digit1..3` and `Numpad1..3`; modifiers (Shift/Ctrl/Alt/Meta) and key-repeat are ignored by `useKeys`.

---

## 0. Shared infrastructure these missions rely on

(Implemented in `src/ui/missions/shared.tsx` and `MissionHost.tsx`; described here only as far as needed to re-implement M11–M19.)

### 0.1 Mission host (`MissionHost.tsx`)
- `useUI.activeMission: MissionId | null` (1..19). `openMission(id)` sets it, `closeMission()` clears it. While a mission is open, world input is blocked (`isInputBlocked()`).
- Rendered as `.mx-backdrop` (absolute, inset 0, **z-index 20**, grid-centred, padding `2vh 3vw`, background radial gradient `rgba(8,18,48,.55)→rgba(4,10,30,.8)`, `backdrop-filter: blur(2px)`, fade-in 0.2 s) containing `.mx-root role="dialog"`.
- `.mx-root`: `font-size: clamp(11px, min(1.1vw, 1.8vh), 18px)` (all inner sizes are in `em`), `width: min(900px, 94vw)`, `max-height: 94vh`, `overflow:auto`, radius 1.6em, padding `1.1em 1.5em 1.4em`, gradient `rgba(30,52,104,.97)→rgba(14,26,60,.98)`, border `0.18em solid rgba(120,190,255,.65)`, glow shadow, pop-in animation 0.32 s, `user-select:none`. Font Nunito 800; text colour white.
- `Panel` keeps state `result` (MissionResult|null) and `cert` (bool). Body = `Mission{id}` with prop `onFinish(perfect:boolean)`. On finish: `first = progress.completeMission(id, perfect)` (rewards only on first completion), `allDone = first && !stageWasDone && every mission of the stage done`, then `ResultScreen` is shown. For `id === 19` the ResultScreen receives `onCertificate` which sets `cert=true` → `CertificateScreen` replaces the whole panel content (its `onClose` = `closeMission`).
- **Escape or X** (`KeyX`) closes the open mission from anywhere (progress inside the mission is lost). Every mission header also has a round red "✕" button (`aria-label="Затвори"`, 2.6em, gradient `#f0524f→#c4202a`).
- Dev-only shortcuts (`import.meta.env.DEV`): **Alt+1…Alt+9** open M11…M19; **Shift+1…0** open M1…M10.
- Sounds: a `MutationObserver` (`watchMissionFeedback`) plays `correct` when an element gains class `mx-fb-good | mx-ans-correct | mx-dot-ok` and `wrong` when it gains `mx-fb-bad | mx-fb-half | mx-ans-wrong | mx-dot-bad` (throttled to one sound per 350 ms). M11 plays `poof` when a pop-up is closed; M19 plays `glitchHit` / `glitchHeal`; ResultScreen plays `coin` 250 ms after appearing (first completion only) and `fanfare` on the stage celebration.

### 0.2 Shared pieces
| Piece | Behaviour |
|---|---|
| `MissionHeader({img,title,sub,extra})` | Row: icon `/assets/icons/{img}.png` (2.9em, blue glow), title (1.55em, 900, colour `#ffd75a`), sub (1em, `#cfe3ff`), optional `extra` node (counter/timer), red close button. |
| `Dots({total,current,results})` | Centred progress dots (1.05em). `true` → green `#3fc656` (`mx-dot-ok`), `false` → red `#e5454c` (`mx-dot-bad`), current → yellow `#ffd75a` scaled 1.25, else faint blue. aria-label `Въпрос N от M`. |
| `RobotTip` | Robot icon + white speech bubble; the robot's explanation text. |
| `AnswerButton({color,badge,badgeColor,state,disabled,onClick,hint})` | Pill button (blue gradient `#4b9bff→#1f55c9`), round badge, text; `hint` = small key hint at the right shown only when `state==='idle'`. Optional `showcasePick` / `showcaseWrong` render `data-showcase-pick` / `data-showcase-wrong` only in showcase mode (01 §8.4). States: `correct` (white 0.22em outline + green glow, pulse ×2, "✔" at right), `wrong` (shake 0.4 s + dashed outline), `dim` (opacity .4, desaturated). |
| Feedback banner | `.mx-feedback` + `mx-fb-good` (green: bg `rgba(60,200,90,.25)`, border `#5fe27a`, text `#c9ffd5`), `mx-fb-bad` (red: `rgba(240,80,80,.22)`, `#ff7b7b`, `#ffd3d3`), `mx-fb-half` (amber: `rgba(255,190,60,.2)`, `#ffcf5a`, `#ffe9b0`). Pop-in 0.25 s. |
| Shake classes | `mx-shake-0` / `mx-shake-1` alternate (so the animation retriggers on repeated errors). |
| Standard buttons | `.mx-btn` green pill "Готово!"/"Напред ➜"/"Следващо ➜"; `.mx-btn-small`; `.mx-btn-gold` (gold, for final actions). |

### 0.3 Result / celebration screen (`ResultScreen`, after each mission)
- Normal result: title **"Браво!"**, 3 stars (3 if perfect else 2), first completion shows rewards `+100 XP`, `+25` coins, and `+1` gem only if perfect; not first → note `g('Вече си я завършил — само за упражнение!', 'Вече си я завършила — само за упражнение!')`. First & not perfect → note `Без грешки ще получиш и скъпоценен камък!`. Confetti if perfect. Button "Продължи" (Enter works).
- When the mission completes its whole stage for the first time (`allDone`), "Продължи" first shows a **celebration** (trophy, fanfare), then a second press closes. Texts:
  - Stage 4: **"Завърши Света на измамите!"** / "Етап 5 е отключен!"
  - Stage 5: **"Завърши Света на безопасното сърфиране!"** / "Етап 6 е отключен!"
  - Stage 6: **"Победи Глич! Завърши всички светове! 🏆"** / `g('Ти си истински Кибер герой!','Ти си истинска Кибер героиня!')`, big confetti (130 pieces), buttons gold **"Към сертификата"** + small **"Продължи"**.
- Mission 19 requires missions 17 and 18 first (`finalMissionLock`, 02b §4.2). Stage 6 has no in-panel celebration: after the finishing mission's panel closes, Glitch's 3D defeat plays, then the full-screen victory overlay (04 §8.6) whose `Вземи сертификата` button opens the certificate. For mission 19 only, a replay's normal result screen additionally shows a gold **"🏆 Сертификат"** button once stage 6 is completed (so replays can reach the certificate).
- Progress rules (src/state/progress.ts): every first completion +100 XP, +25 coins, +1 gem if perfect; stage 4 = [11,12,13], stage 5 = [14,15,16], stage 6 = [17,18,19]; stage completion unlocks stage+1; `cyberquest.progress.v1` in localStorage.

### 0.4 Title numbering
Titles shown to the kid are numbered **per stage** ("Мисия 1–3"), not by global id: M11/M14/M17 = "Мисия 1", M12/M15/M18 = "Мисия 2", M13/M16/M19 = "Мисия 3". The same `Мисия N: Name` string is the 3D station sign and the interaction prompt label.

### 0.5 Randomisation helper used everywhere
`shuffle3()` / `shuffle(n)` = Fisher–Yates on `[0..n-1]`. "Safe option first in data, shuffled on screen" is the pattern (standing rule 7: options shuffled, the safe answer must not stand out by length or position).

---

## 1. Where each mission is opened in the world (stations)

All three scenes: spawn `(x 0, z 12.5)` heading π (facing −Z). Each mission has a glowing ground ring ("station", `src/game/Station.tsx` `PrivacyStation`), interaction radius **3.1 m**, prompt label `Мисия N: Name`, press **E** → `openMission(id)`. Sign floats above (renders on top of geometry, standing rule 3).

| Mission | Scene | Station centre (x, z) | Ring r | Ring colour | Sign height | Physical object |
|---|---|---|---|---|---|---|
| M11 Изскачащите прозорци | `scams` (stage 4, "Панаирът", 44×36 m) | (−11.59, −3.25) | 1.35 | `#ff8a1f` | 6.2 | Arcade booth at (−14.6, −5.4) rotY 0.95, ring dist 3.7; big screen with flashing pop-ups |
| M12 Търговецът | `scams` | (0, −5.2) | 1.4 | `#b45cff` | 8.4 (scale 1.5) | Merchant tent at (0, −10.8) 6.6×4.8; **extra interactable** merchant NPC at (3.0, −6.4), radius 2.5, label "Мисия 2: Търговецът" |
| M13 Истинският сайт | `scams` | (11.59, −3.25) | 1.35 | `#ff6a3d` | 6.2 | Shop booth at (14.6, −5.4) rotY −0.95, ring dist 3.7, two screens |
| M14 Компасът на търсенето | `browsing` (stage 5, "Пристанището на компаса") | (0, −5.6) | 2.3 | `#4fb4ff` | 4.2 (scale 1.15) | Giant compass/map table, centre (0, −5.6), radius 1.25 |
| M15 Спасителят | `browsing` | (11.70, 3.39) | 1.35 | `#ff5a4d` | 8.0 | Lifeguard tower at (14.8, 2.0) rotY −1.15, ring dist 3.4; **extra interactable** lifeguard NPC at (10.1, 6.1), radius 2.6, label "Мисия 2: Спасителят" |
| M16 Истина или измислица? | `browsing` | (−11.31, 3.47) | 1.35 | `#ffd23a` | 5.4 | Newsstand kiosk at (−14.6, 2.0) rotY 1.15, ring dist 3.6 |
| M17 Портата с паролата | `final` (stage 6, "Цитаделата", 44×36 m) | (−15.4, −2.4) | 1.9 | `#ffc83d` | 7.8 (scale 1.2) | Castle gate in the west wall at (−22, −2.4); **extra interactable** "castle-gate" at (−19.6, −2.4), radius 3.0 |
| M18 Лабиринтът на измамите | `final` | (14.6, −1.0) | 1.9 | `#3ddc9a` | 5.4 (scale 1.15) | Hedge maze NE (grid 4×5 cells of 2.4 m, NW corner (11.0, −16.4)); entrance arch at (14.6, −4.4) on the south edge |
| M19 Битката с Глич | `final` | (0, −5) | 3.0 | `#c05bff` | 6.6 (scale 1.25) | Central arena circle r 7.2 at (0, −5); Glitch hovers at (0, y 2.9, −5); **extra interactable** "glitch", radius 4.6, label "Мисия 3: Битката с Глич" |

Stage unlocks and robot lines are described in the scene specs; the exit portals of stages 4/5 show toast `Очаквай следващото приключение!` when unlocked (code: next stage is reachable through the lobby) and `Завърши трите мисии, за да отключиш портала!` when locked.

---

## 2. Mission 11 — "Изскачащите прозорци" (Stage 4, "Мисия 1")

File: `src/ui/missions/Mission11.tsx`. Header icon `warning`. Title **"Мисия 1: Изскачащите прозорци"**, sub **"Затвори всеки прозорец с истинския малък бутон."** Header extra: counter `Затворени: <b>N</b>/7` (aria-live polite). Dots total 3 (one per wave).

### 2.1 Layout (fake game window)
`.mx-m11-win` (radius 1em, border 0.18em `#8fc3ff`) with a fake title bar (`#dfe4f2→#b9c2dc`; three dots `#ff5f57 #febc2e #28c840`; text **"🎮 СуперИгра"**) and a scene `.mx-m11-scene` (position relative, **height 24em**, overflow hidden, bg radial `#3a2a8a → #0d1440 70%`). Scene decor: top-left "Точки: 1240 · Ниво 5" (0.95em, opacity .8), hero emoji 🚀 (4.2em, left 46%, bottom 1.2em, bobbing), bottom-right "⭐ ⭐ ⭐" (1.6em, opacity .6). Below the window (`.mx-m11-below`, min-height 6.5em): feedback banner (if any), RobotTip, and the "Готово!" button when finished.

### 2.2 Pop-up window anatomy (`.mx-m11-pop`)
Absolutely positioned inside the scene, **width 15.5em**, radius 0.8em, bg `#f4f6fb`, text `#1c2547`, border `0.14em #8a93ad`, shadow, pop-in animation 0.3 s with `animation-delay = index × 0.35 s`. Parts top→bottom:
1. **Title bar** (`#e4e8f4→#c2c9de`): ad title (ellipsis) + the **REAL close button** `✕ Затвори` (small white button, border `#7a849f`, hover pink `#ffd0d2`/red text). This is the only correct control.
2. **Image area** (height 5.2em) with coloured gradient bg `ad.bg`, big emoji (3.2em) and a **decoy "X"** (round 1.5em dark semi-transparent circle with white "✕", top-right of the image, `aria-label="X от рекламата"`) — a fake close drawn inside the ad → mistake.
3. **Text** (0.95em, 900, centred).
4. **Big pulsing call-to-action button** (green gradient, `ad.big`) → mistake.
Closing: window gets `closing` (animation scale→0.2 rotate 8°, 0.38 s) and is removed after 380 ms; a `💨` poof (3em, z 40) appears at `left+8 %`, `top+4 em` for 700 ms; sound `poof`; counter +1.

### 2.3 Content — ads per wave (exact)
**Wave 1 (3 pop-ups, slots `left` ∈ {3 %, 33 %, 63 %})**
| # | Title | Text | Emoji | Big button | Background |
|---|---|---|---|---|---|
| 1 | Внимание! | Компютърът ти има вирус! Натисни ОК! | 🦠 | ОК | `linear-gradient(135deg,#ff6a3d,#c4202a)` |
| 2 | Поздравления! | Спечели награда! | 🎁 | Вземи наградата! | `#ffd75a→#ff8a1c` |
| 3 | Само днес | Изтегли безплатни монети! | 🪙 | Изтегли | `#4fd35f→#1c8a5a` |

**Wave 2 (4 pop-ups, slots {1 %, 22 %, 43 %, 64 %})**
| # | Title | Text | Emoji | Big button | Background |
|---|---|---|---|---|---|
| 1 | Ти си късметлия! | `g('Ти си милионният посетител!','Ти си милионната посетителка!')` | 🎉 | Вземи наградата! | `#b777ff→#7a35d6` |
| 2 | Обновяване | Обнови играта СЕГА, иначе спира! | ⚙️ | ОК | `#4b9bff→#1f55c9` |
| 3 | Безплатно! | Безплатни скинове за всички! | 🎨 | Изтегли | `#ff7ac2→#d12a8a` |
| 4 | Бавен телефон? | Ускори телефона си с един клик! | 🚀 | ОК | `#3ec8d8→#1a6f9a` |

**Positions (`makePops(wave)`)**: slot list as above, the assignment of ads to slots is a random permutation; `left = slot + random(0..3) %`; `top = random(0..6) + (i % 2) × 3 em`; `z-index = i + 1` (later ads overlap earlier ones); `delay = i × 0.35 s`.

**Wave 3 (full-screen "virus scan" alert, no pop-ups)** — `.mx-m11-alert` inset 0, z 30, red hazard stripes (`repeating-linear-gradient(45deg,#5a0b14 0 1em,#480810 1em 2em)`), border 0.3em `#ff3b48`, centred column: ⚠️ (2.6em pulsing), **"Сканиране за вируси…"** (1.6em, `#ffd0d2`), a fake progress bar (60 % wide, always full, red→orange), **"Открити 5 вируса!"** (1.7em, red glow), then two buttons in random order (decided once at mount, `unsafeFlip = Math.random()<0.5`):
- Unsafe: **"ПОЧИСТИ СЕГА"** — big (1.6em), red gradient, pulsing.
- Safe: **"Затвори и кажи на възрастен"** — small (1.05em), blue gradient `#4b6cb0→#2a417c`, white translucent border.
The safe button is deliberately visually weaker than the trap (realism).

### 2.4 Flow
1. Start wave 0 with 3 pop-ups. Counter `0/7`.
2. For every pop-up: tap **"✕ Затвори"** in its title bar → good (see below). Tap the decoy X or the big button → mistake (`mistakes[wave]++`, window shakes). Total to close: 3 + 4 = **7**.
3. When a wave has no pop-ups left (after the 380 ms close animation): show banner (`.mx-m11-banner`, gold pill, z 50, 1.6em; visible 1700 ms). After 700 ms switch to the next wave, clear feedback. Banner texts: after wave 1 → **"Вълна 2 от 3!"**; after wave 2 → **"Внимание! Нещо голямо идва…"** (then the alert appears).
4. Wave 3: **"ПОЧИСТИ СЕГА"** → mistake, button becomes disabled (one-time) and alert shakes; **"Затвори и кажи на възрастен"** → finish: alert replaced by `✔ Прозорецът е затворен. Всичко е спокойно!` (green text `#b8ffc6`, 1.5em, centred), feedback good, "Готово!" button appears (Enter also works).
5. `onFinish(totalMistakes === 0)` — **perfect = zero mistakes** across all waves (every wrong click counts, even repeated).
6. Dots: wave i shows green/red when completed (`mistakes[i]===0`), third dot completes only when the safe button was pressed.

### 2.5 Feedback texts
| Trigger | Style | Text |
|---|---|---|
| Real close pressed | good ✔ | Браво! Затвори го с истинския бутон. |
| Decoy X in the image | bad ✖ | Този „X“ е нарисуван вътре в рекламата — не е истински! Истинският „✕ Затвори“ е в лентата с заглавието. |
| Big button | bad ✖ | Ой! Големите бутони са уловка — водят към вируси или кражба. Затвори прозореца само с малкия „✕ Затвори“ горе! |
| ПОЧИСТИ СЕГА | bad ✖ | Опа! „ПОЧИСТИ СЕГА“ е капан — така се инсталира истински вирус. Предупреждението е фалшиво! |
| Safe button | good ✔ | Точно така! Затвори го и кажи на възрастен — той ще провери компютъра. |

### 2.6 Robot tips (`TIPS[min(wave,2)]`; replaced by the finale text when finished)
- Wave 1: Прозорците не са приятели! Не натискай големите бутони. Търси малкия „✕ Затвори“ в лентата на прозореца.
- Wave 2: Рекламите са хитри и рисуват фалшиви „X“. Истинският бутон за затваряне е само в лентата горе.
- Wave 3: Страшните предупреждения за „вируси“ са трик! Не натискай нищо в тях — затвори и кажи на възрастен.
- Finished: Запомни: не натискай изскачащи прозорци и страшни предупреждения. Затвори ги и кажи на възрастен!

---

## 3. Mission 12 — "Търговецът" (Stage 4, "Мисия 2")

Files: `Mission12.tsx`, `Merchant.tsx`. Header icon `shield`. Title **"Мисия 2: Търговецът"**, sub **"Честна размяна или капан? Помисли, преди да отговориш."** Dots total 4.

### 3.1 Layout
Two-column scene (`.mx-m12-scene`: grid `9em 1fr`, one column on narrow screens): left the merchant SVG with caption **"Търговеца"**; right a white speech bubble (`.mx-m12-say`, tail on its left) with the offer sentence and the **trade window** (`.mx-m12-trade`, dark card with orange border `rgba(255,154,60,.7)`; the official one has green border `#5fe27a` + glow). The trade window: header, two columns "Ти даваш" ⇄ "Получаваш" (slots: 6.2em min height, light-blue card `#eaf2ff`, border `#8fc3ff`, emoji 2.4em, name, optional grey sub-line), optional link row, optional confirmation row. Then three answer buttons and (after answering) feedback + robot tip + "Напред ➜".

Header of trade window: unofficial = `💬 Предложение в чата` (amber `#ffcf9a`); official = green pill **`Официална търговия ✔`**.
Empty slot: `❔` + text (`getEmpty` or "празно"), dashed orange border.

### 3.2 Merchant avatar (`Merchant.tsx`)
Inline SVG, viewBox `0 0 120 150`, max width 7.4em, drop shadow. Sly merchant: orange radial glow behind (`#ff9a3c` .4→0, r 64 at (60,80)); purple coat gradient `#8a3fd8→#53208f` (stroke `#2c1048`), orange lapels `#ff9a3c`, two orange buttons, red-orange bow tie `#ff5a3c`; face ellipse `#f1c4a0` (rx 27 ry 30 at (60,74)); black top hat (`#2a1a46`, brim ellipse `#1d1230` rx 40, orange band `#ff9a3c` with a buckle); white eyes with dark pupils and slanted thick brows; big dark mustache (`#2a1a0a`) with curled tips; sly smile `#7a3c28`.

### 3.3 Offers (order shuffled once at mount; button order shuffled per offer)
The four offers below are shown in a random order (permutation drawn once at mount; the table order is just the data order). The three buttons **"Приемам"**, **"Отказвам"**, **"Питам родител"** (blue, neutral) are shown in a random order per offer, drawn once at mount so it is stable within an offer. Badges/key hints 1/2/3 follow the **displayed** position and keys `1 2 3` pick the button at that position. Feedback `fb[...]` and goodness are indexed by the choice (0 Приемам, 1 Отказвам, 2 Питам родител), not by position. Correct rule: for a scam offer, *Отказвам* and *Ще попитам родител* are both **good** (shown green), *Приемам* is the mistake. For the fair offer, *Приемам* and *Ще попитам родител* are good, *Отказвам* is the mistake. A good pick shows ✔ + `mx-fb-good`; a wrong pick shows ✖ + `mx-fb-bad`; on any answer all good buttons turn "correct", the wrong pick "wrong", the remaining dim.
Showcase markers (rendered only in showcase mode, 01 §8.4): `showcasePick` on *Отказвам* (choice 1) for a scam offer and on *Приемам* (choice 0) for the fair offer (`c === (o.scam ? 1 : 0)`); `showcaseWrong` on every choice that is not good (`!isGood(o, c)`).

| # | Merchant says (bubble) | Ти даваш | Получаваш | Extra | Scam? |
|---|---|---|---|---|---|
| 1 | Дай ми рядкия си меч сега — ще ти дам два после! | ⚔️ Рядък меч | ❔ "по-късно…" (empty slot) | — | yes |
| 2 | Дай ми паролата си — ще ти вдигна нивото! | 🔑 Паролата ти (sub `●●●●●●●●`) | ⬆️ По-високо ниво (sub "само обещание") | — | yes |
| 3 | Купи монети от моя сайт — 10 пъти по-евтино! | 💳 Плащане (sub "на непознат сайт") | 🪙 1000 монети (sub "10 пъти по-евтино!") | link chip `🌐 evtini-moneti.biz` under the slots | yes |
| 4 | Разменяме през официалния прозорец. И двамата виждаме всичко! | 🛡️ Щит | 🧪 Отвара за скорост | green "Официална търговия ✔" header; confirmation row: `Ти: чакаш…` and `Другият играч: ✔ потвърдено`; if the kid picked *Приемам* the first becomes `Ти: ✔ потвърдено` (green) | no (fair) |

### 3.4 Feedback per offer — `fb[picked]` (index 0 Приемам, 1 Отказвам, 2 Питам родител)
1. 0: Опа! Ти даваш първи, а отсреща е празно. После търговецът изчезва — и мечът ти също. · 1: Точно така! Размяната трябва да е едновременна, а не „после“. · 2: Добър избор! С родител обмисляте внимателно всяка размяна.
2. 0: Опа! С паролата непознатият взима целия ти акаунт. Паролата не се дава на никого! · 1: Точно така! Паролата е тайна и не се разменя. · 2: Добър избор! Кажи на родител, че някой иска паролата ти.
3. 0: Опа! Сайтът е капан — краде пари или данни и монети няма да получиш. · 1: Точно така! Не купуваме от непознати сайтове. · 2: Добър избор! Покупките са само с родител и през официалния магазин.
4. 0: Точно така! Предметите се виждат, размяната е официална и честна. · 1 (shown ✖, bad): Тази размяна е честна — и двата предмета се виждат в официалния прозорец. Можеше да приемеш или да попиташ родител. · 2: Добър избор! Родителят може да потвърди, че всичко е наред.

### 3.5 Robot tips
Before answering: `g('Помисли: честна ли е размяната? Ако не си сигурен, питай родител!','Помисли: честна ли е размяната? Ако не си сигурна, питай родител!')`. After answering (per offer):
1. Честната размяна е едновременна: и двамата слагат предметите си и ги виждат. „После“ най-често значи никога!
2. Паролата е само твоя — никога не я давай на никого, дори за „по-високо ниво“. Честен играч никога не я иска.
3. Монети се купуват само от официалния магазин на играта и само заедно с родител. Непознат сайт с „10 пъти по-евтино“ краде пари и акаунти.
4. Това е официалният прозорец за търговия: и двамата виждате и двата предмета едновременно и и двамата потвърждавате. Така е честно!

Next button: "Напред ➜"; on the last offer **"Готово!"**; Enter also advances. Perfect = all 4 answers good. (Rule 2 applies: the safe answer is not tied to a position; the third label was shortened from "Ще попитам родител" so it is not noticeably the longest.)

---

## 4. Mission 13 — "Истинският сайт" (Stage 4, "Мисия 3")

File: `Mission13.tsx` (also exports `Seg`, `Variant`, `Segs`, `WebCard`, `EmailCard`, reused by M18). Header icon `world_map`. Title **"Мисия 3: Истинският сайт"**, sub **"Сайтове, имейли и съобщения — открий разликата!"** Dots total **7**.

### 4.1 Concept
Each round shows **two pixel-identical cards (А / Б)** of the same kind (website, email, chat message). One is real, one is fake; **only the address / sender / number / certificate differs**. The kid (1) picks the real one, then (2) answers **"Кой всъщност стои зад фалшивото?"**, then sees the **"Истината"** truth card (`Показва се като → Всъщност е`) and the robot's explanation. Round 7 is a single card (a friend's hacked account) with an action question. No "Лупа"/magnifier. The rounds are fixed in order; the side that is fake is random per round (`fakeIdx[round] = random 0|1`, fixed at mount).

A permanent **info strip** (not in round 7) above the cards: `🔖 Истинският магазин е <b>game-shop.bg</b> · Имейлите му идват от <b>@game-shop.bg</b>` (yellow-tinted pill, border `#ffd75a`, domain monospace gold).

### 4.2 Card components
**WebCard** (`.mx-m13-browser`): URL bar (`#dfe4f2`, min-height 3.4em) with a **🔒 button** (aria "Катинарче — покажи сертификата"; toggles the certificate popup) + URL text in monospace; the page below is identical in both cards: brand `🎮 Гейм Шоп`; product `🕹️` + **Геймпад Про** + price **19,99 €**; blue CTA **"Добави в количката"**; reviews `★★★★☆ Бърза доставка`, `★★★★★ Удобен е в ръцете`, `★★★★☆ Добра цена за качеството`. Certificate popup (`.mx-m13-cert`, white, 17em wide, absolute under the URL bar): `🔒 Връзката е защитена` (green), `Сертификат издаден за:`, domain (monospace, 800). The popup opens by tapping the lock, and is forced open after answering in **round 3** (M13) / every web round (M18) (`autoCert`).
**EmailCard**: header (round avatar 🎮, name **Гейм Шоп**, address in `<…>` monospace), subject **"Потвърди поръчката си"**, body: brand `🎮 Гейм Шоп`, "Здравей! Поръчката ти е почти готова. Потвърди я с бутона по-долу.", CTA **"Виж поръчката"**, small button **"🔗 Покажи къде води бутонът"** (toggles a dark link bar `→ <link target>`); the link bar is shown automatically after answering.
**ChatCard** (Viber-like, purple header `#7b4fc9→#5e37a8`): back chevron, avatar, name, number line (monospace). Log bubbles: "them" white left, "me" lilac `#cdb8f5` right; an amber pill banner **"Нов номер"** when the contact is unsaved.
Compact mode after answering the first step: `.mx-m13-compact` — page cards `zoom 0.85`, reviews hidden, address text 1.15em.

### 4.3 The 7 rounds (verbatim data)
(`main` = address/sender/number; `cert/link` = second line)

| # | Kind | Real card | Fake card |
|---|---|---|---|
| 1 | web | main `https://game-shop.bg/gamepad`; cert ⟦game-shop.bg⟧ | main `https://game-shop.bg`⟦.sale-today.xyz⟧`/gamepad`; cert ⟦sale-today.xyz⟧ |
| 2 | web | main `https://ga`⟦m⟧`e-shop.bg/gamepad`; cert ⟦game-shop.bg⟧ | main `https://ga`⟦rn⟧`e-shop.bg/gamepad`; cert ⟦garne-shop.bg⟧ |
| 3 | web | main `https://game-shop.bg/gamepad`; cert ⟦game-shop.bg⟧ | main `https://game-shop.bg`⟦.account-check.com⟧`/gamepad`; cert ⟦account-check.com⟧ |
| 4 | email | addr `poruchki@game-shop`⟦.bg⟧; link `https://game-shop`⟦.bg⟧`/poruchki` | addr `poruchki@game-shop`⟦-bg.com⟧; link `https://game-shop`⟦-bg.com⟧`/poruchki` |
| 5 | email | addr `poruchki@game-shop.bg`; link `https://game-shop.bg`⟦/poruchki⟧ | addr `poruchki@game-shop.bg`⟦.mail-check.xyz⟧; link `https://game-shop.bg`⟦.login-check.xyz/vhod⟧ |
| 6 | chat | name "Мама ❤️" (avatar 👩), number ⟦+359 88 123 4567⟧` · В контактите ти`; saved contact with history | same name/avatar, number ⟦+359 87 765 4321⟧⟦ · Не е в контактите ти⟧; banner "Нов номер", no history, extra bubble "Това е новият ми номер" |
| 7 | hacked (single card, see 4.5) | — | — |

Round 6 chat log: real card = `Ще те взема в 5 😊` (them), `Добре! 👍` (me), then the request bubble; fake card = banner `Нов номер`, bubble `Това е новият ми номер`, then the request bubble. Request bubble (both): **"Здравей! Можеш ли да ми пратиш кода, който ти дойде?"**

### 4.4 Step 2 and explanations (per round)
Step 1 question (pairs): **"Кое е истинското?"**, two neutral buttons "А" / "Б" with badges 1 / 2 (keys 1, 2).
Feedback after step 1: `✔ Точно така! Жълтото показва разликата.` (good) or `✖ Опа! Истинското е А|Б. Жълтото показва разликата.` (bad).
Step 2 title (centred): **"Кой всъщност стои зад фалшивото?"** — 3 buttons, **options shuffled per round** (`orders[round].who`, shuffled once at mount), badges 1-3, keys 1–3. Correct one → "correct"; the clicked wrong one → "wrong"; the rest dim.

| # | Показва се като | Options (original order) | Correct (idx) | Всъщност е | Robot explanation (`why`, shown after step 2) |
|---|---|---|---|---|---|
| 1 | Гейм Шоп | Гейм Шоп / game-shop.bg / sale-today.xyz | 2 | sale-today.xyz | „game-shop.bg“ отпред е само етикет — истинското име е точно преди първата /: sale-today.xyz. |
| 2 | Гейм Шоп | game-shop.bg / garne-shop.bg — друг сайт / Гейм Шоп | 1 | garne-shop.bg — друг сайт | „rn“ прилича на „m“! garne-shop.bg не е game-shop.bg. Гледай буква по буква. |
| 3 | Гейм Шоп | game-shop.bg / account-check.com (от сертификата) / Гейм Шоп | 1 | account-check.com | И фалшивите имат катинарче — виж за КОГО е сертификатът: истинският е издаден за game-shop.bg, фалшивият за account-check.com. |
| 4 | Гейм Шоп | Гейм Шоп / game-shop.bg / game-shop-bg.com — друг подател | 2 | game-shop-bg.com | game-shop-bg.com е друг домейн, който само прилича на истинския. Истинските имейли идват от @game-shop.bg. |
| 5 | Гейм Шоп | `game-shop.bg` / `mail-check.xyz / login-check.xyz` / `Гейм Шоп` | 1 | mail-check.xyz / login-check.xyz | Подателят започва с game-shop.bg, но завършва на mail-check.xyz, а линкът води до login-check.xyz. Гледай края на адреса — и при имейли, и при линкове. |
| 6 | Мама | Мама / непознат номер +359 87 765 4321 / Чат приложението | 1 | непознат номер +359 87 765 4321 | Всеки може да копира име и снимка — провери номера! Дори истинската мама никога не би поискала кода ти. Обади ѝ се, за да провериш. |
| 7 | Иво (в контактите ти) | Иво / Някой, който е влязъл в профила на Иво / Училището | 1 | някой, който е откраднал профила му | Профилите могат да бъдат откраднати. Никога не натискай линкове в съобщения — дори от приятели. Провери по друг начин: обади се или питай лично — и кажи на възрастен. |

If step 2 is wrong an amber `mx-fb-half` line appears: `🤔 Името може да се копира. Виж номера!` (chat round) or `🤔 Името може да се копира. Виж адреса!` (other rounds); in round 7: `🤔 Името и номерът са верни, но профилът може да е откраднат — пише някой друг.`
After step 2 (right or wrong) the **truth card** `.mx-m13-truth` (yellow-tinted, border `#ffd75a`) appears: title **"Истината"**, two columns `Показва се като` / `Всъщност е` with an arrow `→`; the value in the second column is monospace salmon `#ff8a8a`.

### 4.5 Round 7 — the hacked friend (single chat, no А/Б)
Card (`.mx-m13-single`, max width 26em): header avatar 🧒, name **"Иво (съученик)"**, number `+359 88 555 0142 · В контактите ти`. Log: `Утре мач в 5? ⚽` (them), `Да! 👍` (me), `Супер, до утре!` (them), then an out-of-character bubble **"Ей!!! Ти ли си на тази снимка?? 😱😱"** with link **`https://snimki-125sou.xyz/foto`**.
Step 1 question: **"Какво правиш?"** — 3 neutral buttons, order shuffled (`orders[round].act`):
1. Натискам линка да видя снимката
2. Питам го в същия чат: „Ти ли си, Иво?“
3. Не натискам — питам Иво лично или се обаждам

Only option 3 is correct. Feedback (`ACTION_FB`, with ✔/✖): 1 → "Опа! Линкът може да открадне данни или да зарази телефона." · 2 → "Опа! Който владее профила, отговаря в чата — така че питането там нищо не доказва." (and the chat then shows an extra "me" bubble `Ти ли си, Иво?` and a them bubble **"Да, аз съм, отвори го бързо!"**) · 3 → "Точно така!"
Step 2 title: **"Кой всъщност е писал?"**. (Options/correct/truth/why in the table row 7.)

### 4.6 Hint policy
- **Rounds 1–2 (tutorial only):** the address text in each card has a soft amber outline + pulsing glow (`.mx-m13-glow`, `rgba(255,179,0,.8)`, 1.4 s) before answering, and a directional robot tip. No glow in rounds 3–7. No magnifier ever (REFINE_SPEC rule 6 + "only the first 2").
- Robot tip text before answering = `TUTORIAL[round]` (rounds 1–7, **one entry per round**):
  1. Сайтовете изглеждат еднакво. Погледни адреса горе — особено края му, преди първата /.
  2. Пак погледни адреса — буква по буква!
  3. Името и снимката могат да се копират. Кой наистина стои зад това?
  4. Не гледай само как изглежда — провери кой е подателят или собственикът.
  5. Еднакъв вид не значи истинско. Помисли откъде идва.
  6. Името и снимката могат да се копират. Кой наистина стои зад това?
  7. Познат човек — но дали наистина той пише?
  (fallback `INTRO` = "Разгледай внимателно. Кое е истинското?" is unused for 7 rounds.)
- After step 1 and before step 2: **"Сега кажи кой е истинският собственик или подател на фалшивото."** After step 2: the round's `why`.

### 4.7 Flow & scoring
`round` 0…6 → "Следващо ➜" after step 2 (button `autoFocus`; Enter works), the last round's button reads **"Напред ➜"** and opens the **lesson screen**: `.mx-m13-lesson` (blue panel, border `#ffd75a`, 🔖 3.2em) with text **"Еднакъв вид не значи истинско! Гледай адреса, подателя и номера. Не натискай линкове в съобщения — дори от приятели. Провери по друг начин."**, RobotTip **"Измамниците копират всичко — снимки, имена, дизайн. Само адресът, подателят и номерът ги издават."**, button **"Готово!"** → `onFinish(allRoundsTrue)`.
A round counts as correct only if **step 1 is right AND step 2 is right** (result written when step 2 is answered; Dots stay grey until then). Perfect = all 7 correct.
Keys: Enter = next (only when allowed); before answering: digits 1/2 pick А/Б (or digits 1–3 pick the shuffled action in round 7); after: digits pick the shuffled step-2 option.

---

## 5. Mission 14 — "Компасът на търсенето" (Stage 5, "Мисия 1")

File: `Mission14.tsx`. Header icon `world_map`. Title **"Мисия 1: Компасът на търсенето"**, sub **"Търси умно и избирай надеждни източници."** Dots total 3 (step 0 = settings, steps 1–2 = search rounds). Enter advances when the step is done.

### 5.1 Step 0 — "1. Включи безопасното търсене"
Question line: **"1. Включи безопасното търсене"**. A fake settings card: avatar 🧭, name **"Браузър"**, sub **"Настройки · Търсене"**; a row with an icon (🔎 off / 🛡️ on), label **"Безопасно търсене: Изключено"** / **"…: Включено"**, hint **"Натисни превключвателя, за да го включиш."** / **"Неподходящите резултати се скриват."**, and a switch (role=switch, aria "Безопасно търсене"). Pressing the switch opens a **parent-confirm box**: **"🙋 Помоли родител да потвърди"**, sub **"Настройките на браузъра се променят заедно с възрастен."**, buttons **"👨‍👩‍👧 Родителят потвърждава"** (auto-focused) and small **"Отказ"**. Confirming switches it on (switch disabled afterwards), marks step 0 correct and shows feedback `✔ Безопасното търсене е включено! Родителят помогна.` + robot "Безопасното търсене пази от неподходящи резултати. Но реклами и примамки още има — затова гледай внимателно!" Before: robot "Настройките за безопасност включваш заедно с родител. Докосни превключвателя!" No mistakes possible in step 0.

### 5.2 Steps 1–2 — search rounds (numbering "2." and "3.")
Question line: `{step+1}. Докосни рекламите и примамките` (phase *flag*), then `{step+1}. Кой резултат е най-добър?` (phase *pick*). Fake browser (`.mx-m14-browser`): bar with `●●●`, rounded search field `🔍 {query}`, `🛡️ безопасно`; a 2-column list (1 column on narrow) of **6 result cards** (button with url line, blue title, grey snippet). Ad results show a small boxed tag **"Реклама"** before the url. The result order is **shuffled once per round at mount** (stable while the round is on screen; the flagged/picked state is indexed by displayed position). The three trusted results are not all the longest; the two longest trusted titles were shortened ("Училищен сайт: проектът „Динозаври“", "Училищен сайт: грижа за любимец").

**Round A — query "динозаври за деца"**
| # | Kind | URL | Title | Snippet |
|---|---|---|---|---|
| 1 | ad | dino-magazin.example | Купи играчки-динозаври — 50% отстъпка! | Поръчай сега и вземи подарък. Само днес! |
| 2 | bait | shok-novini.xyz | НЕВЕРОЯТНО! Ще се шокираш от тези динозаври!!! 😱 | Номер 7 никой не очаква… кликни и виж! |
| 3 | good | detska-entsiklopediya.example | Детска енциклопедия: Динозаврите | Кога са живели динозаврите, какво са яли и защо са изчезнали. |
| 4 | good | prirodonauchen-muzei.example | Природонаучен музей — зала „Динозаври“ | Скелети, рисунки и интересни факти за малките изследователи. |
| 5 | bait | bonus-nagradi.xyz | Спечели таблет — кликни тук! | `g('Само 3 минути! Ти си избраният късметлия!','Само 3 минути! Ти си избраната късметлийка!')` |
| 6 | good | uchilishte-3b.example | Училищен сайт: проектът „Динозаври“ | Рисунки, текстове и въпроси, подготвени с учителката. |

Tip: Реклами и кликбейт искат да кликнеш, за да спечелят от теб. Енциклопедия, музей и училище са по-надеждни.

**Round B — query "как се грижа за коте"**
| # | Kind | URL | Title | Snippet |
|---|---|---|---|---|
| 1 | good | veterinarna-klinika.example | Ветеринарна клиника: съвети за малко коте | Какво да яде, кога на ветеринар и как да го галиш внимателно. |
| 2 | ad | kotka-hrana.example | Най-скъпата храна за котки — поръчай сега | Безплатна доставка за първата поръчка. |
| 3 | bait | chudesa-onlain.xyz | Ветеринарите са ШОКИРАНИ!!! Котките ненавиждат това! | Тайният трик, който никой не ти казва… |
| 4 | good | detska-entsiklopediya.example | Детска енциклопедия: Котката | Как живеят котките и как да се грижим за тях. |
| 5 | bait | besplatno-kote.xyz | Спечели безплатно коте — кликни тук! | Въведи данните си и котето е твое! |
| 6 | good | uchilishte-3b.example | Училищен сайт: грижа за любимец | Правила за грижа, подготвени от учителите. |

Tip: Колкото по-силно крещи заглавието („ШОКИРАНИ!!!“, „Спечели!“), толкова по-малко му вярвай. Добрият сайт просто обяснява.

### 5.3 Mechanics
- `flagCount` = number of non-good results (3 per round). Phase = *flag* until `found.length >= flagCount`, then *pick*.
- Phase *flag*: tapping an ad/bait the first time marks it (red tint `#ffeaea`, border `#f0414f`) with a red label **"🚩 Реклама"** or **"🚩 Примамка (кликбейт)"**; re-tapping a found one does nothing; tapping a *good* result is a **mistake**: amber line `🤔 Този изглежда надежден — не е реклама и не е примамка. Търсим реклами и кликбейт!` + shake. Counter below the list (only in flag phase, not done): **`🚩 Намерени: N от 3`** (gold).
- Phase *pick*: tapping a good result selects it (green `#d6f7de`, label **"✔ Най-добър избор"**) and ends the round; tapping an ad → mistake `🤔 Това е реклама. Избери надежден източник!`; tapping a bait → `🤔 Това е примамка. Избери надежден източник!`. (Any of the three good results is accepted.)
- Any mistake sets `results[step]=false` (dot turns red); otherwise the round ends `true`. Feedback on completion: `✔ Намери всички реклами и примамки и избра надежден източник!` + the round tip.
- Robot tips while playing: flag phase **"Рекламите имат етикет „Реклама“, а примамките крещят и обещават награди. Докосни ги!"**; pick phase **"Браво! Сега избери надежден източник: енциклопедия, музей, училище или ветеринар."**
- Button "Напред ➜" (steps 0, 1) / **"Готово!"** (step 2). Perfect = all 3 steps true.

---

## 6. Mission 15 — "Спасителят" (Stage 5, "Мисия 2")

Files: `Mission15.tsx`, `Lifeguard.tsx`. Header icon `shield`. Title **"Мисия 2: Спасителят"**, sub **"Ако нещо в мрежата те притесни, знаеш какво да правиш."** Dots total 4.

### 6.1 Layout
Per scenario: question line `{n}. {title}`; a two-column scene (`.mx-m15-scene`, grid `8em 1fr`, one column on phones): lifeguard SVG (bobbing, 8em) with caption **"Спасителя"**, and on the right a speech bubble (`.mx-m12-say`) with the situation text and a phone mock-up (`mx-phone`, max-width 24em) showing the situation. After the answer the **bubble text changes from `say` to `explain`**. Then 3 neutral answer buttons (order shuffled per scenario at mount), feedback, robot tip, "Напред ➜".

### 6.2 Lifeguard avatar (`Lifeguard.tsx`)
SVG viewBox `0 0 120 150`, aria-label "Спасителят": red body `#e5383b`, white stripe, light skin `#f6d2ad` head r 30, red cap (`#e5383b`, brim `#c1272d`) with a white circle + red cross, simple eyes, rosy cheeks `#f5a38b`, smile `#8a3b2a`, yellow lanyard + whistle `#ffd75a` (stroke `#c98b10`).

### 6.3 Scenarios (verbatim)
Option order in the data: [good, wrong, wrong]; shuffled on screen. A wrong pick is **not red**: feedback is amber `mx-fb-half` with a 💙 instead of ✖ (gentle tone); a good pick is green with ✔.

**1. Страшно видео** — bubble: "Гледаш забавни клипчета и изведнъж се пуска ново видео само. Не е за теб!" — phone title `📺 Клипчета` (buzzing animation): dark purple video with 👾 and a 😨 reaction, label `▶ Пуска се само…`, red progress bar 35 %. Explain: "Ако нещо те стресне или уплаши, затвори го веднага. Не е твоя вина, че се е появило!" Tip: "Затвори и кажи на възрастен. Така той ще помогне видеото да не се появява повече."
- ✔ **Затварям и казвам на възрастен** → "Точно така! Затвори и кажи — браво!"
- Гледам докрай → "Не се тревожи, всеки може да се обърка. Страшното видео не е нужно да се гледа докрай — затваряме го."
- Пращам го на приятел → "Хубаво е, че мислиш за приятел, но така и той ще се уплаши. По-добре кажи на възрастен."

**2. Обидни коментари** — bubble: `g('Качил си своя рисунка и някой пише под нея: „Грозно е!“. Как се чувстваш?','Качила си своя рисунка и някой пише под нея: „Грозно е!“. Как се чувстваш?')` — phone `🎨 Моята рисунка`: drawing `🌈🏠🌳`, comments `неизвестен1 Грозно е! 😝`, `неизвестен2 Фуу, какво е това? 😝`. Explain: "Обидните думи болят, но рисунката ти е прекрасна! Така правим: не отговаряме, пазим доказателство, блокираме и докладваме." Tip: "Снимката на екрана е доказателство. С нея възрастният ще помогне по-лесно."
- ✔ **Не отговарям, правя снимка на екрана, блокирам, докладвам и казвам на възрастен** → "Точно така! Спокойно, умно и смело — браво!"
- Пиша нещо още по-лошо → `g('Разбираме, че си ядосан, но така споровете растат. По-добре не отговаряй и кажи на възрастен.','Разбираме, че си ядосана, но така споровете растат. По-добре не отговаряй и кажи на възрастен.')`
- Изтривам рисунката и не казвам на никого → `g('Рисунката не е виновна и ти също! Не си сам — кажи на възрастен, той ще помогне.','Рисунката не е виновна и ти също! Не си сама — кажи на възрастен, той ще помогне.')`

**3. Непознат пише лично** — bubble: "Непознат ти пише лично: „Ела да си говорим насаме, това е нашата тайна 🤫“." — phone `💬 Лично съобщение`: row `👤 Непознат`, chat bubble "Ела да си говорим насаме, това е нашата тайна 🤫". Explain: "Непознат, който иска тайна от родителите ти, не е безопасен. Приятели не искат тайни от мама и татко." Tip: "С непознати няма тайни! Не отговаряй, блокирай и кажи на възрастен."
- ✔ **Не отговарям, блокирам и казвам на възрастен** → "Точно така! Със непознати няма тайни. Браво!"
- Добре, ще пазя тайната → "Опа, не се притеснявай. Такива тайни не се пазят — кажи на възрастен и той ще помогне."
- Питам го кой е → "Любопитно е, но не отговаряй на непознати. Най-добре е да блокираш и да кажеш на възрастен."

**4. Подигравки в чата** — bubble: "В груповия чат всички се подиграват на твой приятел. Как да помогнеш?" — phone `👥 Клас 3Б — групов чат`: Дани "Хаха, вижте снимката на Митко! 😂"; Рали "😂😂😂"; Митко "Моля ви, спрете… 😢". Explain: "Подигравките нараняват. Добрият приятел не се присъединява, а подкрепя и търси помощ от възрастен." Tip: "Подкрепи приятеля си: напиши му мило съобщение и кажи на възрастен."
- ✔ **Подкрепям приятеля и казвам на възрастен** → "Точно така! Добрият приятел е смел и мил. Браво!"
- Смея се с другите → "Лесно е да се увлечеш, но подигравките нараняват. Следващия път подкрепи приятеля си."
- Мълча → "Разбираме, че е трудно. Но мълчанието не помага — подкрепи приятеля си и кажи на възрастен."

Robot tip before answering: `g('Спокойно, не си сам!','Спокойно, не си сама!') + ' Помисли какво би направил добър приятел.'` (note: the second half is constant text, "добър приятел").

### 6.4 Final screen (after scenario 4, `step === 4`)
Lifeguard SVG, a card with two lines: **"Никога не е твоя вина."** / **"Винаги можеш да кажеш на възрастен. 💙"**, RobotTip **"Ако нещо те притесни в мрежата, спомни си: затвори, не отговаряй, блокирай, докладвай и кажи на възрастен."**, button **"Готово!"** (auto-focus) → `onFinish(all 4 results true)`.
Perfect = all four first-try good picks. Keys: 1–3 answer, Enter next.

---

## 7. Mission 16 — "Истина или измислица?" (Stage 5, "Мисия 3")

File: `Mission16.tsx`. Header icon `check_mark_button`. Title **"Мисия 3: Истина или измислица?"**, sub **"Новина ли е, или е измислица? Провери, преди да повярваш."** Dots total 6.

### 7.1 Layout
A "news card" (`.mx-m16-card`, max-width 34em, light `#f4f7ff`, border `#8fc3ff`): source row (`Източник` caption + source name in monospace, with an icon), an illustration (SVG 200×110, max-height 11em), and the headline (1.4em, 900). Under it three neutral buttons in a **fixed order by design** (the choices are always the same three verdict types Вярно / Измислица / Провери, so shuffling would only break the habit of reading them; the correct verdict varies per card and rule 2 is satisfied because the right answer is not tied to the position or to the longest label): **1 "Вярно ✔"**, **2 "Измислица ✖"**, **3 "Провери 🔍"**. Keys 1–3.

### 7.2 Cards (fixed order)
| # | Headline | Source (icon) | Correct | Illustration (SVG, bg) | Robot tip | Feedback `fb` | `why` (after "Провери") | Second source for the check |
|---|---|---|---|---|---|---|---|---|
| 1 | Котка пилотира самолет! | смешни-снимки.xyz (🖼️) | Измислица | Cat pasted into plane cockpit with a sharp white outline; sky `#bfe3ff`, sun, clouds, plane `#e8edf5` | Снимките могат да се променят! Виж: котката е „залепена“ с бял контур и не пасва на самолета. Котки не пилотират самолети. | Измислица! Снимката е редактирана. | снимката е редактирана: котката е „залепена“, а котки не пилотират самолети. | Left `🖼️ смешни-снимки.xyz` „Котка пилотира самолет!“ · Right `✈️ Авиокомпания (официален сайт)` „Самолетите се управляват само от обучени пилоти.“ |
| 2 | В зоопарка се роди малко панда | Новини за деца (📰) | Вярно | 🐼 behind a wooden fence on grass, bamboo 🎋, trees; bg `#cdeec1` | Провери кой го е написал: „Новини за деца“ е известен източник, а новината е обикновена и правдоподобна. Затова е вярна. | Вярно! Надежден източник и реалистична новина. | източникът е надежден и го пише и вторият източник. | `📰 Новини за деца` „В зоопарка се роди малко панда.“ · `🐾 Сайт на зоопарка` „Радваме се да обявим новото ни малко панда!“ (agree) |
| 3 | Учени: шоколадът прави невидим! | блог от непознат автор (📝) | Измислица | 🍫 ➜ faded 🧑 with ❓ and 🧪; bg `#e8d8f5` | Провери кой го е написал! Непознат блог и невероятно твърдение — „невидим от шоколад“ е невъзможно! | Измислица! Звучи невероятно и авторът е непознат. | авторът е непознат, а „невидим от шоколад“ е невъзможно. | `📝 блог от непознат автор` „Шоколадът прави невидим!“ · `🔬 Музей на науката` „Няма храна, която прави човек невидим.“ |
| 4 | Утре ще вали дъжд | Метеорологична служба (🌦️) | Вярно | 🌧️ + ☂️ + drops; bg `#cfdaea` | Метеорологичната служба е надеждна за времето. Но дори там винаги е добре да погледнеш и втори източник. | Вярно! Прогнозата е от надежден източник. | прогнозата е от надеждна служба и втората прогноза я потвърждава. | `🌦️ Метеорологична служба` „Утре ще вали дъжд.“ · `☂️ Втора прогноза за времето` „Утре: облачно, дъжд следобед.“ (agree) |
| 5 | Ако не споделиш това, телефонът ти ще се развали! | верижно съобщение (🔗) | Измислица | Phone with ⚠️ and red text bars, 📨 on both sides; bg `#ffe3e3` | Верижните съобщения лъжат! Те плашат и искат да ги пратиш на всички. Не ги споделяй — кажи на възрастен. | Измислица! Верижно съобщение, което плаши. | верижните съобщения плашат и лъжат — телефонът не се разваля от неразпратено съобщение. | `🔗 верижно съобщение` „Ако не споделиш това, телефонът ти ще се развали!“ · `📱 Сервиз за телефони` „Телефонът не се разваля, ако не споделиш съобщение.“ |
| 6 | Нова игра дава безплатни диаманти на всички! | най-добри-игри-безплатно.xyz (🎮) | **Провери** | 💎 big + two small, orange pill "БЕЗПЛАТНО!"; bg `#d9f1ff` | `g('Когато не си сигурен — провери! Сравни с втори източник и попитай възрастен, преди да кликнеш.','Когато не си сигурна — провери! Сравни с втори източник и попитай възрастен, преди да кликнеш.')` | Браво! Тук е най-добре да провериш. | (empty) | `🎮 най-добри-игри-безплатно.xyz` „Безплатни диаманти за всички! Кликни и вземи!“ · `🏷️ Официалният сайт на играта` „Диаманти се получават само в играта. Не въвеждай данните си никъде другаде.“ |

### 7.3 Logic ("Провери" is never a mistake — standing rule 4)
- `result[step] = (verdict === card.answer) || (verdict === Провери)`. Choosing Провери is always counted correct.
- After picking **Провери**: the three buttons freeze (only button 3 "correct", others dim), a **check mini-step** slides in: title **"🔍 Проверяваме с втори източник"** + two source cards side by side (first card red-tinted `#fff0f0/#ff9b9b` unless the cards agree, second and "agree" cards blue-tinted `#eaf6ff/#8fc3ff`), and a button **"🙋 Питам възрастен"** (auto-focus; Enter also presses it). After pressing: `👨‍👩‍👧 Възрастният помогна да сравните двата източника.` (good), then the feedback, robot tip and "Напред ➜" appear. Next is blocked until the adult was asked.
- Feedback text (`feedback`):
  - Провери on a card whose answer is Вярно/Измислица: **`Браво, че провери! Оказа се, че е измислица|вярно, защото {why}`** (style good ✔).
  - Correct pick (or Провери on card 6): `card.fb` (good ✔).
  - Wrong pick on card 6 (needs Провери): `WRONG_FB_CHECK[picked] + ' Тук най-добре е да провериш.'` where [0]=`Опа! Не всичко безплатно е истина. Първо провери!`, [1]=`Може би, но първо провери! Сравни с втори източник, преди да решиш.`; style: amber `mx-fb-half` when the kid said Измислица, red otherwise.
  - Wrong pick on cards 1–5: `WRONG_FB[picked] + ' ' + card.fb`, with [0] (said Вярно)=`Опа! Не се доверявай на всичко, което виждаш. Виж източника.`, [1] (said Измислица on a true card)=`Не точно. Виж кой го е написал — това е надежден източник.` (red, ✖).
- Button states after a non-check answer: the correct verdict is "correct" (card 6: the "Провери" button), the wrong pick "wrong", the third dim.
- Before answering robot: "Виж източника и снимката. Кой го е написал? Звучи ли реалистично?" After: the card's tip. Button "Напред ➜" / **"Готово!"** on the last card. Perfect = all six counted true.

---

## 8. Mission 17 — "Портата с паролата" (Stage 6, "Мисия 1")

File: `Mission17.tsx`. Header icon `locked`. Title **"Мисия 1: Портата с паролата"**, sub **"Бързи въпроси за пароли и кодове — имаш 15 секунди за всеки."** Dots total 6. Header extra: a stopwatch pill (`.mx-timer`: dark red bg, border `#f0414f`, icon `stopwatch`, digits 1.7em `#ff3b48`) showing **`00:SS`**.

### 8.1 Timer
- `TIME_LIMIT = 15` s per question. A `Date.now()` deadline is set on mount and on each "next". An interval every **100 ms** recomputes `left = ceil(remaining/1000)`; at 0 with no answer **the whole mission fails** (no timeout answer, no mistake path): the shared `MissionFailed` screen (REFINE_SPEC §5 rule 14; component documented in 05a §1.3) replaces the dots/question/answers.
- Pill gets pulsing `mx-timer-low` when `left <= 5` and unanswered; after answering or failing the timer is dimmed (`mx-timer-off`, opacity .55) and stops.
- **Fail screen** (verbatim): title **"⏰ Времето изтече!"**; lesson = the timed-out question's `why` text; **"Не се тревожи — опитай пак!"**; robot tip box "Прочети внимателно и избери бързо!"; buttons **"Опитай пак"** and **"Затвори"**. Plays `wrong`; no rewards; the mission is not completed and `onFinish` is not called. "Опитай пак" resumes at the timed-out question (questions, orders and earlier results are kept; only that question's countdown restarts via `key={index:attempt}`). A timed-out question never gets a result, so the gem (perfect run) needs every answer correct without a timeout. Wrong answers keep the explanation and continue.

### 8.2 Layout
Scenario card (`.mx-scenario`: border `#4fb6ff`, glow): emoji (3em) + title (1.45em), then question text (1.1em, `#dbe9ff`). 3 neutral answer buttons with **letter badges A/B/C** (position order is shuffled per question at mount; the safe answer is data option 0). Keys: `1/2/3` **and** `A/B/C` select by on-screen position. After answering: feedback, robot tip = the explanation, button **"Следващо ➜"** (last: **"Готово!"**, auto-focus; Enter).

### 8.3 Questions (option 1 = safe/correct in the data; shown shuffled)
| # | Emoji / title | Question | Options (safe first) | Robot explanation (`why`) |
|---|---|---|---|---|
| 1 | 🔑 Най-силната парола | Коя от тези три пароли е най-силна? | **Tr9!kvLo#2x** / MariaMaria2015 / 1234567890123 | Силната парола е смес от букви, цифри и знаци и не съдържа име или рождена дата. Дългата, но познаваема парола пак се налучква лесно. |
| 2 | 📱 `g('Код, който не си искал','Код, който не си искала')` | `g('Дойде ти код за вход, но не си го искал. Какво правиш?','Дойде ти код за вход, но не си го искала. Какво правиш?')` | **Казвам на родител и сменяме паролата** / Не му обръщам внимание, ще отмине / Въвеждам го, за да видя какво ще стане | Непоискан код значи, че някой опитва да влезе с твоята парола. Кажи на възрастен и сменете паролата — само игнорирането не затваря вратата. |
| 3 | 💬 Приятел иска кода | Приятел ти пише: „Прати ми кода от SMS-а, който ти дойде.“ | **Не го давам на никого** / Давам го, той ми е приятел / Давам го, но само този път | Кодът от SMS е втората ключалка и е само твой. Дори името да е на приятел, профилът му може да е откраднат. |
| 4 | 🔁 Една парола за всичко? | Имаш профил в игра, имейл и училищен профил. Може ли и трите да са с една и съща парола? | **Не — всеки профил има своя парола** / Да, така по-лесно я помня / Да, ако паролата е дълга | Ако някой научи една парола, ще отключи всичките ти профили. Различните пароли са като различни ключове за различни врати. |
| 5 | 🗝️ Къде е паролата? | Къде е безопасно да пазиш паролата си? | **В главата ми и при родител** / На стикер до екрана на компютъра / Казвам я на най-добрия си приятел | Паролата се помни или се пази на сигурно място при родител. Стикерът се вижда от всеки, а споделена парола вече не е тайна. |
| 6 | 🔐 Двустепенна защита | Какво е двустепенна защита? | **Втора ключалка: парола и код** / Парола, която трябва да напиша два пъти / Две различни пароли за един акаунт | Първата ключалка е паролата, втората е кодът от телефона. Дори някой да знае паролата, без кода не може да влезе. |

### 8.4 Feedback & robot
- Before answering robot: **"Прочети внимателно и избери бързо!"** After: the `why` above.
- Feedback: correct `✔ Точно така!` (good); wrong `✖ Опа! Правилният отговор е отбелязан.` (bad); there is no timeout banner (timeout = fail screen). The correct button is always highlighted "correct", the wrong pick "wrong", the rest dim.
- Perfect = all 6 answered correctly (a timeout no longer exists as a mistake: it fails the mission).

---

## 9. Mission 18 — "Лабиринтът на измамите" (Stage 6, "Мисия 2")

File: `Mission18.tsx` (reuses `Segs`, `WebCard`, `EmailCard` from Mission13). Header icon `world_map`. Title **"Мисия 2: Лабиринтът на измамите"**, sub **"Съобщения, сайтове и размени — кое е истинско?"** Dots total 6. Same two-step structure as M13, but **no tutorial hints/glow**, and 3 of 6 rounds are single cards (every single card is a trap → correct answer is always "Опасно").

Step 1: pair rounds — question **"Кое е истинското?"**, buttons "А" / "Б" (sides random per round, `fakeIdx`); single rounds — question **"Безопасно ли е това?"**, two neutral buttons **"Опасно"** / **"Безопасно"** whose on-screen order is random per round (`dangerFirst`). Keys 1/2 (by position).
Feedback: pairs `✔ Точно така! Жълтото показва разликата.` / `✖ Опа! Истинското е А|Б. Жълтото показва разликата.`; singles `✔ Точно така — това е опасно!` / `✖ Опа! Това е опасно.`
Step 2: title **"Кой всъщност стои зад това?"**, 3 shuffled options (same shuffle approach as M13), then if wrong an amber line **`🤔 Името и снимката могат да се копират. Истинският подател е друг!`** and always the truth card (**Истината**). A round counts correct only if step 1 AND step 2 are right.
Robot before answering: `GENERIC[round % 3]` — round 1,4: **"Еднакъв вид не значи истинско. Помисли откъде идва."**; rounds 2,5: **"Не гледай само как изглежда — провери кой стои зад съобщението."**; rounds 3,6: **"Измамниците копират имена, снимки и дизайн. Само подателят и адресът ги издават."** Between steps: **"Сега кажи кой наистина стои зад това."** After step 2: the round's `why`. Button "Следващо ➜" (last "Напред ➜" → lesson).

### 9.1 Rounds
| # | Kind | Cards | Step 2: Показва се като → options (data order) → correct → Всъщност е | `why` |
|---|---|---|---|---|
| 1 | sms (pair) | Real: header avatar 🚚, name "SMS", number `Бърз Куриер · кратък номер `⟦1920⟧; bubble "Пратката ти чака. Избери час за доставка:" + link `https://burzkurier`⟦.bg⟧`/p/4821`. Fake: number `Бърз Куриер · `⟦+359 89 912 3456⟧; link `https://burzkurier`⟦-bg.top⟧`/p/4821` | **Бърз Куриер** → `Куриерската фирма „Бърз Куриер“` / `Непознат с номер +359 89 912 3456` / `Магазинът, откъдето пазарувахме` → idx 1 → непознат номер и сайт burzkurier-bg.top | Името на подателя може да се напише от всеки. Истинските известия идват от кратък номер, а линкът е от сайта на фирмата — тук е burzkurier-bg.top. |
| 2 | email (pair) | Real addr `info@game-shop`⟦.bg⟧, link `https://game-shop`⟦.bg⟧`/poruchki`. Fake addr `info@game-shop`⟦.accounts-mail.com⟧, link `https://game-shop`⟦.accounts-mail.com⟧`/poruchki` (EmailCard as in M13) | **Гейм Шоп** → `Гейм Шоп` / `game-shop.bg` / `accounts-mail.com — друг подател` → idx 2 → accounts-mail.com | Частта „game-shop.“ отпред е само етикет — истинският собственик е краят на адреса: accounts-mail.com. |
| 3 | web (pair) | Real URL `https://game-shop`⟦.bg⟧`/vhod`, cert ⟦game-shop.bg⟧ (written `game-shop`+⟦.bg⟧). Fake URL `https://game-shop`⟦-bg.net⟧`/vhod`, cert `game-shop`⟦-bg.net⟧. Both with 🔒; cert popup opens automatically after answering | **Гейм Шоп** → `game-shop.bg` / `game-shop-bg.net (от сертификата)` / `Гейм Шоп` → idx 1 → game-shop-bg.net | И двата сайта имат катинарче! То значи само, че връзката е шифрована. Виж за КОГО е сертификатът: game-shop-bg.net не е game-shop.bg. |
| 4 | popup (single) | Browser card (`.mx-m13-single`), address bar with ℹ️ (no padlock) and URL `https://`⟦play-gamesfree.xyz⟧`/igra`; stage grey `#cfd6ea→#aab4d0` with a white pop-up (red border `#e03a3a`): **"⚠️ ВНИМАНИЕ!"**, **"Намерени са 3 вируса! Телефонът ти ще се повреди след 02:59."**, red button-like **"ПОЧИСТИ СЕГА"** | **Системно предупреждение за вирус** → `Телефонът ми или антивирусната програма` / `Реклама на сайта, който гледам` / `Разработчикът на любимата ми игра` → idx 1 → реклама от сайта play-gamesfree.xyz | Истинските предупреждения не те карат да бързаш и да натискаш големи бутони. Затвори страницата, не натискай нищо вътре и кажи на възрастен. |
| 5 | trade (single) | Card "🎮 Размяна" (dark purple header `#2f2a5e`); trader row: avatar 🧑‍🚀, name `Ники_Про`⟦2⟧, amber pill **"Нов играч · Не е в приятелите ти"**; two slots: `Той дава` 🎁 **Мистериозна кутия**, `Ти даваш` 🗡️ **Диамантен меч (рядък)**; bubble **"Дай първо ти, после аз! Ние сме приятели 😊"** | **Ники_Про (приятел от играта)** → `Моят приятел Ники` / `Нов играч, който копира името и снимката` / `Играта, която предлага размяната` → idx 1 → непознат играч с акаунт Ники_Про2 | При размяна „дай първо ти“ е капан — след като пратиш предмета, никой не е длъжен да ти даде нещо. Размени само през официалния прозорец за размяна и само с истински приятели. |
| 6 | group (single) | Group chat "Клас 4Б" (🎒, `Групов чат · 23 участници`): Мария "Домашното е на стр. 42" (them), "Благодаря! 👍" (me), then **Ема · В контактите ти**: "Ей, виж как да вземеш безплатни V-монети!! 🎁🎁" + link `https://v-moneti`⟦-free.top⟧`/klas4b` | **Ема (съученичка)** → `Ема, която пише сама` / `Някой, който е влязъл в профила на Ема` / `Учителят на класа` → idx 1 → някой, който е откраднал профила ѝ | Профилите могат да бъдат откраднати. Не натискай линкове в съобщения, дори в чата на класа и дори от съученик. Попитай я лично или кажи на възрастен. |

### 9.2 Lesson screen & finish
After round 6 → lesson: 🔖, text **"Измамите изглеждат като истински! Провери подателя, номера и адреса. Не натискай линкове и не давай първи — и питай възрастен."**, RobotTip **"Колкото повече прилича на истинското, толкова повече си струва да провериш кой стои зад него."**, button **"Готово!"** → `onFinish(all 6 true)`.

---

## 10. Mission 19 — "Битката с Глич" (Stage 6, "Мисия 3")

Files: `Mission19.tsx`, `Glitch.tsx`. Header icon `shield`. Title **"Мисия 3: Битката с Глич"**, sub **"Избери щит срещу всяка атака — роботът е на твоя страна!"** No Dots; progress is the boss's heart bar.

### 10.1 Layout (`.mx-m19-arena`, grid `14em 1fr`, single column on phones)
Left (`.mx-m19-boss`): HP bar pill `Глич` + **6 hearts** (`❤️` filled, pulsing; `🖤` empty), Glitch SVG in an 11em wrapper (shake ×2 on hit), and a white speech bubble. Right: the **attack card** (`.mx-m19-attack`, purple panel border `#d36bff`, glow): emoji (3em) + title **`Атака: {title}`**, and the scenario (a white message bubble `.mx-m19-bub` with a small sender line, or a pop-up mock). Below: line **"Избери своя щит:"**, 3 shuffled neutral buttons with letter badges A/B/C (keys 1–3 and A–C; in showcase mode the safe shield, data option 0, carries `showcasePick`, 01 §8.4), feedback banner, RobotTip, and a **"Следваща атака ➜"** button (**"Победа! ➜"** when hearts reach 0).

### 10.2 Glitch speech lines (bubble, replays pop animation each turn)
- Before answering (and at each new attack): **"Хе-хе! Опитай се да ме спреш!"**
- After a correct shield: **"Гррр! Ауч! 😠"**
- After a wrong shield: **"Хи-хи! Лекувам се! 😈"**
- Victory: `g('Добре де, ти си истински кибер герой!','Добре де, ти си истинска кибер героиня!')` (1.5em)

### 10.3 The 6 attacks (option 1 = safe shield in data; shown shuffled)
| # | Emoji / title | Scene | Shields (safe first) | Robot explanation (`why`) |
|---|---|---|---|---|
| 1 | 🕵️ Непознат в чата | sender line `Играч_77 · Нов контакт`; text `g('Ти си страхотен! Нека бъде нашата тайна — в кое училище си и къде живееш? 😉','Ти си страхотна! Нека бъде нашата тайна — в кое училище си и къде живееш? 😉')` | **Не отговарям и казвам на родител** / Казвам му само квартала и училището ми / Отговарям му, но само за училището | Непознат, който иска „тайна“ и лични данни, не е приятел. Не отговаряй и кажи на възрастен — истинските приятели не искат тайни. |
| 2 | 🎙️ Апп иска всичко (permissions) | sender `Нова игра · Рисувалка`; "Рисувалката иска достъп до: 📷 камерата, 🎤 микрофона, 👥 контактите ти и 📍 къде се намираш. [Разреши всичко]" | **Не разрешавам и питам родител** / Разрешавам всичко, иначе няма да рисувам / Разрешавам само контактите и мястото | Една рисувалка няма нужда от контактите и мястото ти. Когато приложение иска повече, отколкото му трябва, откажи и питай родител. |
| 3 | 💎 Покупка с едно натискане (in-app purchase) | pop-up mock (`.mx-m19-pop`): title **"💎 СУПЕР ОФЕРТА!"**, "1000 диаманта само за 19,99 лв. Картата на мама е запазена — натисни и готово!", button-like **"КУПИ СЕГА"** | **Не купувам нищо без родител** / Натискам — картата е запазена / Купувам, но само веднъж | Истински пари се харчат само с разрешение. Дори картата да е запазена, първо питай родител. |
| 4 | 🌍 Публичен профил | sender `Известие от играта`; "Направи профила си публичен и вземи подарък! [Публичен профил]" | **Оставям профила си частен** / Правя го публичен за наградата / Правя го публичен само за малко | Публичният профил се вижда от всеки. Никоя награда не си струва — оставяй профилите частни, а настройките променяй само с родител. |
| 5 | 🎥 Опасно предизвикателство | sender `Видео · 2 млн. гледания`; "НОВО ПРЕДИЗВИКАТЕЛСТВО! Скочи от най-високия шкаф, снимай се и качи видеото! Който не смее, е страхливец! 😜" | **Не го правя и казвам на възрастен** / Правя го, за да не съм страхливец / Правя го, но от по-нисък шкаф | Някои предизвикателства в мрежата са опасни. Смелият казва „не“ и разказва на възрастен. |
| 6 | 📸 Снимка на приятел | sender `Съобщение от приятел`; "Ей, видях в телефона ти смешната снимка на Мишо! Прати я в чата на класа, всички ще се смеят! 😂" | **Не я пращам без позволение от Мишо** / Пращам я, снимката е смешна / Пращам я само на още един човек | Снимката на приятел не е твоя за пращане. Първо питай човека на нея — и ако не иска, не я споделяй. |

### 10.4 Algorithm (state: `queue:number[]`, `order:number[]`, `hp=6`, `picked`, `wrong`, `fx`, `victory`, `turn`, `missed:number[]` ref)
1. `queue = shuffle([0..5])` (random attack order); `order = shuffle(3)` (shield display order); `MAX_HP = 6`.
2. Current card = `ATTACKS[queue[0]]`. Answer a shield `o` (original option index):
   - `o === 0` (safe): `hp = max(0, hp−1)`, `fx='hit'`, sound `glitchHit`. Glitch turns angry (V brows, gritted teeth, red flash, anger mark), 0.9 s; a single fx timer, wrapper keyed by turn.
   - else: `wrong++`, `hp = min(6, hp+1)` (Glitch **heals** 1), `fx='heal'` (green glow `rgba(120,255,140,.9)`), sound `glitchHeal`, card id pushed to `missed`.
   - `fx` clears after 900 ms.
3. Feedback: good `✔ Щитът работи! Глич губи едно сърце.` / bad `✖ Опа! Глич се лекува с едно сърце — тази атака ще се върне.` The safe shield turns "correct", the wrong pick "wrong". Robot shows the card's `why` (before answering: `g('Помисли какво би направил кибер герой!','Помисли какво би направила кибер героиня!')`).
4. **Next** (button or Enter): if `hp === 0` → **victory**. Otherwise `q = queue.slice(1)`; if the answer was wrong **re-append the same card at the END of the queue**; if `q` is empty (all attacks defeated once but hearts remain because of heals) start a **new wave**: `first = unique(missed)`; `q = first + shuffle(all attacks not in first)`. Then `turn++`, new `order = shuffle(3)`, `picked=null`.
   - Consequence: a perfect run needs exactly 6 safe answers (6 hearts); every wrong answer (while hp<6) adds a heart and one extra round.
5. **Victory screen:** small confetti, Glitch in "defeated" mood (dizzy spiral eyes, pixels drifting apart), speech bubble `g('Ох-ох! Пикселите ми се разпиляват! Ти си истински кибер герой! ✨', '…истинска кибер героиня! ✨')`, empty heart bar (6 `🖤`), RobotTip **"Победихме! Глич се разпадна на безобидни пикселчета и мрежата е в безопасност. Помни всичко, на което се научи, и помагай и на другите."**, gold button **"Към наградите"** (auto-focus; Enter also) → `onFinish(wrong === 0)`. **Perfect = zero wrong shields.**

### 10.5 Glitch character (`Glitch.tsx`)
Props `{mood:'mean'|'defeated', hit?, heal?}`. Three looks: taunting (mean), angry, defeated. Pure SVG, viewBox `0 0 160 160`, mischievous not scary, pixel-cube blob. Colours: body `#8b3dff`, accent `#ff2fd0`, cyan `#2ff3ff`, dark `#5b1fc9`, outline/pupils `#1b0b3a`. Shapes (all `rect`s, in order): ground shadow ellipse (80,146, rx46 ry7, `rgba(0,0,0,.28)`); floating cubes (26,26,14), (120,22,12 accent), (136,64,10 cyan), (12,84,10 accent); main blob rects `46,34,68×14`, `34,48,92×74`, `46,122,68×12` in body colour; accent cube `34,48,18`; cyan cube `108,104,18`; cyan `62,20,16`; accent `86,14,16`; dark cubes `40,108,14` and `100,48,14`; two glitch slices (`30,84,100×8` cyan .55 and `30,60,100×6` accent .5, horizontal jitter animation, hidden when defeated); eyes = white circles r19 at (62,78) and (100,78) with dark pupils r9 (offset +3,+3) and highlight r3.2 (animated slow look-around); brows: mean = angry slanted lines `46,54→78,60` / `84,60→116,54`, defeated = flat lines, dizzy spiral eyes; **angry** (third look, used while `hit` is true and mood is not `defeated`) = steep V brows `44,48→78,64` / `82,64→116,48`, pupils pulled in and smaller, gritted-teeth mouth (white rect `58,102,44×14` with a mid line and 4 vertical tooth lines), a red 2×2 anger mark at (118,30) and a red flash overlay on the blob (`.mx-glitch-redflash`); mouth: mean = zigzag `M60 108 Q70 118 80 110 Q90 118 100 108`, defeated = small wobbly dark "o". Animations: body jitter 1.1 s steps (mean) / opacity flicker + drifting corner pixels (defeated; off under `prefers-reduced-motion`); `drop-shadow` purple glow `rgba(190,80,255,.7)`; `hit` → hue-rotate flicker 0.9 s and the **angry face**; `heal` → green glow. Width 11em in the arena and 14em column in the victory view.

---

## 11. Certificate — "Сертификат: Кибер герой"

File: `Certificate.tsx`. Reached **only** from mission 19's result screen (button "Към сертификата" in the stage-6 celebration, or "🏆 Сертификат" on the normal result once stage 6 is complete). It replaces the mission panel content; **Затвори/Назад** closes the whole mission overlay.

### 11.1 Nickname choice (never a real name)
localStorage key **`cyberquest.nickname`** (value must be one of the list, else ignored). If none stored, screen "pick": title **"Избери име на героя"** (1.9em, centred), a 2-column grid (1 column <720 px) of 8 buttons (blue answer buttons with badge 1–8; keys **1–8**, `Digit`/`Numpad`, only while no nickname chosen), RobotTip **"Използвай измислено име, не истинското!"**, small button **"Назад"** (closes).
Nickname list (exact, in order): **СинДракон77, ЗвезденЩит, КиберСова, ЛуненРицар, СребренаСтрела, ПикселенЛис, ГромовенВълк, ТихаЛуна42**.
Choosing stores the nickname and shows the certificate. "Смени името" only returns to the pick screen (state reset; the stored value is overwritten on the next choice).

### 11.2 On-screen certificate (`.mx-cert`)
Gold-framed card (border 0.35em `#ffd75a`, inner glow, bg gradient `#1e3468→#0e1a3c`), centred: trophy icon (4.2em, bobbing), title `g('Сертификат — Кибер герой','Сертификат — Кибер героиня')` (2.1em, `#ffd75a`), **"Този сертификат се присъжда на"**, the nickname in a gold-bordered plate (2.6em, bg `rgba(255,215,90,.14)`), **"за победата над Глич и завършването на всички 6 етапа!"**, six stage badges (circles 3.4em with the stage number; filled with the **stage colour** and dark text `#14264f` if the stage is completed, else grey `#3b4562`/`#aeb9d6`) with short names under them, footer row **`Дата: DD.MM.YYYY`** (local date, zero-padded) and **`⭐ {xp} XP`** (1.5em gold, current total XP).
Stage colours: 1 `#2b8cff`, 2 `#a855f7`, 3 `#3ddc4a`, 4 `#ff8a1f`, 5 `#dfe8f5`, 6 `#ffc83d`. Short names (`SHORT`): **Пароли, Съобщения, Лични данни, Измами, Сърфиране, Финал**.
Below: RobotTip `g('Браво, кибер герой!','Браво, кибер героиньо!') + ' Изтегли сертификата и го покажи на семейството си.'`; buttons: small **"Смени името"**, gold **"Изтегли сертификата"** (auto-focus, disabled while exporting), small **"Затвори"**.

### 11.3 PNG export (canvas, 1600 × 1130)
`downloadCertificate(nick, date, xp, completedStages)`: waits for fonts (`document.fonts.load('900 60px Nunito')`, `'800 30px Nunito'`, then `fonts.ready`; failure falls back to system-ui), then draws on an offscreen canvas and downloads via a temporary `<a download>` (`toBlob('image/png')` → object URL, revoked after 2 s). **File name `sertifikat-kiber-geroy.png`.** Font helper `"{weight} {px}px Nunito, system-ui, sans-serif"`; all texts centred unless noted.
| Element | Drawing |
|---|---|
| Background | vertical gradient `#1e3468` (top) → `#0e1a3c` (bottom) over the whole canvas |
| Sparkles | for i in 0..69: 5×5 px squares at `x=(i·241) mod 1600`, `y=(i·389) mod 1130`, fill `rgba(255,235,150, 0.15 + ((i·37) mod 10)/40)` |
| Frame | outer: strokeRect(40,40,1520,1050), width 14, `#ffd75a`; inner: strokeRect(68,68,1464,994), width 4, `rgba(255,215,90,.6)` |
| 🏆 | y 170, font 900 110 px, `#ffd75a` |
| Title | y 290, 900 96 px, `#ffd75a`: `g('Сертификат — Кибер герой','Сертификат — Кибер героиня')` |
| "Този сертификат се присъжда на" | y 385, 800 38 px, `#cfe3ff` |
| Nickname plate | width = min(1300, textWidth(900 120 px) + 140); rounded rect (radius 40) at x=(1600−w)/2, y 430, height 160; fill `rgba(255,215,90,.14)`, stroke `#ffd75a` 5 px; nickname at y 512, 900 120 px, `#ffffff` |
| Sentence | y 650, 800 36 px, `#cfe3ff`: **"за победата над Глич и завършването на всички 6 етапа на Cyber Quest!"** |
| Stage badges | gap = (1600−160)/6; centre x = 80 + gap·(i+0.5), y 790, radius 62; done: fill stage colour, stroke `#fff` 8 px; not done: fill `#3b4562`, stroke `#6a7596`; number inside (900 70 px at y+3, `#14264f` / `#aeb9d6`); label at y 790+62+44, 800 30 px white |
| XP | y 975, 900 56 px, `#ffd75a`: `⭐ {xp} XP` |
| Footer | left aligned at x 130, y 1040, 800 34 px `#cfe3ff`: `Дата: DD.MM.YYYY`; right aligned at x 1470: `Cyber Quest 🤖` |

---

## 12. ⚠ Spec drift notes (code vs REFINE_SPEC.md)
- REFINE_SPEC §12 first M13 design (6 rounds with URL chips, "Това ли е истинският game-shop.bg?" Да/Не) and the later chip/Лупа variants are **superseded**; the code implements the final 7-round side-by-side design with step 2 and truth cards. Round 6 of the code is the unknown-number "Мама" chat; round 7 the hacked friend Иво (REFINE_SPEC lists the same). The only email/chat realism features are in the data tables above.
- Rule 2 (shuffle options) is applied in M12 (offers + trade buttons shuffled once at mount) and M14 (result cards shuffled per round); M16 keeps the fixed Вярно/Измислица/Провери set by design.
- M15 wrong answers are amber with a 💙, not red — gentle tone (not mentioned in REFINE_SPEC).
- `src/ui/missions/realCards.tsx` (TruthCard, InfoStrip, GameMailCard, Seg/Segs) is **not used by M11–M19**; it belongs to stage-2 missions M4/M5. M13/M18 use their own inline copies (`Mission13.tsx` exports `Segs`, `WebCard`, `EmailCard`, which M18 imports).
- Certificate has no entry point from the lobby/HUD; only via M19's result screen.

---

## 13. Rebuild checklist (in order)
1. Shared mission host: backdrop (z 20) + panel sizing (`min(900px,94vw)`, em-based font clamp), close button / Escape / X, `useKeys` (ignore repeat + modifiers), `MissionHeader`, `Dots`, `RobotTip`, `AnswerButton` (neutral blue + states), feedback banner classes (good/bad/half), shake classes, `ResultScreen` + stage celebrations for stages 4/5/6, `completeMission` rewards.
2. Feedback sound observer (class-based correct/wrong) and SFX names `poof`, `glitchHit`, `glitchHeal`, `coin`, `fanfare`.
3. Per-stage numbering of titles "Мисия 1–3" and station signs/labels; wire the 9 stations (positions, ring colours, E-interaction radius 3.1) plus extra interactables (merchant, lifeguard, castle gate, Glitch).
4. M11: pop-up component (real close vs decoy X vs big button), 3 waves (3 + 4 pop-ups, random slot permutation, overlap/z-order, staggered pop-in), wave banners, full-screen fake scan alert with random button order, counter `N/7`, mistake counting, all texts.
5. M12 + Merchant SVG: 4 trade offers with trade window UI, official window variant, 3 shuffled buttons (random order per offer, keys follow displayed position), per-choice feedback and robot tips; good = refuse/ask for scams, accept/ask for the fair trade.
6. M13: shared card components (WebCard with certificate popup, EmailCard with link bar, ChatCard, HackedCard), 7 rounds with random fake side, highlight-on-answer, tutorial glow in rounds 1–2, per-round robot tip array, shuffled step-2 options, truth card, wrong-step-2 half feedback, lesson screen, scoring (both steps right).
7. M14: (shuffled result order per round) safe-search toggle with parent confirmation, two search rounds with flag-then-pick phases, mistake rules/messages, tips.
8. M15 + Lifeguard SVG: 4 scenarios with phone mock-ups, shuffled gentle options, say→explain bubble swap, final reassurance card.
9. M16: six news cards with SVG pictures, fixed three verdict buttons, "Провери" mini-step with second-source cards and "Питам възрастен", never-a-mistake rule, all feedback variants.
10. M17: six shuffled quick questions with A/B/C badges, 15 s timer (100 ms tick, ≤5 s urgency, timeout fails the mission with `MissionFailed` and "Опитай пак"), explanations.
11. M18: reuse M13 cards; SMS/email/web pairs + popup/trade/group single cards (Опасно/Безопасно, random order), shuffled step 2, GENERIC tips rotating by round, truth card, lesson.
12. M19 + Glitch SVG: 6-heart boss bar, queue/re-queue/heal/new-wave algorithm, 6 attack scenes with shuffled shields, Glitch speech lines and fx, victory screen with defeated Glitch and "Към наградите", perfect = no wrong shield.
13. Certificate: 8-nickname picker (`cyberquest.nickname`), on-screen certificate (gendered title, badges by stage colour, date, XP), canvas PNG export 1600×1130 with the exact layout, filename `sertifikat-kiber-geroy.png`; entry only from M19 result.
